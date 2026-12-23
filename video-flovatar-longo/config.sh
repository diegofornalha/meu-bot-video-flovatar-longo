# O que os scripts do módulo dividem. O ID e a PORTA são os do modulos.json (o tests/alinhamento.test.mjs confere que batem).
ID=video-flovatar-longo
PORTA=${PORTA_DE_TESTE:-8887}
PRODUTO=meu-bot-video-flovatar-longo
# O motor: o repositório meu-bot-video-flovatar (o dos vídeos curtos), fixado na marca testada. Este repositório não tem
# cópia de nada dele: melhoria que serve aos dois formatos entra lá, e aqui só muda esta linha.
MOTOR_TAG=video-flovatar-v0.24.0
MOTOR_URL=${MOTOR_URL:-https://github.com/diegofornalha/meu-bot-video-flovatar}
FONTES=${MEU_BOT_VIDEO_FONTES:-$HOME/.local/share/meu-bot-video/fontes}
MOTOR_DIR=${MOTOR_DIR:-$FONTES/meu-bot-video-flovatar-$MOTOR_TAG}
# Os dados (projetos, as regras aprendidas) ficam fora da pasta do módulo: desligar ou atualizar nunca apaga.
DADOS=${MODULO_DADOS:-${MEU_BOT_VIDEO_DADOS:+$MEU_BOT_VIDEO_DADOS/flovatar-longo}}
DADOS=${DADOS:-$HOME/.local/share/meu-bot-video/flovatar-longo}

motor_pronto() { [ -f "$MOTOR_DIR/video-flovatar/instalar.sh" ] && [ -f "$MOTOR_DIR/video-flovatar/perfil.mjs" ]; }
# Baixa o motor na marca fixada (uma vez por marca; a pasta leva a marca no nome). Baixa ao lado e troca: inteiro ou nada.
trazer_motor() {
  motor_pronto && return 0
  command -v git >/dev/null 2>&1 || { echo "falta o git nesta máquina (é com ele que o módulo baixa o motor)"; return 1; }
  mkdir -p "$(dirname "$MOTOR_DIR")"; rm -rf "$MOTOR_DIR.novo"
  git -c advice.detachedHead=false clone -q --depth 1 --branch "$MOTOR_TAG" "$MOTOR_URL" "$MOTOR_DIR.novo" || { rm -rf "$MOTOR_DIR.novo"; return 1; }
  rm -rf "$MOTOR_DIR"; mv "$MOTOR_DIR.novo" "$MOTOR_DIR"
  motor_pronto
}
