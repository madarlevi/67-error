# Installs the real npm package, so a file missing from it is noticed.
FROM node:24.24.0-alpine AS pack
WORKDIR /src
COPY . .
RUN npm pack --pack-destination /tmp

FROM node:24.24.0-alpine
WORKDIR /srv
COPY --from=pack /tmp/67-error-*.tgz /tmp/67-error.tgz
RUN npm init -y >/dev/null && npm pkg set type=module && npm install --no-fund --no-audit /tmp/67-error.tgz express@5.3.0
COPY configs/express/example.js .
USER node
CMD ["node", "example.js"]
