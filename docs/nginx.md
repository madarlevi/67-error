# Nginx

Tested with **nginx 1.30.9** (`nginx:1.30.9-alpine`). Official docs: [`error_page`](https://nginx.org/en/docs/http/ngx_http_core_module.html#error_page), [`proxy_intercept_errors`](https://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_intercept_errors).

## 1. Back up the old configuration

```sh
sudo cp -a /etc/nginx "/etc/nginx.backup-$(date +%F)"
```

## 2. Create the pages

```sh
git clone https://github.com/madarlevi/67-error.git
cd 67-error
npm ci --omit=dev
node bin/67-error.js generate --out dist --mode censored
sudo mkdir -p /usr/share/67-error /etc/nginx/67-error
sudo cp -r dist/_67 /usr/share/67-error/
sudo cp configs/nginx/67-error.conf configs/nginx/67-error-api.conf /etc/nginx/67-error/
```

## 3. Include them

Add one line to your `server { }` block, and one to the `location` of your API. Full example: [`configs/nginx/example.conf`](../configs/nginx/example.conf).

```nginx
server {
    # ...
    include /etc/nginx/67-error/67-error.conf;

    location / {
        proxy_pass http://127.0.0.1:3000;
    }

    # JSON errors of the API stay as they are
    location /api/ {
        include /etc/nginx/67-error/67-error-api.conf;
        proxy_pass http://127.0.0.1:3000;
    }
}
```

If a `location` has its own `error_page` line, nginx ignores all inherited ones there. Remove that line or include the file inside the `location` settings too.

## 4. Check, then reload

```sh
sudo nginx -t && sudo systemctl reload nginx
curl -i http://localhost/this-page-does-not-exist
```

The first line must say `404`, never `200`.

## Who made the error?

- **The application is down or slow:** nginx itself answers with 502 or 504, `error_page` replaces it.
- **The application sent the error:** it is replaced because of `proxy_intercept_errors on`. `WWW-Authenticate`, `Allow` and `Retry-After` are kept.
- **Under `/api/`:** errors of the application are untouched, errors of nginx become JSON such as `{"error":{"status":502,"message":"Bad Gateway"}}`.

## Limits

- **408:** the page cannot be replaced. nginx closes the connection when a visitor is too slow, and a 408 from the application goes through unchanged.
- **Errors while reading the request** (400, 414, 431, 505): these work, but they can happen before nginx knows which `server` or `location` applies. The page then comes from the default server of that port, so include the file there as well, and API clients get HTML for them too.
- **TLS and HTTP/2 protocol errors** happen before there is a request, so they have no page.

## Undo

```sh
# 1. delete the two include lines from your config, then:
sudo nginx -t && sudo systemctl reload nginx
# 2. when that worked:
sudo rm -rf /etc/nginx/67-error /usr/share/67-error
```

To go back to the full backup instead:

```sh
sudo mv /etc/nginx /etc/nginx.broken
sudo cp -a /etc/nginx.backup-YYYY-MM-DD /etc/nginx
sudo nginx -t && sudo systemctl reload nginx
```
