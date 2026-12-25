#!/bin/sh
# Runs before nginx starts and writes its config from the environment.
set -eu

fail() { echo "67-error: $1" >&2; exit 1; }
# Every line of the value has to match, so a line break cannot smuggle anything in.
matches() { [ "$(printf '%s\n' "$1" | grep -Evc "$2")" = 0 ]; }

case "$BRAINROT_MODE" in
  normal|censored) ;;
  *) fail "BRAINROT_MODE must be normal or censored" ;;
esac
# These values end up in the nginx config, so only harmless characters are allowed.
matches "$UPSTREAM" '^(https?://[A-Za-z0-9._-]+(:[0-9]+)?)?$' || fail "UPSTREAM must look like http://app:3000"
matches "$API_PREFIX" '^(/[A-Za-z0-9._/-]*/)?$' || fail "API_PREFIX must look like /api/"
matches "$UPSTREAM_TIMEOUT" '^[0-9]+(ms|s|m)$' || fail "UPSTREAM_TIMEOUT must look like 60s"

ln -sfn "../pages-$BRAINROT_MODE" /usr/share/67-error/_67/pages

location() {
  echo "    location $1 {"
  [ -z "${2:-}" ] || echo "        include $2;"
  if [ -n "$UPSTREAM" ]; then
    echo "        proxy_pass $UPSTREAM;"
    echo '        proxy_set_header Host $http_host;'
    echo '        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;'
    echo '        proxy_set_header X-Forwarded-Proto $scheme;'
    echo "        proxy_connect_timeout 5s;"
    echo "        proxy_read_timeout $UPSTREAM_TIMEOUT;"
  else
    echo "        return 404;"
  fi
  echo "    }"
}

{
  echo "server {"
  echo "    listen 80 default_server;"
  echo "    server_tokens off;"
  echo "    absolute_redirect off;"
  echo "    include /etc/nginx/67-error/67-error.conf;"
  location /
  [ -z "$API_PREFIX" ] || location "$API_PREFIX" /etc/nginx/67-error/67-error-api.conf
  echo "}"
  # Bare pages for proxies that fetch the body and set the status themselves (Traefik).
  # Answers with 200, so never publish this port.
  echo "server {"
  echo "    listen 8067;"
  echo "    server_tokens off;"
  echo "    root /usr/share/67-error/_67/pages;"
  echo "    charset utf-8;"
  echo '    add_header Cache-Control "no-store" always;'
  echo "}"
} > /etc/nginx/conf.d/default.conf
