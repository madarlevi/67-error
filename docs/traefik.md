# Traefik

Tested with **Traefik 3.8.3** (`traefik:v3.8.3`) and the file provider. Official docs: [errors middleware](https://doc.traefik.io/traefik/reference/routing-configuration/http/middlewares/errorpages/), [servers transport](https://doc.traefik.io/traefik/reference/routing-configuration/http/load-balancing/serverstransport/).

Traefik cannot serve files, so pages and assets come from the small [67-error container](docker.md).

## 1. Back up the old configuration

```sh
cp -a dynamic "dynamic.backup-$(date +%F)"
cp compose.yml "compose.backup-$(date +%F).yml"
```

`dynamic` is the folder of your file provider.

## 2. Start the page container

```sh
docker build -t 67-error https://github.com/madarlevi/67-error.git
```

```yaml
services:
  traefik:
    image: traefik:v3.8.3
    command:
      - --entrypoints.web.address=:80
      - --providers.file.directory=/etc/traefik/dynamic
    ports: ["80:80"]
    volumes:
      - ./dynamic:/etc/traefik/dynamic:ro

  67-error:
    image: 67-error
    restart: unless-stopped
```

Do not publish a port of `67-error`. It must share a network with Traefik.

## 3. Add the middleware

```sh
curl -fsSL -o dynamic/67-error.yml https://raw.githubusercontent.com/madarlevi/67-error/main/configs/traefik/67-error.yml
```

Then add it to the router of your site and leave it off the API. Full example: [`configs/traefik/example.yml`](../configs/traefik/example.yml).

```yaml
http:
  routers:
    app:
      rule: "Host(`example.com`)"
      middlewares: ["67-error"]
      service: app
    # JSON errors of the API stay as they are
    api:
      rule: "Host(`example.com`) && PathPrefix(`/api/`)"
      service: app
```

From a router defined with Docker labels the name is `67-error@file`. This way was not tested.

A 504 needs a time limit, set `forwardingTimeouts.responseHeaderTimeout` as in the example.

## 4. Check, then start

Traefik has no command that checks the dynamic configuration. Start it and look for errors in the log:

```sh
docker compose config --quiet && docker compose up -d
docker compose logs traefik | grep -iE "error|ERR"
curl -i http://localhost/this-page-does-not-exist
```

The first line must say `404`, never `200`.

## Who made the error?

The middleware sees both kinds the same way: 502 and 504 made by Traefik, and errors sent by the application. Without the middleware, for example under `/api/`, the JSON of the application is untouched and errors of Traefik are plain text.

## Limits

- **401** is not replaced. Traefik drops `WWW-Authenticate` together with the body, and logins would stop working.
- **`Allow` and `Retry-After`** of the application are lost for the same reason.
- **Addresses no router matches** get Traefik's own 404. Add a catch-all router with the middleware if you want the page there too.
- **Errors while reading the request** (400, 417, 501, 505) keep the built-in plain text.
- **Assets and pages** need the container. When it is down, visitors get a plain error.

## Undo

```sh
# delete the middleware from your routers first
rm dynamic/67-error.yml
docker compose rm -sf 67-error
cp compose.backup-YYYY-MM-DD.yml compose.yml
docker compose up -d --remove-orphans
```
