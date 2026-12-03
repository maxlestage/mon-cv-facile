#!/usr/bin/env bash
# Fabrique, à partir de donnees.ry, les fichiers que le site sert tels quels :
#   public/cv/Maxime-Lestage-CV.pdf       le CV A4 en français  (page /cv-pdf)
#   public/cv/Maxime-Lestage-Resume.pdf   le CV A4 en anglais   (page /en/cv-pdf)
#   public/img/og-fr.png, og-en.png       les images d'aperçu des liens partagés
# L'application est servie le temps de les imprimer avec Chrome (ou Chromium).
#   ./scripts/generer.sh                  CHROME=/chemin/vers/chrome pour en choisir un
set -euo pipefail

cd "$(dirname "$0")/.."
FACILE="${FACILE:-$(command -v facile)}"

chrome="${CHROME:-}"
if [ -z "$chrome" ]; then
  for c in google-chrome google-chrome-stable chromium chromium-browser /opt/pw-browsers/chromium-*/chrome-linux64/chrome; do
    if command -v "$c" >/dev/null 2>&1; then chrome="$(command -v "$c")"; break; fi
  done
fi
if [ -z "$chrome" ]; then
  echo "       Pas de Chrome : le PDF et les images d'aperçu déjà dans public/ sont gardés." >&2
  exit 0
fi

port=$((40000 + RANDOM % 10000))
PORT=$port FACILE_ENV=production "$FACILE" serve . >/dev/null 2>&1 &
server=$!
profile="$(mktemp -d)"
trap 'kill $server 2>/dev/null || true; rm -rf "$profile"' EXIT
for _ in $(seq 1 50); do
  curl -fs "http://127.0.0.1:$port/health" >/dev/null 2>&1 && break
  sleep 0.2
done

run_chrome() {
  "$chrome" --headless=new --no-sandbox --disable-gpu --hide-scrollbars --no-first-run \
    --user-data-dir="$profile" --virtual-time-budget=8000 "$@" >/dev/null 2>&1
}

mkdir -p public/cv
run_chrome --no-pdf-header-footer --print-to-pdf="public/cv/Maxime-Lestage-CV.pdf" "http://127.0.0.1:$port/cv-pdf"
run_chrome --no-pdf-header-footer --print-to-pdf="public/cv/Maxime-Lestage-Resume.pdf" "http://127.0.0.1:$port/en/cv-pdf"
run_chrome --window-size=1200,630 --screenshot="public/img/og-fr.png" "http://127.0.0.1:$port/og"
run_chrome --window-size=1200,630 --screenshot="public/img/og-en.png" "http://127.0.0.1:$port/en/og"
echo "-----> PDF et images d'aperçu faits avec $(basename "$chrome")"
