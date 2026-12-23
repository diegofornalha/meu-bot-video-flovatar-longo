#!/usr/bin/env node
// longo/juntar.mjs — junta as partes prontas de um capítulo no vídeo completo, o que vai para o YouTube.
//   node longo/juntar.mjs <capítulo> [--serie <pasta da série>] [--conferir]
//        [--abertura <imagem ou mp4>] [--fecho <imagem ou mp4>] [--abertura-s 3] [--fecho-s 8] [--sem-cartoes]
// É a etapa que os vídeos curtos não têm. O que ele faz, nesta ordem:
//   1. RECUSA se a divisão do capítulo não está aprovada, se falta parte ou se alguma parte não está pronta (pronta é a do
//      motor: fora de produção, com o mp4 na pasta dela; é a mesma conta que acende o botão Juntar na página), e se algum
//      mp4 não é o do formato (h264, a tela do perfil, 30 quadros por segundo, com som);
//   2. junta na ordem do vídeo: a recapitulação (a parte 0, se a divisão tem), a abertura e as partes, na ordem dos blocos
//      de versículos. A abertura é a vinheta da série
//      (vinhetas/abertura.mp4 na pasta dela, o "vinhetas" do perfil: o mesmo vídeo em todo capítulo); um capítulo pode
//      trocá-la ou ganhar um fecho com historias/<capítulo>/abertura.png e fecho.png (imagens do tamanho da tela), ou
//      com --abertura e --fecho (imagem ou mp4). Um fecho dá ao YouTube os segundos da tela final (os vídeos sugeridos);
//   3. acerta o volume: mede o conjunto e, fora de −14 LUFS (±0,5) ou com pico acima de −1,5 dBFS, aplica um ganho só,
//      igual para o vídeo inteiro (cada parte já saiu do render nessa medida);
//   4. confere o resultado com a mesma conferência do motor (tools/med.mjs) e a duração, que é a soma das partes;
//   5. grava em entregas/4-completos/<livro>/cap-CC: <capítulo>.mp4, <capítulo>-tempos.txt (os capítulos do vídeo, para a
//      descrição do YouTube) e <capítulo>.json (o registro do que foi juntado).
// Um render por vez na máquina: usa a mesma trava do render do motor (RENDER_TRAVA). --conferir só diz se dá para juntar.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url)), RAIZ = path.join(AQUI, '..');
export const ALVO_LUFS = -14, PICO_MAX = -1.5, ABERTURA_S = 3, FECHO_S = 8;

/** "mosias-01" → "Mosias 1"; `nomes` traz os nomes com acento ou número ({ "1nefi": "1 Néfi" }): é o "livros" do serie.json dos roteiros. */
export function nomeDoCapitulo(id, nomes = {}) {
  const m = /^(.+)-(\d{2})$/.exec(String(id || '')); if (!m) return String(id || '');
  const livro = typeof nomes[m[1]] === 'string' && nomes[m[1]].trim() ? nomes[m[1]].trim() : m[1].split('-').map(p => p.charAt(0).toUpperCase() + p.slice(1)).join(' ');
  return `${livro} ${Number(m[2])}`;
}
/** Segundos → o relógio do YouTube: 0:00, 1:05, 1:02:03 (sempre para baixo: o capítulo nunca começa depois da fala). */
export function relogio(s) {
  const t = Math.max(0, Math.floor(Number(s) || 0)), h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), z = n => String(n).padStart(2, '0');
  return h ? `${h}:${z(m)}:${z(t % 60)}` : `${m}:${z(t % 60)}`;
}
/** Por que o capítulo não pode ser juntado agora (lista vazia = pode). `serie` é o que o lerSerie do motor devolve. */
export function recusas(serie, capitulo) {
  const c = (serie?.conteudo?.capitulos || []).find(x => x.id === capitulo);
  if (!c) return [`a série não tem o capítulo ${capitulo} (nem divisão em roteiros-virais/blocos, nem no serie.json dos roteiros)`];
  const v = c.etapas?.versiculos;
  if (v === 'dividir') return [`${capitulo} ainda não foi dividido em blocos de versículos`];
  if (v === 'conferir') return [`a divisão de ${capitulo} está errada: ${c.erro || 'confira com serie.mjs blocos'}`];
  if (v !== 'definido') return [`a divisão de ${capitulo} ainda espera a aprovação`];
  if (!c.partes?.length) return [`${capitulo} não tem nenhuma parte nesta rodada`];
  const hs = serie.conteudo.historias || [], faltam = c.partes.filter(p => hs.find(h => h.video === p)?.etapas?.video !== 'pronto');
  return faltam.length ? [`${faltam.length === 1 ? 'a parte' : 'as partes'} ${faltam.join(', ')} de ${capitulo} ainda não ${faltam.length === 1 ? 'está pronta' : 'estão prontas'} (pronta = fora de produção, com o mp4 na pasta dela)`] : [];
}
/** As partes do capítulo, na ordem do vídeo: a recapitulação (se houver, com recap: true) e depois os blocos: [{ video, parte, versos, titulo, slug }]. */
export function partesDe(serie, capitulo) {
  const c = serie.conteudo.capitulos.find(x => x.id === capitulo), hs = serie.conteudo.historias, itens = serie.itens || [];
  return c.partes.map(v => { const h = hs.find(x => x.video === v), i = itens.find(x => x.video === v);
    return { video: v, parte: h.parte, versos: h.versos, titulo: h.titulo || '', slug: i?.slug ?? h.slug, ...(h.recap ? { recap: true } : {}) }; })
    .sort((a, b) => (b.recap ? 1 : 0) - (a.recap ? 1 : 0));
}
/** O que há de errado no mp4 de uma parte, pelo que o ffprobe disse (lista vazia = serve). */
export function problemasDaParte({ video, audio, duracao }, [W, H]) {
  const p = [];
  if (!video) return ['não tem faixa de vídeo'];
  if (video.codec_name !== 'h264') p.push(`vídeo em ${video.codec_name} (esperado h264)`);
  if (video.width !== W || video.height !== H) p.push(`tamanho ${video.width}×${video.height} (esperado ${W}×${H})`);
  if (video.r_frame_rate !== '30/1') p.push(`${video.r_frame_rate} quadros por segundo (esperado 30)`);
  if (!audio) p.push('não tem faixa de áudio');
  if (!(duracao > 0)) p.push('sem duração');
  return p;
}
/** O ganho único (dB) para o conjunto chegar perto do alvo sem estourar o pico; 0 = já está na medida. */
export function ganhoPara(lufs, pico) {
  if (!Number.isFinite(lufs)) return 0;
  let g = Math.abs(lufs - ALVO_LUFS) <= 0.5 ? 0 : ALVO_LUFS - lufs;
  if (Number.isFinite(pico)) g = Math.min(g, PICO_MAX - pico);
  return Math.abs(g) < 0.05 ? 0 : Math.round(g * 10) / 10;
}
/**
 * Os capítulos do vídeo: o começo de cada parte. A ordem do vídeo é recapitulação (se houver), abertura, partes. A
 * recapitulação é o primeiro capítulo (0:00); a abertura fica dentro do capítulo da primeira parte, que começa onde a
 * abertura começa (sem recapitulação, em 0:00, como o YouTube exige do primeiro).
 */
export function listaDeTempos(partes, { abertura = 0, capitulo = '' } = {}) {
  let t = 0, entrou = false;
  return partes.map(p => {
    const inicio = t, [de, ate] = p.versos || [];
    if (!p.recap && !entrou) { t += abertura; entrou = true; }
    t += p.duracao;
    const ref = p.recap ? 'Recapitulação' : Number.isInteger(de) ? `${capitulo}:${de}${ate > de ? `–${ate}` : ''}` : `${capitulo}, parte ${p.parte}`;
    return { parte: p.parte, video: p.video, inicio, rotulo: p.titulo ? `${ref} · ${p.titulo}` : ref };
  });
}
/** A ordem dos trechos do vídeo: a recapitulação, a abertura, as partes e o fecho. */
export const ordemDoVideo = (partes, ab, fe) => [...partes.filter(p => p.recap), ...(ab ? [ab] : []), ...partes.filter(p => !p.recap), ...(fe ? [fe] : [])];
export const textoDosTempos = tempos => tempos.map(t => `${relogio(t.inicio)} ${t.rotulo}`).join('\n') + '\n';
/** O YouTube só mostra os capítulos com três ou mais trechos, cada um com 10 s ou mais. */
export function avisosDosTempos(tempos, total) {
  const curtos = tempos.filter((t, i) => (i + 1 < tempos.length ? tempos[i + 1].inicio : total) - t.inicio < 10).map(t => t.parte);
  return [...(tempos.length < 3 ? ['o YouTube só mostra capítulos quando o vídeo tem três ou mais'] : []), ...(curtos.length ? [`o YouTube só aceita capítulo de 10 s ou mais (parte ${curtos.join(', ')})`] : [])];
}
/**
 * Os argumentos do ffmpeg que junta. `segmentos` na ordem: { arquivo, segundos } é imagem parada (abertura ou fecho, sem
 * som) e { arquivo } é o mp4 de uma parte. Tudo sai num vídeo só, com as mesmas marcas de cor do render do motor.
 */
export function argsDeJuntar({ segmentos, tamanho: [W, H], ganho = 0, saida, crf = 18 }) {
  const ent = [], filtros = [], pares = []; let n = 0;
  segmentos.forEach((s, i) => {
    if (s.segundos) {
      ent.push('-loop', '1', '-framerate', '30', '-t', String(s.segundos), '-i', s.arquivo, '-f', 'lavfi', '-t', String(s.segundos), '-i', 'anullsrc=r=44100:cl=stereo');
      const some = i === segmentos.length - 1 ? `,fade=t=out:st=${Math.max(0, s.segundos - 0.6).toFixed(2)}:d=0.6` : '';
      filtros.push(`[${n}:v]scale=${W}:${H}:out_color_matrix=bt709:out_range=tv,setsar=1,format=yuv420p,fade=t=in:st=0:d=0.4${some}[v${i}]`, `[${n + 1}:a]aformat=sample_fmts=fltp:channel_layouts=stereo[a${i}]`);
      n += 2;
    } else {
      ent.push('-i', s.arquivo);
      filtros.push(`[${n}:v]fps=30,setsar=1,format=yuv420p[v${i}]`, `[${n}:a]aresample=44100,aformat=sample_fmts=fltp:channel_layouts=stereo[a${i}]`);
      n += 1;
    }
    pares.push(`[v${i}][a${i}]`);
  });
  filtros.push(`${pares.join('')}concat=n=${segmentos.length}:v=1:a=1[v][aj]`, ganho ? `[aj]volume=${ganho}dB[a]` : '[aj]anull[a]');
  return ['-v', 'error', '-y', ...ent, '-filter_complex', filtros.join(';'), '-map', '[v]', '-map', '[a]',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', String(crf), '-pix_fmt', 'yuv420p', '-r', '30', '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    '-x264-params', 'colorprim=bt709:transfer=bt709:colormatrix=bt709', '-c:a', 'aac', '-b:a', '192k', '-ar', '44100', '-movflags', '+faststart', '-f', 'mp4', saida];
}

// ---- o que mexe no disco ----
const roda = (c, a) => spawnSync(c, a, { encoding: 'utf8', maxBuffer: 64e6 });
function sonda(arquivo) {
  const j = JSON.parse(roda('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', arquivo]).stdout || '{}'), ss = j.streams || [];
  return { video: ss.find(s => s.codec_type === 'video'), audio: ss.find(s => s.codec_type === 'audio'), duracao: Number(j.format?.duration) };
}
/** O volume do conjunto (só as partes: o silêncio da abertura e do fecho não conta na medida). */
function medirSom(arquivos) {
  const f = arquivos.map((_, i) => `[${i}:a]aresample=44100,aformat=sample_fmts=fltp:channel_layouts=stereo[a${i}]`).join(';') + `;${arquivos.map((_, i) => `[a${i}]`).join('')}concat=n=${arquivos.length}:v=0:a=1,ebur128=peak=true[o]`;
  const r = roda('ffmpeg', ['-hide_banner', '-nostats', ...arquivos.flatMap(a => ['-i', a]), '-filter_complex', f, '-map', '[o]', '-f', 'null', '-']), e = r.stderr || '';
  const fim = e.slice(e.lastIndexOf('Summary:')), num = re => { const m = re.exec(fim); return m ? Number(m[1]) : NaN; };
  return { lufs: num(/I:\s+(-?[\d.]+) LUFS/), pico: num(/Peak:\s+(-?[\d.]+) dBFS/) };
}
const vivo = pid => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
/** A trava do render do motor: um trabalho pesado por vez na máquina (quem chega depois espera a vez). */
function comTrava(fn) {
  const t = process.env.RENDER_TRAVA || '/tmp/render-videos-biblia.lock'; let avisou = false;
  for (;;) {
    try { fs.mkdirSync(t); break; } catch {
      const dono = Number(String((() => { try { return fs.readFileSync(path.join(t, 'pid'), 'utf8'); } catch { return ''; } })()).trim());
      if (dono && !vivo(dono)) { fs.rmSync(t, { recursive: true, force: true }); continue; }
      if (!avisou) { console.log('esperando a vez: há outro render nesta máquina'); avisou = true; }
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 5000);
    }
  }
  fs.writeFileSync(path.join(t, 'pid'), String(process.pid));
  const solta = () => fs.rmSync(t, { recursive: true, force: true });
  for (const s of ['SIGINT', 'SIGTERM']) process.once(s, () => { solta(); process.exit(130); });
  try { return fn(); } finally { solta(); }
}
const mp4sDe = d => { try { return fs.readdirSync(d).filter(a => a.endsWith('.mp4')).sort(); } catch { return []; } };

/** Junta o capítulo. Devolve { ok, erros } ou { ok, saida, tempos, duracao, ... }; `so` = só conferir. */
export async function juntar(capitulo, { serie: dirDaSerie, abertura, fecho, aberturaS = ABERTURA_S, fechoS = FECHO_S, semCartoes = false, so = false, raiz = RAIZ, diz = () => {} } = {}) {
  let motor;
  try { motor = { ...(await import(path.join(raiz, 'video-flovatar', 'serie.mjs'))), ...(await import(path.join(raiz, 'video-flovatar', 'perfil.mjs'))),
    ...(await import(path.join(raiz, 'video-flovatar', 'lib', 'formato.js'))), ...(await import(path.join(raiz, 'video-flovatar', 'tools', 'med.mjs'))), ...(await import(path.join(raiz, 'video-flovatar', 'tools', 'vinheta.mjs'))) }; }
  catch (e) { return { ok: false, erros: [`o motor não está neste clone (${String(e.message).split('\n')[0].slice(0, 120)}): rode sh base.sh na raiz do repositório`] }; }
  if (!/^[a-z0-9]+(?:-[a-z]+)*-\d{2}$/.test(String(capitulo || ''))) return { ok: false, erros: ['diga o capítulo: livro-CC, como mosias-01'] };
  const perfil = motor.lerPerfil(), fmt = motor.FORMATOS[perfil.formato], tamanho = [fmt.W, fmt.H];
  const serie = motor.lerSerie(dirDaSerie); if (!serie.ok) return { ok: false, erros: [serie.erro] };
  const erros = recusas(serie, capitulo); if (erros.length) return { ok: false, erros };
  const D = serie.dir, partes = partesDe(serie, capitulo);
  for (const p of partes) {
    const pasta = motor.pastaDoVideo(D, p.slug), mp4s = mp4sDe(pasta);
    if (mp4s.length !== 1) { erros.push(mp4s.length ? `a pasta da parte ${p.video} tem ${mp4s.length} mp4 (${mp4s.join(', ')}): deixe só o que vale` : `não achei o mp4 da parte ${p.video} em ${path.relative(D, pasta)}`); continue; }
    p.arquivo = path.join(pasta, mp4s[0]); const s = sonda(p.arquivo), ruim = problemasDaParte(s, tamanho);
    if (ruim.length) erros.push(`o mp4 da parte ${p.video} não serve: ${ruim.join('; ')}`); else p.duracao = s.duracao;
  }
  // abertura e fecho. Vale, nesta ordem: o arquivo dado (--abertura, --fecho), a imagem do capítulo
  // (historias/<capítulo>/abertura.png, fecho.png) e a vinheta da série (o "vinhetas" do perfil: um vídeo pronto na pasta
  // da série, o mesmo em todo capítulo). Imagem fica parada pelos segundos pedidos; vídeo entra inteiro, com o som dele.
  const cartao = (dado, nome, segundos) => {
    if (semCartoes) return null;
    let f = dado || path.join(raiz, 'historias', capitulo, `${nome}.png`);
    if (!dado && !fs.existsSync(f)) {
      try { const v = motor.vinhetaPronta(nome, { ...fmt, nome: perfil.formato }, { perfil, serie: D }); if (!v) return null; f = v.arquivo; }
      catch (e) { erros.push(`${e.message.split('\n')[0]} (monte a vinheta, ou junte com --sem-cartoes)`); return null; }
    }
    if (!fs.existsSync(f)) { erros.push(`não achei ${/\.mp4$/i.test(f) ? 'o vídeo' : 'a imagem'} de ${nome}: ${f}`); return null; }
    const s = sonda(f), v = s.video;
    if (/\.mp4$/i.test(f)) {
      const ruim = motor.problemasDaVinheta(s, tamanho); if (ruim.length) { erros.push(`o vídeo de ${nome} não serve: ${ruim.join('; ')}`); return null; }
      return { arquivo: f, duracao: s.duracao };
    }
    if (!v || v.width !== tamanho[0] || v.height !== tamanho[1]) { erros.push(`a imagem de ${nome} tem de ter ${tamanho[0]}×${tamanho[1]} (a tela do vídeo): ${path.basename(f)}${v ? ` tem ${v.width}×${v.height}` : ' não é imagem'}`); return null; }
    return { arquivo: f, segundos: Math.min(20, Math.max(1, Number(segundos) || 0)) };
  };
  const ab = cartao(abertura, 'abertura', aberturaS), fe = cartao(fecho, 'fecho', fechoS);
  if (erros.length) return { ok: false, erros };
  // o nome do livro como a série escreve ("livros" no serie.json dos roteiros: { "1nefi": "1 Néfi", "mosias": "Mosias" })
  const nomes = (() => { try { return JSON.parse(fs.readFileSync(path.join(D, 'roteiros-virais', 'serie.json'), 'utf8')).livros || {}; } catch { return {}; } })();
  const dura = x => (x ? x.segundos || x.duracao : 0);   // imagem: os segundos pedidos; vídeo: a duração dele
  const nome = nomeDoCapitulo(capitulo, nomes), esperado = dura(ab) + partes.reduce((s, p) => s + p.duracao, 0) + dura(fe);
  const tempos = listaDeTempos(partes, { abertura: dura(ab), capitulo: nome }), avisos = avisosDosTempos(tempos, esperado);
  if (!fe) avisos.push('sem fecho: a tela final do YouTube (vídeos sugeridos) pede de 5 a 20 s no fim do vídeo');
  if (so) return { ok: true, so: true, capitulo, nome, partes, tempos, duracao: esperado, avisos, abertura: !!ab, fecho: !!fe };

  const pasta = motor.pastaDoCompleto(D, capitulo), saida = path.join(pasta, `${capitulo}.mp4`), novo = `${saida}.novo`;
  fs.mkdirSync(pasta, { recursive: true });
  return comTrava(() => {
    diz(`medindo o volume das ${partes.length} partes`);
    const som = medirSom(partes.map(p => p.arquivo)), ganho = ganhoPara(som.lufs, som.pico);
    diz(`juntando ${partes.length} partes${ab ? ', com abertura' : ''}${fe ? ' e fecho' : ''} (${relogio(esperado)})${ganho ? `, ganho de ${ganho} dB` : ''}`);
    const seg = x => (x.segundos ? x : { arquivo: x.arquivo });   // a vinheta em vídeo entra como uma parte: inteira, com o som dela
    const segmentos = ordemDoVideo(partes, ab, fe).map(x => (x === ab || x === fe ? seg(x) : { arquivo: x.arquivo }));
    const r = roda('ffmpeg', argsDeJuntar({ segmentos, tamanho, ganho, saida: novo, crf: Number(process.env.JUNTAR_CRF) || 18 }));
    if (r.status !== 0) { fs.rmSync(novo, { force: true }); return { ok: false, erros: [`o ffmpeg não juntou: ${(r.stderr || '').trim().split('\n').pop()?.slice(0, 200) || `saiu com ${r.status}`}`] }; }
    // a conferência do motor (a mesma do vídeo de cada parte) e a duração, que é a soma
    const s = sonda(novo), final = roda('ffmpeg', ['-hide_banner', '-nostats', '-i', novo, '-af', 'ebur128=peak=true', '-f', 'null', '-']).stderr || '';
    const fim = final.slice(final.lastIndexOf('Summary:')), num = re => { const m = re.exec(fim); return m ? Number(m[1]) : NaN; };
    const lufs = num(/I:\s+(-?[\d.]+) LUFS/), pico = num(/Peak:\s+(-?[\d.]+) dBFS/);
    const ruim = motor.problemasDoVideo({ erros: roda('ffmpeg', ['-v', 'error', '-i', novo, '-f', 'null', '-']).stderr || '', video: s.video, audio: s.audio, duracao: s.duracao, lufs, pico, tamanho });
    const folga = 0.15 + 0.05 * segmentos.length;
    if (Math.abs(s.duracao - esperado) > folga) ruim.push(`duração ${s.duracao.toFixed(2)} s, mas a soma das partes é ${esperado.toFixed(2)} s`);
    if (ruim.length) { fs.rmSync(novo, { force: true }); return { ok: false, erros: ruim.map(x => `o vídeo juntado não passou na conferência: ${x}`) }; }
    fs.renameSync(novo, saida);
    fs.writeFileSync(path.join(pasta, `${capitulo}-tempos.txt`), textoDosTempos(tempos));
    const registro = { capitulo, nome, feito: new Date().toISOString(), duracao: Math.round(s.duracao * 100) / 100, tamanho, lufs, pico, ganho, abertura: Math.round(dura(ab) * 100) / 100, fecho: Math.round(dura(fe) * 100) / 100,
      partes: partes.map((p, i) => ({ parte: p.parte, video: p.video, versos: p.versos, titulo: p.titulo, arquivo: path.basename(p.arquivo), inicio: Math.round(tempos[i].inicio * 100) / 100, duracao: Math.round(p.duracao * 100) / 100 })) };
    fs.writeFileSync(path.join(pasta, `${capitulo}.json`), JSON.stringify(registro, null, 1) + '\n');
    return { ok: true, capitulo, nome, saida, pasta, tempos, duracao: s.duracao, lufs, pico, ganho, avisos, partes };
  });
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2), pos = [], opt = {};
  for (let i = 0; i < a.length; i++) { const m = /^--([a-z-]+)$/.exec(a[i]); if (!m) pos.push(a[i]); else if (['conferir', 'sem-cartoes'].includes(m[1])) opt[m[1]] = true; else opt[m[1]] = a[++i]; }
  if (pos.length !== 1) { console.error('uso: node longo/juntar.mjs <capítulo, como mosias-01> [--serie <pasta>] [--conferir] [--abertura <imagem ou mp4>] [--fecho <imagem ou mp4>] [--abertura-s 3] [--fecho-s 8] [--sem-cartoes]'); process.exit(2); }
  const r = await juntar(pos[0], { serie: opt.serie, abertura: opt.abertura, fecho: opt.fecho, aberturaS: opt['abertura-s'] ?? ABERTURA_S, fechoS: opt['fecho-s'] ?? FECHO_S, semCartoes: !!opt['sem-cartoes'], so: !!opt.conferir, diz: t => console.log(t) });
  if (!r.ok) { for (const e of r.erros) console.log(`✗ ${e}`); process.exit(1); }
  if (r.so) console.log(`dá para juntar ${r.nome}: ${r.partes.length} partes, ${relogio(r.duracao)}${r.abertura ? ', com abertura' : ''}${r.fecho ? ', com fecho' : ''}`);
  else console.log(`OK: ${r.nome} em ${r.saida}\n    ${relogio(r.duracao)}, ${r.lufs.toFixed(1)} LUFS, pico ${r.pico.toFixed(1)} dBFS${r.ganho ? `, ganho de ${r.ganho} dB` : ''}`);
  console.log(`\nos capítulos do vídeo (para a descrição do YouTube):\n${textoDosTempos(r.tempos)}`);
  for (const x of r.avisos) console.log(`aviso: ${x}`);
}
