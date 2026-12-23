#!/bin/sh
# Liga o módulo dos vídeos longos. Ele não tem página nem motor próprios: baixa o motor do Vídeo Flovatar na marca fixada
# (MOTOR_TAG, no config.sh), deixa o perfil dos longos ao lado da pasta app/ e roda o instalar.sh do motor com o nome, a
# porta e os dados deste módulo. Quem roda é o meu-bot (página Módulos), neste Mac ou por SSH numa cópia desta pasta.
# Recebe MODULO_DIR, MODULO_PAGINA_TOKEN, MODULO_OPCOES e MODULO_VERSAO; PORTA_DE_TESTE muda a porta e MOTOR_DIR aponta
# para um motor que já está na máquina (os testes usam, para não ir à rede).
set -eu
AQUI=$(cd "$(dirname "$0")" && pwd)
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
: "${MODULO_DIR:?rode pelo meu-bot (página Módulos): falta MODULO_DIR}"
: "${MODULO_PAGINA_TOKEN:?rode pelo meu-bot (página Módulos): falta MODULO_PAGINA_TOKEN}"
. "$AQUI/config.sh"
command -v node >/dev/null 2>&1 || { echo "falta o Node 20 ou mais novo nesta máquina (comando node)"; exit 2; }
trazer_motor || { echo "não consegui baixar o motor ($MOTOR_TAG) de $MOTOR_URL: confira a internet e o git desta máquina"; exit 2; }
mkdir -p "$MODULO_DIR"
# o perfil tem de servir neste motor: perfil errado aqui é melhor que página fora do ar depois
ERRO=$(FLOVATAR_PERFIL="$AQUI/perfil.json" node -e 'import(process.argv[1]).then(m => { m.lerPerfil(); }).catch(e => { console.log(String(e.message || e).split("\n")[0]); })' "$MOTOR_DIR/video-flovatar/perfil.mjs" 2>&1)
[ -z "$ERRO" ] || { echo "o perfil dos vídeos longos não serve no motor $MOTOR_TAG: $ERRO"; exit 2; }
cp "$AQUI/perfil.json" "$MODULO_DIR/perfil.json.novo"; mv "$MODULO_DIR/perfil.json.novo" "$MODULO_DIR/perfil.json"
printf '%s\n' "$MOTOR_TAG" > "$MODULO_DIR/motor.marca"
export MODULO_ID="$ID" MODULO_PORTA="$PORTA" MODULO_PRODUTO="$PRODUTO" MODULO_DADOS="$DADOS"
exec sh "$MOTOR_DIR/video-flovatar/instalar.sh"
