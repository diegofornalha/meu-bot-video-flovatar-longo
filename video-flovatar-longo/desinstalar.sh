#!/bin/sh
# Desliga o módulo: para o Estúdio dos vídeos longos. Nunca apaga os dados, os vídeos nem o motor baixado.
set -eu
AQUI=$(cd "$(dirname "$0")" && pwd)
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
: "${MODULO_DIR:?rode pelo meu-bot (página Módulos): falta MODULO_DIR}"
. "$AQUI/config.sh"
export MODULO_ID="$ID" MODULO_PORTA="$PORTA" MODULO_PRODUTO="$PRODUTO" MODULO_DADOS="$DADOS"
if motor_pronto; then exec sh "$MOTOR_DIR/video-flovatar/desinstalar.sh"; fi
# sem o motor na máquina: para o serviço por aqui mesmo
PIDF="$MODULO_DIR/servico.pid"
if [ -f "$PIDF" ]; then kill "$(cat "$PIDF")" 2>/dev/null || true; rm -f "$PIDF"; fi
echo "$ID=parado (os dados ficaram em $DADOS)"
