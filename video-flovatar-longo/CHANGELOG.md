# Mudanças do módulo Vídeo Flovatar · Longos

## 0.5.4

- **A aprovação aparece segundos depois de a conversa concluir.** No app, a linha ficava em "aprovação pedida no
  chat" por até cinco minutos depois de o pedido ser concluído, porque a página recebia do GitHub a cópia velha do
  andamento. Agora ela lê a cópia pelo commit de agora e fica verde em uns cinco segundos.
- O contador "desde o início" voltou a andar de segundo em segundo.
- Motor na marca `video-flovatar-v0.29.1`.

## 0.5.3

- **O Aprovado responde na hora.** No app, depois do Aprovado (do mp3 ou do vídeo completo) a linha mostra "aprovação
  pedida no chat" no lugar dos botões e fica verde sozinha quando a conversa marca. Antes ela continuava oferecendo o
  botão por um ou dois minutos.
- Motor na marca `video-flovatar-v0.29.0`.

## 0.5.2

- **Ouvir abre uma caixa.** O Ouvir do mp3 que espera você abre uma caixa com o tocador, o **Aprovado** e o **Fechar**:
  dá para aprovar ali, depois de ouvir, ou fechar e aprovar pelo Aprovado da linha. No app, quem toca é o próprio app
  (ele precisa estar numa versão que toca áudio; senão o recado mostra o botão da pasta).
- Motor na marca `video-flovatar-v0.28.0`.

## 0.5.1

- **Ouvir e Aprovado, lado a lado.** O mp3 que espera você tem dois botões na tabela e na Finalização, no lugar da frase
  "espera você ouvir e aprovar": o **Ouvir** (no computador da série toca na página; no app abre a pasta dos áudios e
  mostra o nome do mp3) e o **Aprovado**.
- O recado dos botões aparece mesmo com a tabela fechada, e a página rola até ele.
- Motor na marca `video-flovatar-v0.27.0`.

## 0.5.0

- **Finalização.** A etapa 5 deixou de se chamar Juntar e virou **Finalização**. Debaixo da tabela, cada capítulo tem o
  bloco dela: a ordem em que os pedaços entram no vídeo completo (recapitulação, abertura e partes), o que falta em
  cada um, a duração prevista e o botão Juntar quando todas as partes estão prontas.
- **Você assiste e aprova o vídeo completo.** Depois de juntado, o bloco mostra a duração, a lista de tempos para a
  descrição do YouTube, o botão que abre a pasta e o **Aprovado**. Só o vídeo aprovado libera o Agendar. Se as partes
  forem juntadas de novo, a aprovação é pedida outra vez.
- Motor na marca `video-flovatar-v0.26.0`.

## 0.4.1

- **Conserto: o tempo de cada palavra da narração.** O `base.sh` não trazia a pasta `narrador` do motor, e a montagem
  do mp3 de uma parte (`ferramentas/audio-externo.py`) parava na hora de medir as palavras. Agora a pasta vem junto.
  Quem já tem o clone: `sh base.sh`.

## 0.4.0

- **Botão "Aprovado" no áudio de cada parte.** O mp3 que espera você ouvir ganhou o botão **Aprovado**, debaixo de
  "espera você ouvir e aprovar": ouça o mp3 (o botão "Abrir áudios" leva à pasta) e clique. No app, o clique leva o
  pedido ao chat e a conversa marca no computador da série; a parte aprovada entra na fila do vídeo.
- A recapitulação aparece em cima das partes do capítulo, na ordem em que entra no vídeo.
- Motor na marca `video-flovatar-v0.25.0`.

## 0.3.0

- **Recapitulação.** O vídeo de um capítulo pode começar com um trecho curto (uns 20 a 30 s) que resume o capítulo de
  onde a história vem. Ela é a parte 0 da divisão (`"recapitulacao"` no arquivo dos blocos), feita como qualquer parte:
  texto, áudio e vídeo. A ordem do vídeo juntado passa a ser recapitulação, abertura e partes; na lista de tempos do
  YouTube ela é o primeiro capítulo.
- **A abertura tem som.** A vinheta do livro se abrindo leva uma trilha de efeitos no tempo da animação (a capa abre, as
  folhas viram, a história sobe). As deixas estão em `longo/abertura-sons.json`.
- Motor na marca `video-flovatar-v0.24.0`.

## 0.2.0

- **A abertura do vídeo juntado é a vinheta da série.** O livro se abrindo, em versão horizontal, entra antes da
  primeira parte de todo capítulo. Ela é um vídeo pronto na pasta da série (`vinhetas/abertura.mp4`, o `"vinhetas"` do
  perfil), montado por `node ferramentas/vinheta.mjs abertura <animação.mp4>`. Enquanto ela não existir, o juntar recusa;
  `--sem-cartoes` junta sem abertura nem fecho.
- `--abertura` e `--fecho` aceitam vídeo (mp4 na tela do formato, com som) além de imagem. A imagem do capítulo
  (`historias/<capítulo>/abertura.png`) continua valendo mais que a vinheta da série.
- Motor na marca `video-flovatar-v0.23.0` (as vinhetas). O fecho com a chamada para curtir e se inscrever é dos vídeos
  curtos; as partes do vídeo longo não levam.

## 0.1.2

- Motor na marca `video-flovatar-v0.22.2`: os rascunhos e os vereditos passam a ser de cada série. Os desta ficam em
  `~/.cache/videos-flovatar-longo` (o `"cache"` do perfil), e não se misturam com os dos vídeos curtos, que usam os
  mesmos números vNNN.

## 0.1.1

- O pedido de dividir o capítulo fala do tamanho certo de cada parte (mais ou menos o de um vídeo curto; os limites são
  os da receita do vídeo longo, no motor dos Roteiros virais) e manda conferir a divisão pelos dois conferidores.
- `longo/juntar.mjs` escreve o nome do livro como a série escreve (`livros`, no `serie.json` dos roteiros): "1 Néfi 3".

## 0.1.0

O começo: o módulo dos vídeos longos horizontais (1920 × 1080) do Livro de Mórmon, um vídeo por capítulo.

- Não tem motor próprio. Usa o motor do Vídeo Flovatar (o repositório dos vídeos curtos) na marca `video-flovatar-v0.22.1`,
  fixada no `config.sh`. O instalador baixa o motor nessa marca e sobe a mesma página, com o perfil dos longos.
- O perfil (`perfil.json`) diz só o que muda: a tela horizontal, a pasta da série e as seis etapas (Versículos, Texto,
  Áudio, Vídeo da parte, Juntar, Publicar). O que é igual nos dois formatos vem do motor.
- `longo/juntar.mjs`, a etapa que só o longo tem: junta as partes prontas do capítulo na ordem dos blocos de versículos,
  com abertura e fecho opcionais, acerta o volume, confere a duração e grava a lista de tempos (os capítulos do vídeo no
  YouTube). Recusa se falta parte, se alguma não está pronta ou se a divisão não foi aprovada.
- `base.sh` traz o motor para dentro do clone (cópias que o git ignora), para todo comando do guia da série valer aqui.
- `tests/alinhamento.test.mjs` falha se aparecer aqui um arquivo que é do motor.
