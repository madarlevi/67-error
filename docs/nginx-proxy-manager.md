# Nginx Proxy Manager

Tested with **Nginx Proxy Manager 2.17.1** (`jc21/nginx-proxy-manager:2.17.1`). The test creates the proxy host through the API with exactly the values below. Official docs: [advanced configuration](https://nginxproxymanager.com/advanced-config/).

## 1. Back up the old configuration

Run it in the folder of your `compose.yml`. Adjust the names if your volumes are elsewhere.

```sh
docker compose stop
sudo tar czf "npm-backup-$(date +%F).tar.gz" data letsencrypt compose.yml
docker compose start
```

## 2. Create the pages

```sh
git clone https://github.com/madarlevi/67-error.git
cd 67-error
node bin/67-error.js generate --out dist --mode censored
cd ..
```

The generator needs Node.js 22 or newer and no packages.

## 3. Mount them

Add two lines to the volumes of Nginx Proxy Manager, then run `docker compose up -d`:

```yaml
    volumes:
      - ./data:/data
      - ./letsencrypt:/etc/letsencrypt
      - ./67-error/configs/nginx:/etc/nginx/67-error:ro
      - ./67-error/dist/_67:/usr/share/67-error/_67:ro
```

Do not mount them below `/data`. The container changes the owner of everything there at start and stops when it cannot.

## 4. Turn them on for a proxy host

Edit the proxy host in the admin page.

**"Custom Nginx Configuration" of the host:**

```nginx
include /etc/nginx/67-error/67-error.conf;
```

**A location for the API** under "Custom Locations", so that its JSON errors stay as they are. Location `/api/`, the same scheme, host and port as the host itself, and this as the custom configuration of the location:

```nginx
include /etc/nginx/67-error/67-error-api.conf;
```

## 5. Check

```sh
docker compose exec app nginx -t
curl -i https://example.com/this-page-does-not-exist
```

`app` is the service name of Nginx Proxy Manager in its official compose file. The status must be `404`, never `200`. Nginx Proxy Manager checks the configuration when you save, and shows the host as offline when it is wrong.

## Limits

- The same as for [Nginx](nginx.md#limits).
- **Every proxy host** needs the line, there is no setting for all of them here.
- **Unknown domains** get the default site of Nginx Proxy Manager.
- **Time limit:** a slow application gives a 504 after 90 seconds. Add `proxy_read_timeout 30s;` below the include to change it.

## Undo

Delete the two `include` lines in the admin page and save. Then remove the two volume lines and run `docker compose up -d`.

To go back to the full backup instead:

```sh
docker compose down
mkdir broken && sudo mv data letsencrypt compose.yml broken/
sudo tar xzf npm-backup-YYYY-MM-DD.tar.gz
docker compose up -d
```
