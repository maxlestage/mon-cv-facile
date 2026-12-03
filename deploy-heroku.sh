#!/usr/bin/env bash
# Déploie le CV Facile sur Heroku, sans build sur Heroku : le programme
# `facile` (Linux x86_64, prêt à l'emploi) et l'application sont mis dans un
# slug, envoyé par la Platform API, puis publié.
#
#   HEROKU_API_KEY=... ./deploy-heroku.sh [nom-de-l-app]     (cv-lestage-facile par défaut)
#
# Lancé aussi par .github/workflows/deploy.yml à chaque mise à jour de master.
#
# L'application Heroku est créée (région eu, stack heroku-24) si elle n'existe pas.
set -euo pipefail

APP="${1:-${HEROKU_APP_NAME:-cv-lestage-facile}}"
API="https://api.heroku.com"
HERE="$(cd "$(dirname "$0")" && pwd)"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

auth=()
if [ -n "${HEROKU_API_KEY:-}" ]; then auth=(-H "Authorization: Bearer $HEROKU_API_KEY"); fi
heroku() { # heroku METHOD PATH [JSON]
  curl -fsS -X "$1" "$API$2" "${auth[@]}" \
    -H "Accept: application/vnd.heroku+json; version=3" -H "Content-Type: application/json" \
    ${3:+-d "$3"}
}
field() { python3 -c "import json,sys; print(json.load(sys.stdin)$1)"; }

# 1. Le programme facile : celui du PATH, sinon l'installeur de Rythme.
FACILE="$(command -v facile || true)"
if [ -z "$FACILE" ]; then
  echo "-----> Installation de Rythme et de Facile"
  curl -fsSL https://pub-557c67d3ac8344c8a14acaf22f106562.r2.dev/install.sh | sh -s -- --dir "$WORK/tools"
  "$WORK/tools/rythme" install facile --dir "$WORK/tools"
  FACILE="$WORK/tools/facile"
fi
echo "-----> $("$FACILE" version)"
"$FACILE" check "$HERE"
"$FACILE" test "$HERE"

# 2. L'application Heroku.
if ! heroku GET "/apps/$APP" >/dev/null 2>&1; then
  echo "-----> Création de l'application $APP"
  heroku POST /apps "{\"name\":\"$APP\",\"region\":\"eu\",\"stack\":\"heroku-24\"}" >/dev/null
fi
heroku PATCH "/apps/$APP/config-vars" '{"FACILE_ENV":"production"}' >/dev/null

# 3. Le slug : ./app/bin/facile et les fichiers de l'application.
mkdir -p "$WORK/app/bin"
cp "$FACILE" "$WORK/app/bin/facile"
(cd "$HERE" && tar -cf - ./*.ry client public scripts) | tar -xf - -C "$WORK/app"
# Le PDF et les images d'aperçu, refaits à partir de donnees.ry (avec Chrome),
# dans la copie envoyée : le dépôt n'est pas modifié.
FACILE="$FACILE" "$WORK/app/scripts/generer.sh"
rm -rf "$WORK/app/scripts"
tar -czf "$WORK/slug.tgz" -C "$WORK" ./app
echo "-----> Slug : $(du -h "$WORK/slug.tgz" | cut -f1)"

commit="$(git -C "$HERE" rev-parse --short HEAD 2>/dev/null || echo local)"
slug="$(heroku POST "/apps/$APP/slugs" "{\"process_types\":{\"web\":\"bin/facile serve .\"},\"commit\":\"$commit\",\"stack\":\"heroku-24\"}")"
slug_id="$(echo "$slug" | field "['id']")"
url="$(echo "$slug" | field "['blob']['url']")"
curl -fsS -X PUT -H "Content-Type:" --data-binary @"$WORK/slug.tgz" "$url"

# 4. La publication.
release="$(heroku POST "/apps/$APP/releases" "{\"slug\":\"$slug_id\",\"description\":\"CV Facile $commit\"}")"
echo "-----> Version v$(echo "$release" | field "['version']") publiée"
echo "       $(heroku GET "/apps/$APP" | field "['web_url']")"
