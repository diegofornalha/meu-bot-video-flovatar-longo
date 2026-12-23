#!/bin/sh
# base.sh — traz o motor para dentro deste clone, na marca fixada (MOTOR_TAG, em video-flovatar-longo/config.sh).
#   sh base.sh            traz (ou atualiza para a marca de agora) e diz o que fez
#   sh base.sh --conferir só diz se o motor daqui é o da marca (sai com 1 se não for)
# Este repositório não versiona o motor: video-flovatar/, ferramentas/, narrador/, pecas e personagens são cópias que o git ignora,
# como uma pasta node_modules. Com elas no lugar, todo comando do guia da série vale aqui sem mudar uma letra
# (node video-flovatar/serie.mjs, sh video-flovatar/tools/render.sh, sh ferramentas/andamento.sh ...), e o perfil dos
# vídeos longos (perfil.json, um atalho para video-flovatar-longo/perfil.json) faz o motor trabalhar na tela horizontal.
# Nunca edite essas cópias: a mudança some na próxima vez. Melhoria do motor é uma PR no meu-bot-video-flovatar.
set -eu
RAIZ=$(cd "$(dirname "$0")" && pwd)
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
. "$RAIZ/video-flovatar-longo/config.sh"
MARCA=$(cat "$RAIZ/.motor" 2>/dev/null || true)
if [ "${1:-}" = "--conferir" ]; then
  [ "$MARCA" = "$MOTOR_TAG" ] && [ -f "$RAIZ/video-flovatar/serie.mjs" ] && { echo "motor: $MOTOR_TAG"; exit 0; }
  echo "o motor deste clone ${MARCA:+é o $MARCA, e }tem de ser o $MOTOR_TAG: rode sh base.sh"; exit 1
fi
command -v rsync >/dev/null 2>&1 || { echo "falta o rsync nesta máquina"; exit 2; }
trazer_motor || { echo "não consegui baixar o motor ($MOTOR_TAG) de $MOTOR_URL: confira a internet e o git"; exit 2; }
# as cenas de trabalho (video-flovatar/cenas) e o que o npm instalou ficam: o resto é trocado pelo da marca.
# narrador/ é o que mede o tempo de cada palavra da narração (o ferramentas/audio-externo.py chama o narrador/alinhar.py)
for p in video-flovatar ferramentas narrador; do
  mkdir -p "$RAIZ/$p"
  rsync -a --delete --exclude '/cenas/' --exclude 'node_modules/' --exclude '/out/' --exclude '__pycache__/' "$MOTOR_DIR/$p/" "$RAIZ/$p/"
done
ln -sfn video-flovatar/pecas "$RAIZ/pecas"
ln -sfn video-flovatar/personagens "$RAIZ/personagens"
ln -sfn video-flovatar-longo/perfil.json "$RAIZ/perfil.json"
# o catálogo de peças e as folhas de estudo (de terceiros, fora dos dois repositórios): os do clone dos vídeos curtos, se ele
# estiver ao lado deste (ou em FLOVATAR_REFERENCIA)
REF=${FLOVATAR_REFERENCIA:-$RAIZ/../meu-bot-video-flovatar/referencia}
if [ ! -e "$RAIZ/referencia" ] && [ -d "$REF" ]; then ln -sfn "$(cd "$REF" && pwd)" "$RAIZ/referencia"; fi
printf '%s\n' "$MOTOR_TAG" > "$RAIZ/.motor"
[ "$MARCA" = "$MOTOR_TAG" ] && echo "motor: $MOTOR_TAG (já era; cópia refeita)" || echo "motor: ${MARCA:-nenhum} → $MOTOR_TAG"
