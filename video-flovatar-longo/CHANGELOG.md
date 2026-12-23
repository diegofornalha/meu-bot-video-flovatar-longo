# Mudanças do módulo Vídeo Flovatar · Longos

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
