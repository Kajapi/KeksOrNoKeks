#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
id=${1:?ID des OpenRouter-Zugangs in n8n fehlt}
case "$id" in *[!A-Za-z0-9_-]*) exit 1 ;; esac
run() { sh stack n8n exec -T n8n "$@"; }
sed "s/OPENROUTER_ID/$id/" n8n/review.json | run sh -c 'umask 077; cat > /tmp/keks-review.json'
run n8n import:workflow --input=/tmp/keks-review.json
run n8n publish:workflow --id=KeksReviewV01001
sh stack n8n restart n8n
