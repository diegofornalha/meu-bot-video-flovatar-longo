# O que muda no vídeo longo

O guia da série é o do motor (`ferramentas/guia/`, o contrato e as regras em `video-flovatar/`). Tudo o que está lá vale
aqui. Este arquivo diz só o que é diferente quando a história é uma **parte** de um vídeo longo.

## A tela

- Toda história daqui declara a tela horizontal no `usa.json`: `"formato": "horizontal"` (1920 × 1080). Sem isso o motor
  monta a cena vertical. A prova do repositório recusa história sem essa linha.
- A faixa da legenda, os planos prontos e as margens do horizontal vêm do motor (`video-flovatar/lib/formato.js`). Nada
  de número de tela escrito na cena: use os planos e as medidas do formato.
- A tela é larga: cabem dois ou três personagens lado a lado e mais cenário. Não estique um enquadramento vertical;
  componha de novo.

## A parte

- Uma parte é um bloco de versículos seguidos do capítulo (`roteiros-virais/blocos/<capítulo>.json` na pasta da série).
  O slug dela começa com o capítulo e a parte: `mosias-01-p1-...`. A narração é a NNN e o vídeo é o vNNN, como nos curtos.
- A narração reconta o bloco versículo a versículo, sem pular nem inventar. A cena acompanha a ordem dos versículos.
- A referência fica na tela: capítulo e versículos da parte (por exemplo, Mosias 1:1–8), discreta, fora da faixa da
  legenda, no começo da parte.
- O elenco e os cenários são os já aprovados no vídeo curto do capítulo: mesmos personagens, mesmas roupas, mesmo mundo.
  Quem assiste ao curto e vem para o longo tem de reconhecer a história.
- A parte não tem gancho viral nem fecho próprio: ela começa onde a anterior parou e termina onde a próxima começa. O
  primeiro e o último quadro são calmos, para a emenda não dar salto (sem movimento de câmera cortado no meio).

## Juntar

- `node longo/juntar.mjs <capítulo>` junta as partes prontas na ordem dos blocos. Ele recusa se a divisão não foi
  aprovada, se falta parte, se alguma está em produção ou se algum mp4 não é horizontal.
- A abertura é a vinheta da série: o livro se abrindo, em horizontal, o mesmo vídeo em todo capítulo. Ela mora na pasta
  da série (`vinhetas/abertura.mp4`) e o juntar a põe antes da primeira parte. O primeiro capítulo do YouTube começa em
  0:00 e leva a abertura dentro. Monta-se com `node ferramentas/vinheta.mjs abertura <animação.mp4>`.
  O som dela é uma trilha de efeitos sintetizada, no tempo da animação: as deixas estão em `longo/abertura-sons.json`.
  Para refazer: `python3 ferramentas/efeitos.py longo/abertura-sons.json 9 <efeitos.wav>` e depois
  `node ferramentas/vinheta.mjs abertura <animação.mp4> --som <efeitos.wav>`.
- A recapitulação, quando o capítulo tem, vem antes da abertura. É a parte 0 da divisão (`"recapitulacao"`: o número da
  narração, o slug `<capítulo>-p0-…`, o título e a `fonte`, que é o capítulo resumido). Faz-se como qualquer parte, só
  que curta (20 a 30 s) e sem versículo a versículo: resume de onde a história vem, sem adiantar nada do capítulo. Na
  cena, reaproveite o elenco e os cenários do capítulo resumido; a referência na tela é a dele.
- O fecho com a chamada (curtir, se inscrever) é dos vídeos curtos: o vídeo longo não termina com chamada, e as partes
  não levam vinheta.
- Um capítulo pode trocar a abertura ou ganhar um fecho: `historias/<capítulo>/abertura.png` e `fecho.png` (imagens do
  tamanho da tela), ou `--abertura` e `--fecho` com uma imagem ou um mp4. Um fecho segura a tela por alguns segundos: é
  onde o YouTube põe os vídeos sugeridos.
- O vídeo sai em `entregas/4-completos/<livro>/cap-CC`, com a lista de tempos de cada bloco (os capítulos do vídeo, para a
  descrição do YouTube). Depois de juntar, um revisor assiste ao vídeo inteiro: as emendas, o volume e a legenda.
- Parte refeita depois de juntar: a página mostra "Juntar de novo".
- **Juntado não é pronto.** O vídeo completo espera a pessoa assistir: na página, o bloco da Finalização do capítulo
  mostra a duração, a lista de tempos e o botão **Aprovado**. Pela linha de comando:
  `node video-flovatar/serie.mjs completo <capítulo> aprovado` (ou `desmarcar`). Só o aprovado pode ganhar data no
  YouTube. Quem aprova é sempre a pessoa: o revisor dá o parecer, não a aprovação. Juntar de novo pede a aprovação
  outra vez (a marca vale para aquele arquivo).

## Os rascunhos

Os números vNNN desta série são os mesmos dos vídeos curtos (v001, v002…), mas são outros vídeos. Por isso os rascunhos,
os vereditos e as medidas daqui ficam em `~/.cache/videos-flovatar-longo`, e não na pasta dos curtos. As ferramentas
já usam a pasta certa; quem passa um scratch a um agente passa uma subpasta dela. No pedido e no relatório, diga sempre
"a parte vNNN da série de vídeos longos".

## O que não muda

A auditoria, a conferência do mp4, o revisor independente, Deus só como luz, nenhuma violência na tela, a narração
aprovada que não se mexe, um render por vez na máquina e nada publicado sem o OK de quem cuida da série.
