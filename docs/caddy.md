# Caddy

Tested with **Caddy 2.11.9** (`caddy:2.11.9-alpine`). Official docs: [`handle_errors`](https://caddyserver.com/docs/caddyfile/directives/handle_errors), [intercepting responses](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy#intercepting-responses).

## 1. Back up the old configuration

```sh
sudo cp -a /etc/caddy "/etc/caddy.backup-$(date +%F)"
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
sudo cp configs/caddy/67-error.caddy /etc/caddy/
```

## 3. Import them

Full example: [`configs/caddy/Caddyfile.example`](../configs/caddy/Caddyfile.example).

```caddy
import /etc/caddy/67-error.caddy

example.com {
	import 67-error /api

	# JSON errors of the API stay as they are
	handle /api/* {
		reverse_proxy 127.0.0.1:3000
	}

	handle {
		reverse_proxy 127.0.0.1:3000 {
			import 67-error-intercept
			transport http {
				response_header_timeout 60s
			}
		}
	}
}
```

- `67-error /api` adds the assets and the error pages. The argument is the path of your API, without a slash at the end.
- `67-error-intercept` also replaces the errors the application sends. Leave it out where they should stay.
- Keep your own rules inside `handle` blocks, otherwise they can run before `/_67/`.

## 4. Check, then reload

```sh
caddy validate --config /etc/caddy/Caddyfile && sudo systemctl reload caddy
curl -i https://example.com/this-page-does-not-exist
```

The status must be `404`, never `200`.

## Who made the error?

- **The application is down or slow:** Caddy raises 502 or 504 and `handle_errors` answers. There is no time limit by default, so 504 needs `response_header_timeout`.
- **The application sent the error:** `handle_response` turns it into a Caddy error. `Allow`, `Retry-After` and `WWW-Authenticate` are kept.
- **Under `/api`:** errors of the application are untouched, errors of Caddy become JSON.

## Limits

- **Errors while reading the request:** malformed requests, too large headers or URLs (431), an unknown `Expect` (417), transfer encoding (501) or HTTP version (505) are answered by Go before the Caddyfile runs. They keep the built-in plain text.
- **426:** `Upgrade` is a hop-by-hop header, Caddy never copies it.

## Undo

Delete the `import` lines, then:

```sh
caddy validate --config /etc/caddy/Caddyfile && sudo systemctl reload caddy
sudo rm -rf /etc/caddy/67-error.caddy /usr/share/67-error
```

To go back to the full backup instead:

```sh
sudo mv /etc/caddy /etc/caddy.broken
sudo cp -a /etc/caddy.backup-YYYY-MM-DD /etc/caddy
sudo systemctl reload caddy
```
