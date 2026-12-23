#!/bin/sh
# Teste do módulo (contrato do meu-bot): uma linha "ferramenta<TAB>nome<TAB>descrição" por coisa que o módulo oferece
# e, no fim, "teste=ok" ou "teste=erro <motivo>". As conferências são as do motor (Node, ffmpeg, Claude Code, renderizador
# e a página no ar); daqui saem só as duas linhas próprias: a marca do motor e a ferramenta de juntar.
AQUI=$(cd "$(dirname "$0")" && pwd)
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
. "$AQUI/config.sh"
MODULO_DIR=${MODULO_DIR:-$HOME/.local/share/meu-bot/modulos/$ID}
printf 'ferramenta\tmotor\tO motor do Vídeo Flovatar na marca %s (o mesmo dos vídeos curtos)\n' "$MOTOR_TAG"
printf 'ferramenta\tjuntar\tJunta as partes prontas de um capítulo no vídeo completo (longo/juntar.mjs, no repositório da série)\n'
motor_pronto || { echo "teste=erro o motor ($MOTOR_TAG) ainda não está nesta máquina: desligue e ligue o módulo"; exit 0; }
# o nome da página sai do perfil: o que está ao lado da pasta app/ (o instalado) ou, antes de ligar, o desta pasta
PERFIL="$MODULO_DIR/perfil.json"; [ -f "$PERFIL" ] || PERFIL="$AQUI/perfil.json"
export MODULO_DIR FLOVATAR_PERFIL="$PERFIL" MODULO_ID="$ID" MODULO_PORTA="$PORTA" MODULO_PRODUTO="$PRODUTO" MODULO_DADOS="$DADOS"
exec sh "$MOTOR_DIR/video-flovatar/testar.sh"
