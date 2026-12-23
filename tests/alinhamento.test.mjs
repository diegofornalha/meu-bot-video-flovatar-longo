// O alinhamento com o motor. Este repositório é o dos vídeos longos e usa o motor do meu-bot-video-flovatar (o dos curtos)
// numa marca fixada: aqui não pode haver cópia de nada do motor. O que estes testes conferem:
//   - o manifesto, pelas regras do meu-bot (as do parseManifesto do app), e a versão;
//   - nada do motor está versionado aqui, nem com outro nome;
//   - o perfil dos longos serve no motor da marca (e o motor trazido pelo base.sh é o da marca);
//   - uma instalação de verdade (instalar, página só com token, testar, desinstalar) numa pasta temporária, numa porta
//     livre, sem rede: o motor é o que o base.sh já trouxe, e o lemo-opuscar, o claude e o ffmpeg são de mentira.
// Antes de rodar: sh base.sh (traz o motor). Sem o motor, os testes dizem isso em vez de passar em silêncio.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const manifesto = JSON.parse(fs.readFileSync(path.join(RAIZ, 'modulos.json'), 'utf8'));
const [m] = manifesto.modulos;
const PASTA = path.join(RAIZ, m.pasta || m.id);
const cfg = fs.readFileSync(path.join(PASTA, 'config.sh'), 'utf8');
const MARCA = /^MOTOR_TAG=(.+)$/m.exec(cfg)?.[1];
// onde o config.sh guarda o motor baixado (o mesmo cálculo dele, com a HOME de verdade)
const MOTOR = process.env.MOTOR_DIR || path.join(process.env.MEU_BOT_VIDEO_FONTES || path.join(os.homedir(), '.local', 'share', 'meu-bot-video', 'fontes'), `meu-bot-video-flovatar-${MARCA}`);
const temMotor = fs.existsSync(path.join(RAIZ, 'video-flovatar', 'perfil.mjs')) && fs.existsSync(path.join(MOTOR, 'video-flovatar', 'instalar.sh'));
const versionados = spawnSync('git', ['-C', RAIZ, 'ls-files'], { encoding: 'utf8' }).stdout.split('\n').filter(Boolean);

test('modulos.json: o que o meu-bot exige (regras do parseManifesto)', () => {
  assert.match(manifesto.produto, /^meu-bot-[a-z0-9-]{1,30}$/, 'produto = meu-bot-<nome>');
  assert.equal(manifesto.modulos.length, 1, 'repositório de um módulo só: uma entrada');
  assert.match(m.id, /^[a-z][a-z0-9-]{1,40}$/);
  assert.match(m.versao, /^\d+\.\d+\.\d+$/);
  assert.match(m.pasta, /^[a-z0-9][a-z0-9._-]{0,60}$/);
  for (const s of [m.instalar, m.desinstalar, m.testar]) { assert.match(s, /^[A-Za-z0-9_.-]{1,60}\.sh$/); assert.ok(fs.existsSync(path.join(PASTA, s)), `falta ${m.pasta}/${s}`); }
  assert.ok(m.rotulo.length <= 80 && m.descricao.length >= 20 && m.descricao.length <= 600, 'rotulo ≤ 80, descricao de 20 a 600');
  assert.ok(m.exemplos.length <= 6 && m.exemplos.every(e => e.length <= 200));
  for (const o of m.opcoes) { assert.match(o.chave, /^[a-zA-Z][A-Za-z0-9_]{0,40}$/); assert.ok(['texto', 'numero', 'booleano'].includes(o.tipo)); }
  assert.ok(m.passos.length <= 10);
  for (const p of m.passos) { assert.match(p.id, /^[a-z][a-z0-9-]{0,40}$/); assert.match(p.conclui, /^(credenciais|ligado|testado|manual|opcao:[a-zA-Z][A-Za-z0-9_]{0,40})$/); }
  assert.ok(m.guia.paraQue.length <= 600 && m.guia.cuidados.length <= 8 && m.guia.cuidados.every(c => c.length <= 300));
  assert.ok(m.requisitos.length >= 3 && m.requisitos.every(r => r.length <= 200));
  assert.ok(m.pagina.rotulo.length > 0 && m.pagina.rotulo.length <= 30, 'pagina.rotulo até 30');
  assert.ok(Number.isInteger(m.pagina.porta) && m.pagina.porta >= 1024 && m.pagina.porta <= 65535);
  assert.match(m.pagina.caminho, /^\/[A-Za-z0-9._~/-]{0,200}$/);
  assert.equal(/^ID=(.+)$/m.exec(cfg)?.[1], m.id, 'config.sh: o ID é o do modulos.json');
  assert.equal(/^PRODUTO=(.+)$/m.exec(cfg)?.[1], manifesto.produto, 'config.sh: o PRODUTO é o do modulos.json');
  assert.equal(Number(/^PORTA=\$\{PORTA_DE_TESTE:-(\d+)\}$/m.exec(cfg)?.[1]), m.pagina.porta, 'config.sh: a PORTA é a do modulos.json');
  assert.notEqual(m.pagina.porta, 8884, 'a porta não é a do Estúdio dos vídeos curtos');
  assert.equal(/^## (\d+\.\d+\.\d+)/m.exec(fs.readFileSync(path.join(PASTA, 'CHANGELOG.md'), 'utf8'))?.[1], m.versao, 'CHANGELOG.md e modulos.json com a mesma versão');
  assert.match(MARCA, /^video-flovatar-v\d+\.\d+\.\d+$/, 'config.sh: MOTOR_TAG é uma marca do motor');
});

test('o motor não mora aqui: nada dele está versionado, nem com outro nome', () => {
  const doMotor = versionados.filter(f => /^(video-flovatar|ferramentas|narrador|pecas|personagens|referencia)(\/|$)/.test(f) || f === 'perfil.json' || f === '.motor');
  assert.deepEqual(doMotor, [], 'video-flovatar/, ferramentas/, narrador/, pecas, personagens e o perfil.json da raiz são do base.sh, não do git');
  const ignora = fs.readFileSync(path.join(RAIZ, '.gitignore'), 'utf8');
  for (const p of ['/video-flovatar/', '/ferramentas/', '/narrador/', '/pecas', '/personagens', '/perfil.json', '/.motor']) assert.ok(ignora.split('\n').includes(p), `o .gitignore tem de ignorar ${p}`);
  assert.ok(temMotor, 'o motor não está neste clone: rode sh base.sh');
  // a narração de cada parte mede o tempo das palavras com o narrador do motor: sem ele, o audio-externo.py para no meio
  assert.ok(fs.existsSync(path.join(RAIZ, 'narrador', 'alinhar.py')), 'falta narrador/alinhar.py: o base.sh tem de trazer a pasta narrador do motor');
  // nenhum arquivo de código daqui tem o nome de um do motor: seria uma cópia que um dia fica diferente. Só os que o
  // contrato do módulo exige com esse nome (os scripts da pasta do módulo e o perfil) e os de qualquer repositório.
  const nomes = new Set(); const anda = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (e.isDirectory()) { if (!['node_modules', 'cenas', 'out'].includes(e.name)) anda(path.join(d, e.name)); } else nomes.add(e.name); } };
  anda(path.join(RAIZ, 'video-flovatar')); anda(path.join(RAIZ, 'ferramentas')); anda(path.join(RAIZ, 'narrador'));
  const permitidos = new Set([`${m.pasta}/config.sh`, `${m.pasta}/instalar.sh`, `${m.pasta}/desinstalar.sh`, `${m.pasta}/testar.sh`, `${m.pasta}/perfil.json`, `${m.pasta}/CHANGELOG.md`]);
  const repetidos = versionados.filter(f => /\.(mjs|js|sh|py|json|css|html|md)$/.test(f) && !permitidos.has(f) && f.includes('/') && !f.startsWith('.github/') && nomes.has(path.basename(f)));
  assert.deepEqual(repetidos, [], 'arquivo com o nome de um do motor: o que serve aos dois formatos mora no motor');
});

test('o perfil dos longos serve no motor da marca, e o motor deste clone é o da marca', async () => {
  assert.ok(temMotor, 'o motor não está neste clone: rode sh base.sh');
  assert.equal(fs.readFileSync(path.join(RAIZ, '.motor'), 'utf8').trim(), MARCA, 'o motor deste clone não é o da marca do config.sh: rode sh base.sh');
  assert.equal(fs.readlinkSync(path.join(RAIZ, 'perfil.json')), `${m.pasta}/perfil.json`, 'o perfil da raiz é um atalho para o da pasta do módulo');
  const { lerPerfil, preencher, valoresDoPedido, acaoDe, PERFIL_BASE } = await import(path.join(RAIZ, 'video-flovatar', 'perfil.mjs'));
  const { FORMATOS } = await import(path.join(RAIZ, 'video-flovatar', 'lib', 'formato.js'));
  const p = lerPerfil({ FLOVATAR_PERFIL: path.join(PASTA, 'perfil.json') });
  assert.equal(p.id, 'longos'); assert.equal(p.formato, 'horizontal'); assert.deepEqual([FORMATOS[p.formato].W, FORMATOS[p.formato].H], [1920, 1080]);
  assert.equal(p.youtube, 'capitulo', 'a data do YouTube é do capítulo (o vídeo juntado), não de cada parte');
  assert.deepEqual(p.etapas.map(e => e.k), ['versiculos', 'texto', 'audio', 'video', 'juntar', 'publicar']);
  assert.notEqual(p.serie, PERFIL_BASE.serie, 'a série dos longos tem a pasta dela');
  assert.equal(p.cache, '~/.cache/videos-flovatar-longo', 'e os rascunhos dela (os vNNN se repetem nos vídeos curtos)');
  assert.equal(p.titulo, PERFIL_BASE.titulo, 'o nome do Estúdio é o mesmo: só a marca do formato muda');
  // o que é igual nos dois formatos vem da base (o perfil daqui só diz o que muda): a narração e o vídeo usam os mesmos pedidos
  const base = k => PERFIL_BASE.etapas.find(e => e.k === k), daqui = k => p.etapas.find(e => e.k === k);
  assert.equal(acaoDe(daqui('audio'), 'gerar').pedido, acaoDe(base('audio'), 'gerar').pedido, 'o pedido da narração é o do motor');
  assert.deepEqual(daqui('video').acoes, base('video').acoes, 'as ações do vídeo são as do motor');
  // todo pedido se preenche sem sobrar chave: {cmd.juntar} aponta para a ferramenta deste repositório
  const v = valoresDoPedido(p, '/serie', { video: 'v001', nnn: '001', n: 1, nome: 'O rei ensina', capitulo: 'Mosias 1', id: 'mosias-01', versos: '1 a 8', partes: 'v001, v002', quantas: 2, fonte: 'https://exemplo.org/1', erro: 'x' });
  for (const e of p.etapas) for (const nome of Object.keys(e.acoes || {})) {
    const t = preencher(acaoDe(e, nome).pedido, v);
    assert.ok(t.length > 40, `${e.k}.${nome}: pedido vazio`); assert.doesNotMatch(t, /\{[a-z.]+\}|\[\[|\]\]/i, `${e.k}.${nome}: sobrou chave sem valor em "${t.slice(0, 80)}"`);
  }
  assert.match(preencher(acaoDe(daqui('juntar'), 'juntar').pedido, v), /node \/serie\/motor\/longo\/juntar\.mjs mosias-01/);
  // a finalização: quem junta não aprova; o Aprovado é o clique de quem assistiu, e o pedido dele só marca
  assert.equal(daqui('juntar').nome, 'Finalização'); assert.match(acaoDe(daqui('juntar'), 'juntar').pedido, /Não aprove o vídeo por mim/);
  const aprovar = preencher(acaoDe(daqui('juntar'), 'aprovar').pedido, v); assert.equal(acaoDe(daqui('juntar'), 'aprovar').botao, 'Aprovado');
  assert.match(aprovar, /^Assisti e aprovo o vídeo completo de Mosias 1 .*rode node \/serie\/motor\/video-flovatar\/serie\.mjs completo mosias-01 aprovado e depois sh \/serie\/motor\/ferramentas\/andamento\.sh/); assert.match(aprovar, /não junte de novo, não mexa nas partes e não publique nada/);
  assert.ok(fs.existsSync(path.join(RAIZ, 'longo', 'juntar.mjs')));
});

const portaLivre = () => new Promise(ok => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); }); });

test('instalar → Estúdio dos longos só com token → testar → desinstalar, numa pasta com espaço e numa porta de teste', { timeout: 120000 }, async () => {
  assert.ok(temMotor, 'o motor não está neste clone: rode sh base.sh');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'modulo longo com espaco '));
  const porta = await portaLivre();
  assert.ok(![8881, 8883, 8884, 8886, m.pagina.porta].includes(porta));
  const dir = path.join(tmp, 'modulos', m.id), token = 'tokenDeTeste1234567890abcdefABCDEF', bin = path.join(tmp, '.local', 'bin'), lemo = path.join(tmp, 'lemo');
  fs.mkdirSync(dir, { recursive: true }); fs.mkdirSync(bin, { recursive: true });
  fs.writeFileSync(path.join(dir, 'pagina.token'), token, { mode: 0o600 });
  for (const c of ['claude', 'ffmpeg']) fs.writeFileSync(path.join(bin, c), '#!/bin/sh\nexit 0\n', { mode: 0o755 });   // de mentira: o teste não chama
  fs.mkdirSync(path.join(lemo, 'core', 'render'), { recursive: true }); fs.writeFileSync(path.join(lemo, 'core', 'render', 'page.mjs'), ''); fs.mkdirSync(path.join(lemo, 'node_modules', 'playwright-core'), { recursive: true });
  // uma série longa de mentira: um capítulo planejado, ainda sem divisão
  const serie = path.join(tmp, 'serie longa'); fs.mkdirSync(path.join(serie, 'entregas', '1-textos'), { recursive: true }); fs.mkdirSync(path.join(serie, 'motor'), { recursive: true });
  fs.mkdirSync(path.join(serie, 'roteiros-virais'), { recursive: true }); fs.writeFileSync(path.join(serie, 'roteiros-virais', 'serie.json'), JSON.stringify({ capitulos: ['mosias-01'] }));
  fs.writeFileSync(path.join(dir, 'opcoes.json'), JSON.stringify({ SERIE_DIR: serie }));
  const limpo = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(MODULO_|FLOVATAR_|SERIE_|PORTA)/.test(k)));
  const env = { ...limpo, HOME: tmp, MOTOR_DIR: MOTOR, PORTA_DE_TESTE: String(porta), LEMO_DIR: lemo, MODULO_VERSAO: m.versao, MODULO_DIR: dir, MODULO_OPCOES: path.join(dir, 'opcoes.json'), MODULO_PAGINA_TOKEN: path.join(dir, 'pagina.token'), MODULO_DADOS: path.join(tmp, 'dados') };
  const sh = s => spawnSync('sh', [path.join(PASTA, s)], { cwd: PASTA, env, encoding: 'utf8', timeout: 60000 });
  const base = `http://127.0.0.1:${porta}`, bearer = { headers: { authorization: `Bearer ${token}` } };
  try {
    assert.notEqual(spawnSync('sh', [path.join(PASTA, m.instalar)], { cwd: PASTA, env: { ...env, MODULO_DIR: '' }, encoding: 'utf8' }).status, 0, 'sem MODULO_DIR o instalador recusa');
    const semMotor = spawnSync('sh', [path.join(PASTA, m.instalar)], { cwd: PASTA, env: { ...env, MOTOR_DIR: path.join(tmp, 'nao-ha'), MOTOR_URL: path.join(tmp, 'tambem-nao') }, encoding: 'utf8', timeout: 60000 });
    assert.notEqual(semMotor.status, 0, 'sem conseguir o motor o instalador recusa'); assert.match(semMotor.stdout, /não consegui baixar o motor/);
    const i = sh(m.instalar);
    assert.equal(i.status, 0, i.stdout + i.stderr);
    assert.match(i.stdout, new RegExp(`${m.id}=no-ar porta=${porta}`));
    assert.ok(fs.existsSync(path.join(dir, 'app', 'lib', 'flov.js')) && fs.existsSync(path.join(dir, 'app', 'serie.mjs')), 'o motor foi copiado para a pasta do módulo');
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir, 'perfil.json'), 'utf8')), JSON.parse(fs.readFileSync(path.join(PASTA, 'perfil.json'), 'utf8')), 'o perfil dos longos fica ao lado da pasta app/');
    assert.equal(fs.readFileSync(path.join(dir, 'motor.marca'), 'utf8').trim(), MARCA);

    assert.equal((await fetch(`${base}/`)).status, 403, 'sem token: recusado');
    assert.deepEqual(await (await fetch(`${base}/api/saude`, bearer)).json(), { ok: true, versao: m.versao }, 'a versão da página é a deste módulo');
    // a página é a dos longos: o perfil, as seis etapas e o capítulo planejado esperando a divisão
    const s = await (await fetch(`${base}/api/serie`, bearer)).json();
    assert.equal(s.ok, true, JSON.stringify(s).slice(0, 300)); assert.equal(s.tipo, 'longos'); assert.equal(s.perfil.marca, '· Longos (horizontal)');
    assert.deepEqual(s.perfil.etapas.map(e => e.k), ['versiculos', 'texto', 'audio', 'video', 'juntar', 'publicar']);
    assert.equal(s.perfil.pastas.completos, 'entregas/4-completos');
    assert.deepEqual(s.conteudo.capitulos.map(c => [c.id, c.etapas.versiculos, c.etapas.juntar, c.etapas.publicar]), [['mosias-01', 'dividir', 'espera', 'espera']]);
    assert.equal((await (await fetch(`${base}/api/estado`, bearer)).json()).dados, path.join(tmp, 'dados'), 'os dados são os deste módulo');

    const t = sh(m.testar);
    assert.match(t.stdout, new RegExp(`^ferramenta\\tmotor\\t.*${MARCA}`, 'm')); assert.match(t.stdout, /^ferramenta\tjuntar\t/m);
    assert.match(t.stdout, /^ferramenta\testudio-flovatar\tEstúdio Flovatar · Longos \(horizontal\) /m, 'o teste diz o nome da página dos longos');
    assert.match(t.stdout.trim().split('\n').at(-1), /^teste=ok$/, t.stdout);
    assert.equal(sh(m.instalar).status, 0, 'instalar de novo funciona');
    const d = sh(m.desinstalar);
    assert.equal(d.status, 0, d.stdout + d.stderr); assert.match(d.stdout, new RegExp(`${m.id}=parado`));
    await assert.rejects(fetch(`${base}/api/saude`, bearer), 'depois de desligar a página sai do ar');
    assert.ok(fs.existsSync(path.join(tmp, 'dados')), 'desligar não apaga os dados');
    assert.match(sh(m.testar).stdout.trim().split('\n').at(-1), /^teste=erro /);
  } finally { sh(m.desinstalar); fs.rmSync(tmp, { recursive: true, force: true }); }
});
