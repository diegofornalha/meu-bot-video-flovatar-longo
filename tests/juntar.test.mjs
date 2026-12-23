// A etapa que só os vídeos longos têm: juntar as partes do capítulo. As contas (nome, relógio, ganho, tempos, recusas, os
// argumentos do ffmpeg) são testadas sem disco; a junção de verdade usa três partes de mentira geradas pelo ffmpeg (uma
// cor e um tom por parte) numa série de mentira, com o leitor do motor (video-flovatar/serie.mjs, trazido pelo base.sh).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { nomeDoCapitulo, relogio, ganhoPara, listaDeTempos, textoDosTempos, avisosDosTempos, recusas, argsDeJuntar, problemasDaParte, juntar, ordemDoVideo } from '../longo/juntar.mjs';

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const temMotor = fs.existsSync(path.join(RAIZ, 'video-flovatar', 'serie.mjs'));
const temFfmpeg = spawnSync('ffmpeg', ['-version'], { encoding: 'utf8' }).status === 0 && spawnSync('ffprobe', ['-version'], { encoding: 'utf8' }).status === 0;

test('o nome do capítulo e o relógio do YouTube', () => {
  assert.equal(nomeDoCapitulo('mosias-01'), 'Mosias 1');
  assert.equal(nomeDoCapitulo('mosias-29'), 'Mosias 29');
  assert.equal(nomeDoCapitulo('1nefi-03', { '1nefi': '1 Néfi' }), '1 Néfi 3');
  assert.equal(nomeDoCapitulo('palavras-de-mormon-01'), 'Palavras De Mormon 1');
  assert.deepEqual([0, 5.9, 65, 600, 3723.4].map(relogio), ['0:00', '0:05', '1:05', '10:00', '1:02:03']);
});

test('o ganho: um só para o vídeo inteiro, sem estourar o pico', () => {
  assert.equal(ganhoPara(-14.2, -3), 0, 'dentro de meio LUFS: não mexe');
  assert.equal(ganhoPara(-18, -9), 4, 'baixo: sobe até −14');
  assert.equal(ganhoPara(-18, -3), 1.5, 'o pico manda: só sobe até −1,5 dBFS');
  assert.equal(ganhoPara(-11, -1), -3, 'alto: desce');
  assert.equal(ganhoPara(-14, -0.5), -1, 'na medida, mas com o pico alto: desce o que falta');
  assert.equal(ganhoPara(NaN, NaN), 0);
});

test('os capítulos do vídeo: a abertura fica dentro do primeiro, e cada parte começa onde a anterior acabou', () => {
  const partes = [{ parte: 1, video: 'v001', versos: [1, 8], titulo: 'O rei ensina os filhos', duracao: 70.4 }, { parte: 2, video: 'v002', versos: [9, 9], titulo: '', duracao: 65 }, { parte: 3, video: 'v003', versos: [10, 18], titulo: 'O reino passa', duracao: 80 }];
  const t = listaDeTempos(partes, { abertura: 3, capitulo: 'Mosias 1' });
  assert.deepEqual(t.map(x => x.inicio), [0, 73.4, 138.4]);
  assert.equal(textoDosTempos(t), '0:00 Mosias 1:1–8 · O rei ensina os filhos\n1:13 Mosias 1:9\n2:18 Mosias 1:10–18 · O reino passa\n');
  assert.deepEqual(avisosDosTempos(t, 226.4), []);
  assert.equal(avisosDosTempos(t.slice(0, 2), 138.4).length, 1, 'menos de três: o YouTube não mostra');
  assert.match(avisosDosTempos(listaDeTempos([{ ...partes[0], duracao: 4 }, partes[1], partes[2]], { capitulo: 'Mosias 1' }), 149)[0], /10 s ou mais \(parte 1\)/);
  // com recapitulação: ela é o primeiro capítulo, e a abertura fica dentro do capítulo da parte 1, que começa onde a abertura começa
  const recap = { parte: 0, video: 'v004', recap: true, titulo: 'Antes de Mosias', duracao: 25 }, r = listaDeTempos([recap, ...partes], { abertura: 9, capitulo: 'Mosias 1' });
  assert.deepEqual(r.map(x => x.inicio), [0, 25, 104.4, 169.4]);
  assert.equal(textoDosTempos(r).split('\n')[0], '0:00 Recapitulação · Antes de Mosias'); assert.equal(textoDosTempos(r).split('\n')[1], '0:25 Mosias 1:1–8 · O rei ensina os filhos');
  const ab = { arquivo: 'abertura.mp4', duracao: 9 }, fe = { arquivo: 'fecho.png', segundos: 8 };
  assert.deepEqual(ordemDoVideo([recap, ...partes], ab, fe).map(x => x.video || x.arquivo), ['v004', 'abertura.mp4', 'v001', 'v002', 'v003', 'fecho.png']);
  assert.deepEqual(ordemDoVideo(partes, ab, null).map(x => x.video || x.arquivo), ['abertura.mp4', 'v001', 'v002', 'v003']);
});

test('as recusas: sem divisão aprovada e sem todas as partes prontas, não junta', () => {
  const serie = (versiculos, videos, extra = {}) => ({ conteudo: { capitulos: [{ id: 'mosias-01', partes: videos.map((_, i) => `v00${i + 1}`), etapas: { versiculos }, ...extra }], historias: videos.map((v, i) => ({ video: `v00${i + 1}`, etapas: { video: v } })) } });
  assert.match(recusas(serie('definido', ['pronto']), 'mosias-02')[0], /não tem o capítulo mosias-02/);
  assert.match(recusas(serie('dividir', []), 'mosias-01')[0], /ainda não foi dividido/);
  assert.match(recusas(serie('conferir', [], { erro: 'parte 2: pula o versículo 9' }), 'mosias-01')[0], /pula o versículo 9/);
  assert.match(recusas(serie('aprovar', ['pronto']), 'mosias-01')[0], /espera a aprovação/);
  assert.match(recusas(serie('definido', ['pronto', 'andamento', 'falta']), 'mosias-01')[0], /as partes v002, v003 .* não estão prontas/);
  assert.match(recusas(serie('definido', ['pronto', 'espera']), 'mosias-01')[0], /a parte v002 .* não está pronta/);
  assert.deepEqual(recusas(serie('definido', ['pronto', 'pronto']), 'mosias-01'), []);
});

test('o mp4 de cada parte tem de ser o do formato', () => {
  const bom = { video: { codec_name: 'h264', width: 1920, height: 1080, r_frame_rate: '30/1' }, audio: {}, duracao: 60 };
  assert.deepEqual(problemasDaParte(bom, [1920, 1080]), []);
  assert.match(problemasDaParte({ ...bom, video: { ...bom.video, width: 1080, height: 1920 } }, [1920, 1080])[0], /1080×1920 \(esperado 1920×1080\)/);
  assert.match(problemasDaParte({ ...bom, audio: undefined }, [1920, 1080])[0], /não tem faixa de áudio/);
  assert.deepEqual(problemasDaParte({ duracao: 1 }, [1920, 1080]), ['não tem faixa de vídeo']);
});

test('os argumentos do ffmpeg: a ordem dos segmentos, o ganho e as marcas de cor do render do motor', () => {
  const a = argsDeJuntar({ segmentos: [{ arquivo: 'ab.png', segundos: 3 }, { arquivo: 'p1.mp4' }, { arquivo: 'p2.mp4' }, { arquivo: 'fe.png', segundos: 8 }], tamanho: [1920, 1080], ganho: 1.5, saida: 'x.mp4.novo' });
  const entradas = a.filter((_, i) => a[i - 1] === '-i');
  assert.deepEqual(entradas, ['ab.png', 'anullsrc=r=44100:cl=stereo', 'p1.mp4', 'p2.mp4', 'fe.png', 'anullsrc=r=44100:cl=stereo']);
  const f = a[a.indexOf('-filter_complex') + 1];
  assert.match(f, /\[v0\]\[a0\]\[v1\]\[a1\]\[v2\]\[a2\]\[v3\]\[a3\]concat=n=4:v=1:a=1\[v\]\[aj\];\[aj\]volume=1\.5dB\[a\]$/);
  assert.match(f, /\[2:v\]fps=30,setsar=1,format=yuv420p\[v1\]/); assert.match(f, /\[4:v\]scale=1920:1080[^;]*fade=t=out:st=7\.40:d=0\.6\[v3\]/);
  assert.ok(!/\[0:v\][^;]*fade=t=out/.test(f), 'a abertura não some no fim: emenda direto na primeira parte');
  for (const par of [['-colorspace', 'bt709'], ['-color_range', 'tv'], ['-pix_fmt', 'yuv420p'], ['-r', '30'], ['-c:v', 'libx264']]) assert.equal(a[a.indexOf(par[0]) + 1], par[1]);
  assert.equal(a[a.lastIndexOf('-f') + 1], 'mp4', 'o arquivo de trabalho não termina em .mp4: o formato vai dito');
  assert.equal(a.at(-1), 'x.mp4.novo');
  const um = argsDeJuntar({ segmentos: [{ arquivo: 'p1.mp4' }], tamanho: [1920, 1080], saida: 'x' });
  assert.match(um[um.indexOf('-filter_complex') + 1], /\[aj\]anull\[a\]$/, 'sem ganho: o som passa como está');
});

test('juntar de verdade: três partes de mentira viram um vídeo só, na ordem, com a duração somada e a lista de tempos', { timeout: 300000, skip: !temMotor ? 'o motor não está neste clone: rode sh base.sh' : !temFfmpeg ? 'sem ffmpeg nesta máquina' : false }, async () => {
  const { aprovarBlocos, lerSerie, marcarCompleto, pastaDoVideo, pastaDoCompleto } = await import(path.join(RAIZ, 'video-flovatar', 'serie.mjs'));
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'juntar ')), D = path.join(tmp, 'serie'), motor = path.join(D, 'motor');
  process.env.RENDER_TRAVA = path.join(tmp, 'trava');   // a trava de teste: nunca espera (nem segura) o render de verdade da máquina
  const ff = a => { const r = spawnSync('ffmpeg', ['-v', 'error', '-y', ...a], { encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr); };
  const git = (...a) => { const r = spawnSync('git', ['-C', motor, '-c', 'user.name=teste', '-c', 'user.email=teste@exemplo.invalid', ...a], { encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr); };
  const cor = (arquivo, t) => { const r = spawnSync('ffmpeg', ['-v', 'error', '-ss', String(t), '-i', arquivo, '-frames:v', '1', '-vf', 'scale=1:1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']); const [R, G, B] = r.stdout; return R > 150 && G > 150 && B > 150 ? 'branco' : R > G && R > B ? 'vermelho' : G > B ? 'verde' : 'azul'; };
  try {
    for (const d of ['entregas/1-textos', 'entregas/2-audios', 'roteiros-virais/blocos', 'motor']) fs.mkdirSync(path.join(D, d), { recursive: true });
    git('init', '-q'); git('commit', '-q', '--allow-empty', '-m', 'começo');
    const blocos = [['o-rei-ensina', 1, 8, 'O rei ensina os filhos', 'red', 330], ['o-reino-passa', 9, 14, 'O reino passa', 'green', 440], ['o-povo-e-chamado', 15, 18, '', 'blue', 550]]
      .map(([s, de, ate, titulo, c, hz], i) => ({ parte: i + 1, audio: i + 1, de, ate, slug: `mosias-01-p${i + 1}-${s}`, titulo, c, hz }));
    const arq = path.join(D, 'roteiros-virais', 'blocos', 'mosias-01.json');
    fs.writeFileSync(arq, JSON.stringify({ versiculos: 18, blocos: blocos.map(({ c, hz, ...b }) => b) }));
    const DUR = 2.4, fazer = (b, tam = '1920x1080') => { const pasta = pastaDoVideo(D, b.slug); fs.mkdirSync(pasta, { recursive: true });
      ff(['-f', 'lavfi', '-i', `color=c=${b.c}:s=${tam}:r=30:d=${DUR}`, '-f', 'lavfi', '-i', `sine=f=${b.hz}:d=${DUR}`, '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', path.join(pasta, `${b.slug}.mp4`)]); };
    for (const b of blocos) { fs.writeFileSync(path.join(D, 'entregas', '2-audios', `${String(b.audio).padStart(3, '0')}_${b.slug}.mp3`), `narração de mentira ${b.parte}`); fazer(b); }
    const so = () => juntar('mosias-01', { serie: D, so: true, semCartoes: true });

    // 1. as recusas, uma de cada vez, até poder juntar
    assert.match((await so()).erros[0], /espera a aprovação/, 'divisão sem aprovar');
    aprovarBlocos(D, 'mosias-01');
    git('commit', '-q', '--allow-empty', '-m', 'v001: parte 1'); git('commit', '-q', '--allow-empty', '-m', 'v002: parte 2');
    // a parte 3 ainda está em produção (o construtor e o revisor não fecharam: a história tem o ESTADO-HANDOFF.md)
    const emProducao = path.join(motor, 'historias', `003-${blocos[2].slug}`); fs.mkdirSync(emProducao, { recursive: true });
    fs.writeFileSync(path.join(emProducao, 'ESTADO-HANDOFF.md'), 'v003: render feito, esperando o revisor\n');
    assert.match((await so()).erros[0], /a parte v003 de mosias-01 ainda não está pronta/, 'parte em produção, mesmo com o mp4 na pasta');
    assert.equal(lerSerie(D).conteudo.capitulos[0].etapas.juntar, 'espera');
    fs.rmSync(emProducao, { recursive: true });
    assert.match((await juntar('mosias-02', { serie: D, so: true })).erros[0], /não tem o capítulo mosias-02/);
    assert.match((await juntar('Mosias 1', { serie: D, so: true })).erros[0], /livro-CC/);
    git('commit', '-q', '--allow-empty', '-m', 'v003: parte 3');
    const guardado = path.join(tmp, 'p2.mp4'), p2 = path.join(pastaDoVideo(D, blocos[1].slug), `${blocos[1].slug}.mp4`);
    fs.renameSync(p2, guardado);
    assert.match((await so()).erros[0], /não achei o mp4 da parte v002/, 'parte sem o mp4');
    fazer(blocos[1], '1080x1920');
    assert.match((await so()).erros[0], /o mp4 da parte v002 não serve: tamanho 1080×1920 \(esperado 1920×1080\)/, 'parte vertical num vídeo horizontal');
    fs.renameSync(guardado, p2);
    const pode = await so();
    assert.equal(pode.ok, true, JSON.stringify(pode.erros)); assert.deepEqual(pode.partes.map(p => p.video), ['v001', 'v002', 'v003']);
    assert.ok(Math.abs(pode.duracao - 3 * DUR) < 0.2); assert.ok(pode.avisos.some(a => /sem fecho/.test(a)));
    assert.equal(lerSerie(D).conteudo.capitulos[0].etapas.juntar, 'juntar', 'a página mostra o botão Juntar');

    // a série tem abertura (a vinheta do perfil) e ela ainda não foi montada: não junta sem ela, a não ser que se peça
    assert.match((await juntar('mosias-01', { serie: D, so: true })).erros[0], /falta a vinheta \(abertura\) da série.*--sem-cartoes/);
    // 2. junta sem abertura nem fecho: a ordem (uma cor por parte), a duração somada, o volume acertado e os arquivos
    const r = await juntar('mosias-01', { serie: D, semCartoes: true });
    assert.equal(r.ok, true, JSON.stringify(r.erros));
    const pasta = pastaDoCompleto(D, 'mosias-01'), mp4 = path.join(pasta, 'mosias-01.mp4');
    assert.equal(r.saida, mp4); assert.deepEqual(fs.readdirSync(pasta).sort(), ['mosias-01-tempos.txt', 'mosias-01.json', 'mosias-01.mp4']);
    assert.ok(Math.abs(r.duracao - 3 * DUR) < 0.3, `duração ${r.duracao}`);
    assert.deepEqual([1.2, 3.6, 6.0].map(t => cor(mp4, t)), ['vermelho', 'verde', 'azul'], 'as partes na ordem dos blocos');
    assert.ok(r.ganho > 0, 'o tom de teste é baixo: o ganho sobe'); assert.ok(Math.abs(r.lufs + 14) <= 1, `volume ${r.lufs} LUFS`); assert.ok(r.pico <= -1);
    assert.equal(fs.readFileSync(path.join(pasta, 'mosias-01-tempos.txt'), 'utf8'), '0:00 Mosias 1:1–8 · O rei ensina os filhos\n0:02 Mosias 1:9–14 · O reino passa\n0:04 Mosias 1:15–18\n');
    const reg = JSON.parse(fs.readFileSync(path.join(pasta, 'mosias-01.json'), 'utf8'));
    assert.deepEqual(reg.partes.map(p => [p.parte, p.video, p.versos, p.arquivo]), blocos.map(b => [b.parte, `v00${b.parte}`, [b.de, b.ate], `${b.slug}.mp4`]));
    assert.deepEqual(reg.tamanho, [1920, 1080]); assert.doesNotMatch(JSON.stringify(reg), new RegExp(tmp.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), 'o registro não leva caminho da máquina');
    assert.ok(!fs.existsSync(process.env.RENDER_TRAVA), 'a trava foi solta');
    // juntado não é pronto: a finalização mostra a duração e os tempos, e o vídeo espera a pessoa assistir e aprovar
    let cap = lerSerie(D).conteudo.capitulos[0]; assert.equal(cap.etapas.juntar, 'aprovar', 'o vídeo completo espera a aprovação de quem assistiu'); assert.equal(cap.etapas.publicar, 'espera');
    assert.equal(cap.final.completo.segundos, Math.round(reg.duracao * 10) / 10); assert.deepEqual(cap.final.completo.tempos, ['0:00 Mosias 1:1–8 · O rei ensina os filhos', '0:02 Mosias 1:9–14 · O reino passa', '0:04 Mosias 1:15–18']);
    marcarCompleto(motor, D, 'mosias-01'); cap = lerSerie(D).conteudo.capitulos[0]; assert.equal(cap.etapas.juntar, 'pronto'); assert.equal(cap.etapas.publicar, 'agendar', 'só o aprovado pode ganhar data');

    // 3. com a vinheta de abertura da série (um vídeo pronto na pasta dela): entra inteira antes da primeira parte, e os tempos andam com ela
    const vinheta = path.join(D, 'vinhetas', 'abertura.mp4'); fs.mkdirSync(path.dirname(vinheta), { recursive: true });
    ff(['-f', 'lavfi', '-i', 'color=c=white:s=1080x1920:r=30:d=2', '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=mono', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', vinheta]);
    assert.match((await juntar('mosias-01', { serie: D, so: true })).erros[0], /a vinheta \(abertura\).*não serve para um vídeo horizontal: tamanho 1080×1920/, 'vinheta em pé num vídeo deitado');
    ff(['-f', 'lavfi', '-i', 'color=c=white:s=1920x1080:r=30:d=2', '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=mono', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', vinheta]);
    const comVinheta = await juntar('mosias-01', { serie: D });
    assert.equal(comVinheta.ok, true, JSON.stringify(comVinheta.erros));
    assert.ok(Math.abs(comVinheta.duracao - (3 * DUR + 2)) < 0.4, `duração ${comVinheta.duracao}`);
    assert.deepEqual([1.0, 3.2, 5.6, 8.0].map(t => cor(mp4, t)), ['branco', 'vermelho', 'verde', 'azul'], 'a abertura vem antes da história');
    assert.deepEqual(comVinheta.tempos.map(t => relogio(t.inicio)), ['0:00', '0:04', '0:06'], 'o primeiro capítulo começa em 0:00 e leva a abertura dentro');
    assert.ok(Math.abs(JSON.parse(fs.readFileSync(path.join(pasta, 'mosias-01.json'), 'utf8')).abertura - 2) < 0.1);
    // 3b. abertura e fecho dados na hora (imagens do tamanho da tela) valem mais que a vinheta
    const branca = path.join(tmp, 'abertura.png'), preta = path.join(tmp, 'fecho.png'), pequena = path.join(tmp, 'pequena.png');
    ff(['-f', 'lavfi', '-i', 'color=c=white:s=1920x1080', '-frames:v', '1', branca]); ff(['-f', 'lavfi', '-i', 'color=c=black:s=1920x1080', '-frames:v', '1', preta]); ff(['-f', 'lavfi', '-i', 'color=c=white:s=640x360', '-frames:v', '1', pequena]);
    assert.match((await juntar('mosias-01', { serie: D, abertura: pequena, so: true })).erros[0], /a imagem de abertura tem de ter 1920×1080/);
    assert.match((await juntar('mosias-01', { serie: D, fecho: path.join(tmp, 'nao-ha.png'), so: true })).erros[0], /não achei a imagem de fecho/);
    const c = await juntar('mosias-01', { serie: D, abertura: branca, fecho: preta, aberturaS: 1, fechoS: 2 });
    assert.equal(c.ok, true, JSON.stringify(c.erros));
    assert.ok(Math.abs(c.duracao - (3 * DUR + 3)) < 0.4, `duração ${c.duracao}`);
    assert.deepEqual([0.7, 2.2, 4.6, 7.0].map(t => cor(mp4, t)), ['branco', 'vermelho', 'verde', 'azul']);
    assert.deepEqual(c.tempos.map(t => relogio(t.inicio)), ['0:00', '0:03', '0:05']);
    assert.ok(!c.avisos.some(a => /sem fecho/.test(a)));

    // 4. uma parte refeita depois de juntar: a página pede para juntar de novo
    const depois = new Date(Date.now() + 60000); fs.utimesSync(p2, depois, depois);
    assert.equal(lerSerie(D).conteudo.capitulos[0].etapas.juntar, 'antigo');

    // 5. a divisão ganha a recapitulação (a parte 0): pede a aprovação de novo, e o vídeo passa a ser recapitulação, abertura, partes
    const rec = { parte: 0, audio: 4, slug: 'mosias-01-p0-antes-de-mosias', titulo: 'Antes de Mosias', c: 'white', hz: 660 };
    const jd = JSON.parse(fs.readFileSync(arq, 'utf8')); fs.writeFileSync(arq, JSON.stringify({ ...jd, recapitulacao: { audio: 4, slug: rec.slug, titulo: rec.titulo, fonte: 'palavrasdemormon-01' } }));
    assert.match((await juntar('mosias-01', { serie: D, so: true })).erros[0], /ainda espera a aprovação/);
    aprovarBlocos(D, 'mosias-01');
    fs.writeFileSync(path.join(D, 'entregas', '2-audios', `004_${rec.slug}.mp3`), 'narração de mentira da recapitulação');
    assert.match((await juntar('mosias-01', { serie: D, so: true })).erros[0], /v004.*ainda não está pronta/);
    fazer(rec);
    const cr = await juntar('mosias-01', { serie: D });
    assert.equal(cr.ok, true, JSON.stringify(cr.erros));
    assert.ok(Math.abs(cr.duracao - (4 * DUR + 2)) < 0.5, `duração ${cr.duracao}`);
    assert.deepEqual(cr.tempos.map(t => [relogio(t.inicio), t.rotulo.split(' · ')[0]]), [['0:00', 'Recapitulação'], ['0:02', 'Mosias 1:1–8'], ['0:06', 'Mosias 1:9–14'], ['0:09', 'Mosias 1:15–18']]);
    assert.deepEqual([1.0, 3.4, 5.6, 8.0, 10.4].map(t => cor(mp4, t)), ['branco', 'branco', 'vermelho', 'verde', 'azul'], 'recapitulação, abertura e as partes');
  } finally { delete process.env.RENDER_TRAVA; fs.rmSync(tmp, { recursive: true, force: true }); }
});
