# Serves the 67 error pages, optionally in front of an application. See docs/docker.md
FROM node:24.24.0-alpine AS build
WORKDIR /src
COPY . .
ARG HOME_URL="/"
ARG HOME_LABEL="Vissza a főoldalra"
# The generator has no dependencies, so there is nothing to install.
RUN node bin/67-error.js generate --out /out --mode censored --home-url "$HOME_URL" --home-label "$HOME_LABEL" \
 && mv /out/_67/pages /out/pages-censored \
 && node bin/67-error.js generate --out /tmp/normal --mode normal --home-url "$HOME_URL" --home-label "$HOME_LABEL" \
 && mv /tmp/normal/_67/pages /out/pages-normal

FROM nginx:1.30.9-alpine
COPY --from=build /out /usr/share/67-error
COPY configs/nginx/67-error.conf configs/nginx/67-error-api.conf /etc/nginx/67-error/
COPY --chmod=755 configs/docker/start.sh /docker-entrypoint.d/67-error.sh
ENV BRAINROT_MODE=censored UPSTREAM="" API_PREFIX="/api/" UPSTREAM_TIMEOUT=60s
EXPOSE 80 8067
HEALTHCHECK --interval=10s --timeout=3s CMD wget -qO /dev/null http://127.0.0.1/_67/67.css || exit 1
