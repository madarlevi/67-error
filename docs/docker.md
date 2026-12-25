# Docker

Tested with **Docker 29.10.1**, the image is based on `nginx:1.30.9-alpine`. The image is not published anywhere, you build it yourself. It can do two jobs:

1. **Proxy in front of one application**, with the error pages built in.
2. **Page server** for [Traefik](traefik.md) and [HAProxy](haproxy.md).

## 1. Back up the old configuration

```sh
cp compose.yml "compose.backup-$(date +%F).yml"
```

## 2. Build the image

```sh
docker build -t 67-error https://github.com/madarlevi/67-error.git
```

The button is set at build time: `--build-arg HOME_URL=/ --build-arg HOME_LABEL="Back home"`. For your own pictures clone the repository, change `images/` and run `docker build -t 67-error .` there.

## 3. Use it

```yaml
services:
  app:
    image: your-application

  67-error:
    image: 67-error
    ports: ["80:80"]
    environment:
      UPSTREAM: http://app:3000
      BRAINROT_MODE: censored
```

| Variable | Default | Meaning |
|---|---|---|
| `UPSTREAM` | empty | Address of the application. When empty, every page is a real 404. |
| `BRAINROT_MODE` | `censored` | `censored` or `normal` |
| `API_PREFIX` | `/api/` | JSON errors below this path are not replaced. Empty turns this off. |
| `UPSTREAM_TIMEOUT` | `60s` | After this the visitor gets a 504 |

Port **8067** serves the bare pages with status 200 for proxies that set the status themselves. **Never publish it.**

## 4. Check, then start

```sh
docker compose config --quiet && docker compose up -d
docker compose exec 67-error nginx -t
curl -i http://localhost/this-page-does-not-exist
```

The first line must say `404`, never `200`. A typo in a variable stops the container, the reason is in `docker compose logs 67-error`.

## Limits

The same as for [Nginx](nginx.md#limits). There is no HTTPS in the image, put it behind something that handles it. WebSocket connections are not forwarded.

## Undo

```sh
cp compose.backup-YYYY-MM-DD.yml compose.yml
docker compose up -d --remove-orphans
docker image rm 67-error
```
