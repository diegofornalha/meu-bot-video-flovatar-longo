# Vídeo Flovatar · Longos

O Livro de Mórmon em **vídeo longo horizontal** (1920 × 1080), no traço do Flovatar: um vídeo por capítulo, recontado
versículo a versículo, na mesma voz, com o mesmo elenco e a mesma legenda dos vídeos curtos.

Este é o repositório irmão do [meu-bot-video-flovatar](https://github.com/diegofornalha/meu-bot-video-flovatar), o dos
vídeos curtos verticais. O curto é o chamariz; o longo é o vídeo completo do capítulo.

## Um motor, dois formatos

Este repositório **não tem cópia do motor**. O palco, o 3D, a legenda, a auditoria, o render, o Estúdio e a leitura da
série moram no repositório dos curtos. Aqui fica só o que é próprio do longo:

| O que | Onde |
|---|---|
| A ficha do módulo (o que o meu-bot instala) | `modulos.json`, `video-flovatar-longo/` |
| A marca do motor que este repositório usa | `MOTOR_TAG`, em `video-flovatar-longo/config.sh` |
| O perfil dos longos: a tela, a pasta da série, as etapas e os pedidos | `video-flovatar-longo/perfil.json` |
| A etapa que só o longo tem: juntar as partes | `longo/juntar.mjs` |
| O que muda ao construir uma parte horizontal | `longo/GUIA-LONGO.md` |
| As histórias das partes, os roteiros em uso e o andamento publicado | `historias/`, `roteiros/`, `audio/`, `serie/` |

A regra para os dois repositórios não ficarem diferentes:

- o que serve aos dois formatos entra no motor (uma PR lá), e aqui só muda a linha do `MOTOR_TAG`;
- o perfil daqui diz só o que muda; o que ele não diz vem do perfil do motor (a narração e o vídeo usam os mesmos pedidos);
- `tests/alinhamento.test.mjs` falha se aparecer aqui um arquivo que é do motor, ou se o perfil não servir na marca fixada.

## As etapas

| # | Etapa | O que acontece |
|---|---|---|
| 1 | Versículos | O capítulo é dividido em blocos de versículos seguidos, sem pular nem repetir nenhum. Você aprova a divisão |
| 2 | Texto | Cada bloco é recontado na voz da série, versículo a versículo |
| 3 | Áudio | A narração de cada parte; você ouve e aprova |
| 4 | Vídeo da parte | Cada parte é animada na tela horizontal (um construtor e um revisor independente) |
| 5 | Finalização | As partes prontas viram um vídeo só (juntar), e você assiste e aprova: é a etapa que os curtos não têm |
| 6 | Publicar | O vídeo completo ganha data no YouTube, e o curto do capítulo aponta para ele |

## Usar

**Pelo meu-bot:** na página Módulos, importe este repositório pelo link e ligue o módulo. Ele baixa o motor na marca
fixada e abre o **Estúdio Flovatar · Longos**.

**No computador da série** (um clone deste repositório, apontado por `motor` na pasta da série):

```sh
sh base.sh                              # traz o motor na marca fixada (cópias que o git ignora, como node_modules)
node video-flovatar/serie.mjs           # o andamento da série
node video-flovatar/serie.mjs blocos    # as divisões dos capítulos e o que falta
node longo/juntar.mjs mosias-01 --conferir   # dá para juntar?
node longo/juntar.mjs mosias-01              # junta: mp4, lista de tempos e registro em entregas/4-completos
sh ferramentas/andamento.sh             # publica a cópia do andamento
```

Depois do `base.sh`, todo comando do guia da série (o do motor) vale aqui sem mudar nada. As pastas `video-flovatar/`,
`ferramentas/` e `narrador/` são cópias: nunca edite, a mudança some na próxima vez que o `base.sh` rodar.

A pasta da série (padrão `~/Desktop/vídeos/flovatar-longo`):

```
motor -> o clone deste repositório
roteiros-virais/blocos/mosias-01.json   a divisão do capítulo em blocos de versículos
entregas/1-textos                       o texto de cada parte
entregas/2-audios                       a narração de cada parte
entregas/3-videos/mosias/cap-01/parte-1 o vídeo de cada parte
entregas/4-completos/mosias/cap-01      o vídeo juntado, a lista de tempos e o registro
```

## Trocar a marca do motor

1. Mude `MOTOR_TAG` em `video-flovatar-longo/config.sh`.
2. `sh base.sh` e depois `sh longo/prova.sh`.
3. Suba a versão do módulo (`modulos.json` e `video-flovatar-longo/CHANGELOG.md`).

## Testes

```sh
sh base.sh && sh longo/prova.sh
```

A prova confere a sintaxe, o manifesto, o alinhamento com o motor, uma instalação de verdade numa porta de teste e a
junção de três partes de mentira geradas pelo ffmpeg.

## Licença

MIT. O motor e as peças têm as licenças deles (veja o repositório dos vídeos curtos). Áudio e vídeo nunca entram aqui.
