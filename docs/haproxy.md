# HAProxy

Tested with **HAProxy 3.4.10** (`haproxy:3.4.10-alpine`). Official docs: [`http-error`](https://docs.haproxy.org/3.4/configuration.html#http-error), [`http-response return`](https://docs.haproxy.org/3.4/configuration.html#4.4-return).

HAProxy keeps the 40 pages in memory, but it cannot serve files. The css, js and pictures come from the small [67-error container](docker.md).

## 1. Back up the old configuration

```sh
sudo cp -a /etc/haproxy "/etc/haproxy.backup-$(date +%F)"
```

## 2. Create the pages

```sh
git clone https://github.com/madarlevi/67-error.git
cd 67-error
node bin/67-error.js generate --out dist --mode censored
sudo mkdir -p /usr/share/67-error
sudo cp -r dist/_67 /usr/share/67-error/
```

The generator needs Node.js 22 or newer and no packages.

```sh
sudo cp configs/haproxy/67-error.cfg /etc/haproxy/
docker build -t 67-error .
docker run -d --name 67-error --restart unless-stopped -p 127.0.0.1:8167:80 67-error
```

## 3. Use the new defaults

`67-error.cfg` holds three named `defaults` sections, pick them with `from`. Full example: [`configs/haproxy/haproxy.example.cfg`](../configs/haproxy/haproxy.example.cfg).

```haproxy
frontend web from 67-error-frontend
    bind :80
    use_backend 67-error if { path_beg /_67/ }
    use_backend api if { path /api } || { path_beg /api/ }
    default_backend app

backend app from 67-error-backend
    server app1 127.0.0.1:3000

# JSON errors of the API stay as they are
backend api from 67-error-api
    server app1 127.0.0.1:3000

backend 67-error from 67-error-frontend
    server pages 127.0.0.1:8167
```

The file must be loaded **before** yours: `haproxy -f 67-error.cfg -f haproxy.cfg`. If your service only loads one file, copy the content of `67-error.cfg` into `haproxy.cfg`, above the first section that uses it. The timeouts in it are examples, your own values in a section win.

## 4. Check, then reload

```sh
sudo haproxy -c -f /etc/haproxy/67-error.cfg -f /etc/haproxy/haproxy.cfg && sudo systemctl reload haproxy
curl -i http://localhost/this-page-does-not-exist
```

The first line must say `404`, never `200`. The pages are read at start, so reload after every change.

## Who made the error?

- **The application is down or slow:** HAProxy makes a 503 or 504, `http-error` holds the page.
- **The application sent the error:** `http-response return` replaces it. `Allow`, `Retry-After` and `WWW-Authenticate` are kept.
- **Under `/api/`:** errors of the application are untouched, errors of HAProxy become JSON.

## Limits

- **Errors while reading the request** (400, 414, 431 in our test) keep the built-in page, they are answered before the configuration applies.
- **Page size:** a page must fit into one buffer, 16 kB by default. Ours are about 1 kB.
- **Assets** need the container. When it is down, the page still has the right status and text, but no design.

## Undo

```sh
sudo mv /etc/haproxy /etc/haproxy.with-67
sudo cp -a /etc/haproxy.backup-YYYY-MM-DD /etc/haproxy
sudo haproxy -c -f /etc/haproxy/haproxy.cfg && sudo systemctl reload haproxy
docker rm -f 67-error
sudo rm -rf /usr/share/67-error
```
