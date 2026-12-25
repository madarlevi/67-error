# Apache HTTP Server

Tested with **httpd 2.4.72** (`httpd:2.4.72-alpine`), older versions need at least 2.4.47. Official docs: [`ErrorDocument`](https://httpd.apache.org/docs/2.4/mod/core.html#errordocument), [`ProxyErrorOverride`](https://httpd.apache.org/docs/2.4/mod/mod_proxy.html#proxyerroroverride).

The commands use the Debian and Ubuntu layout (`/etc/apache2`). On other systems the folder is often `/etc/httpd`. Only the official container was tested.

## 1. Back up the old configuration

```sh
sudo cp -a /etc/apache2 "/etc/apache2.backup-$(date +%F)"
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
sudo mkdir -p /etc/apache2/67-error
sudo cp configs/apache/67-error.conf configs/apache/67-error-api.conf /etc/apache2/67-error/
sudo a2enmod proxy proxy_http headers
```

## 3. Include them

Put the first `Include` **before** your `ProxyPass` lines. Full example: [`configs/apache/example.conf`](../configs/apache/example.conf).

```apache
<VirtualHost *:80>
    Include /etc/apache2/67-error/67-error.conf

    # JSON errors of the API stay as they are
    <Location "/api/">
        Include /etc/apache2/67-error/67-error-api.conf
    </Location>

    ProxyPass "/" "http://127.0.0.1:3000/"
    ProxyPassReverse "/" "http://127.0.0.1:3000/"
</VirtualHost>
```

## 4. Check, then reload

```sh
sudo apachectl configtest && sudo systemctl reload apache2
curl -i http://localhost/this-page-does-not-exist
```

The first line must say `404`, never `200`.

## Who made the error?

- **The application is down:** Apache answers with 503 and `ErrorDocument` replaces it.
- **The application sent the error:** it is replaced because of `ProxyErrorOverride On`.
- **Under `/api/`:** errors of the application are untouched, errors of Apache become JSON.

## Limits

- **418 and 425:** Apache does not know these codes and refuses an `ErrorDocument` for them. The answer of the application goes through unchanged.
- **Slow application:** the status is 502, not 504. That is how `mod_proxy_http` reports a read timeout.
- **`Allow` and `Retry-After`** of the application are lost when its page is replaced, `WWW-Authenticate` is kept. If you need them, remove 405, 429 and 503 from the `ProxyErrorOverride` line.
- **Too large headers:** Apache reports 400 instead of 431. The page works.
- **Errors while reading the request** (400, 414, 417): the page works, but it comes from the first virtual host when the host is not known yet.

## Undo

Delete the two `Include` lines, then:

```sh
sudo apachectl configtest && sudo systemctl reload apache2
sudo rm -rf /etc/apache2/67-error /usr/share/67-error
```

To go back to the full backup instead:

```sh
sudo mv /etc/apache2 /etc/apache2.broken
sudo cp -a /etc/apache2.backup-YYYY-MM-DD /etc/apache2
sudo apachectl configtest && sudo systemctl reload apache2
```
