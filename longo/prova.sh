#!/bin/sh
# A prova deste repositório. Só lê: não muda nada.   sh longo/prova.sh
# O motor (video-flovatar/, ferramentas/) não é conferido aqui: a prova dele é a do repositório dele, na marca fixada.
RAIZ=$(cd "$(dirname "$0")/.." && pwd); cd "$RAIZ"; export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"; ERROS=0
sh base.sh --conferir || { echo "ERRO motor: rode sh base.sh"; ERROS=$((ERROS+1)); }
for f in longo/*.mjs tests/*.mjs historias/*/main.js; do
  [ -f "$f" ] || continue; node --check "$f" 2>/dev/null && echo "ok   js    $f" || { echo "ERRO js    $f"; ERROS=$((ERROS+1)); }; done
for f in base.sh longo/*.sh video-flovatar-longo/*.sh; do
  [ -f "$f" ] || continue; sh -n "$f" 2>/dev/null && echo "ok   sh    $f" || { echo "ERRO sh    $f"; ERROS=$((ERROS+1)); }; done
for f in modulos.json package.json video-flovatar-longo/perfil.json serie/*.json serie/rodadas/*.json historias/*/usa.json; do
  [ -f "$f" ] || continue; node -e "JSON.parse(require('fs').readFileSync(process.argv[1],'utf8'))" "$f" 2>/dev/null && echo "ok   json  $f" || { echo "ERRO json  $f"; ERROS=$((ERROS+1)); }; done
# Áudio e vídeo nunca entram no repositório.
M=$(git ls-files 2>/dev/null | grep -Ei '\.(mp3|wav|m4a|ogg|flac|mp4|mov|webm)$' | head -5)
[ -z "$M" ] && echo "ok   mídia nenhum áudio ou vídeo no repositório" || { echo "ERRO mídia no repositório: $M"; ERROS=$((ERROS+1)); }
# Toda história daqui é horizontal: a tela do perfil.
for f in historias/*/usa.json; do
  [ -f "$f" ] || continue; node -e "process.exit(JSON.parse(require('fs').readFileSync(process.argv[1],'utf8')).formato === 'horizontal' ? 0 : 1)" "$f" && echo "ok   tela  $f" || { echo "ERRO tela  $f: falta \"formato\": \"horizontal\""; ERROS=$((ERROS+1)); }; done
SAIDA=$(mktemp)
if node --test tests/alinhamento.test.mjs tests/juntar.test.mjs >"$SAIDA" 2>&1; then echo "ok   testes $(grep -E '^(#|ℹ) (pass|fail|skipped)' "$SAIDA" | tr '\n' ' ')"
else cat "$SAIDA"; echo "ERRO testes"; ERROS=$((ERROS+1)); fi
rm -f "$SAIDA"
echo "erros: $ERROS"; [ $ERROS -eq 0 ]
