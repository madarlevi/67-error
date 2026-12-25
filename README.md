# 67 ERROR 🫲 6️⃣7️⃣ 🫱

[Magyar](README.hu.md) · **[See all 40 pages live](https://madarlevi.github.io/67-error/)**

Your server is cooked. It gave a 502, it has negative aura, and the visitor is looking at grey text from 1996. Bro was not him.

**67-error** replaces the boring error pages of any website with a screaming 67, a random cursed picture that bursts out of a wall of fire, and creepy music nobody asked for. The page is unserious, the HTTP status stays real: a 404 is still a 404.

![The 404 page: a huge 67 ERROR, a pigeon on a date with an empty dress, and the text IT'S IMAGINARY LIKE UR GF](docs/screenshot.webp)

- 40 error codes, 4 pictures each, 8 effects, 2 modes: `censored` (default) and `normal` (it swears)
- Works in front of any language: Nginx, Apache, Caddy, Traefik, HAProxy, Docker or as Express middleware
- Works while your application is down, and leaves the JSON errors of your API alone
- Loads nothing from other sites, works without JavaScript, stops moving for people who asked their system for less motion
- Never shows a stack trace, a file path or an internal message

## Quick start

You need Docker for this one.

1. `git clone https://github.com/madarlevi/67-error.git && cd 67-error`
2. `docker build -t 67-error .`
3. `docker run --rm -p 127.0.0.1:8080:80 67-error`
4. Open <http://localhost:8080/skibidi>. That is a real 404.
5. Like it? Pick your server below.

## Servers

Every server runs in a container in front of an application that fails on purpose, and all of them must pass [the same tests](test/servers/suite.js) on every pull request: real status codes, all 40 codes, stopped and slow application, untouched API errors, assets while the application is down.

| Server | Tested version | Result | Known limits | Guide |
|---|---|---|---|---|
| Nginx | 1.30.9 | ✅ passed | 408 keeps the page of the app | [docs/nginx.md](docs/nginx.md) |
| Apache | 2.4.72 | ✅ passed | 418 and 425 keep the page of the app, slow app is a 502, `Allow` and `Retry-After` of the app are lost | [docs/apache.md](docs/apache.md) |
| Nginx Proxy Manager | 2.17.1 | ✅ passed | Same as Nginx, set per host | [docs/nginx-proxy-manager.md](docs/nginx-proxy-manager.md) |
| Caddy | 2.11.9 | ✅ passed | Malformed requests keep the built-in text | [docs/caddy.md](docs/caddy.md) |
| Traefik | 3.8.3 | ✅ passed | Needs the Docker image, 401 keeps the page of the app, `Allow` and `Retry-After` of the app are lost | [docs/traefik.md](docs/traefik.md) |
| HAProxy | 3.4.10 | ✅ passed | Needs the Docker image, malformed requests keep the built-in page | [docs/haproxy.md](docs/haproxy.md) |
| Express | 5.3.0, 4.22.3 | ✅ passed, version 4 with unit tests only | Cannot answer when the process is dead | [docs/express.md](docs/express.md) |
| Docker image | nginx 1.30.9 | ✅ passed | Same as Nginx, no HTTPS or WebSocket | [docs/docker.md](docs/docker.md) |
| Static hosting | GitHub Pages | ✅ 404 checked by hand | Practically only the 404 works | [docs/static-hosting.md](docs/static-hosting.md) |

**Not tested:** other versions, HTTPS, HTTP/2 and HTTP/3 in front of the servers, installs from Linux packages instead of containers, Traefik with Docker labels or Kubernetes, other static hosts.

## Settings

**Mode:** the generator takes `--mode normal` or `--mode censored`. The generator, the Express middleware and the Docker image also read the `BRAINROT_MODE` variable. After changing the mode of generated pages, generate and copy them again.

**Pictures:** put them into `images/<code>/`, for example `images/404/`. File names do not matter, one is picked at random on every load. Codes without pictures use `images/common/`, and when that is empty too, a big emoji. For your own folder use `--images my-folder` with the same layout.

**Button and music:** `--home-url https://example.com --home-label "Back home" --music my-song.mp3`. The built-in music is original and made by the browser, every error code has its own eerie tune. It starts after the first click, because browsers block it before that. The button in the top right corner turns it off.

`node bin/67-error.js --help` lists everything.

## Try it and remove it

- **Look:** [all pages in both modes](https://madarlevi.github.io/67-error/)
- **Try:** the quick start above changes nothing on your computer, `Ctrl+C` stops it and `docker image rm 67-error` removes it
- **Remove:** every guide starts with a backup and ends with an "Undo" section

## All 40 codes

Unknown 4xx codes use the text of 400, unknown 5xx codes the text of 500. The real status is kept.

<!-- codes -->
| Code | Name | Normal | Censored |
|---|---|---|---|
| 400 | Bad Request | WHAT ARE U YAPPING ABOUT 🗣️💀 | WHAT ARE U YAPPING ABOUT 🗣️💀 |
| 401 | Unauthorized | WHO TF ARE U 🤨📸 | WHO EVEN ARE U 🤨📸 |
| 402 | Payment Required | ASK UR MOM FOR THE CARD 👩💳 | ASK UR MOM FOR THE CARD 👩💳 |
| 403 | Forbidden | U R CHOPPED AF 🚫🪓 | U R CHOPPED FR 🚫🪓 |
| 404 | Not Found | IT'S IMAGINARY LIKE UR GF 💔 | IT'S IMAGINARY LIKE UR GF 💔 |
| 405 | Method Not Allowed | PUSHING A PULL DOOR RN 🚪🤡 | PUSHING A PULL DOOR RN 🚪🤡 |
| 406 | Not Acceptable | TAKE IT OR LEAVE IT 🗿 | TAKE IT OR LEAVE IT 🗿 |
| 407 | Proxy Authentication Required | ASK THE MIDDLEMAN FIRST 🕴️ | ASK THE MIDDLEMAN FIRST 🕴️ |
| 408 | Request Timeout | BRO FELL ASLEEP MID SENTENCE 😴 | BRO FELL ASLEEP MID SENTENCE 😴 |
| 409 | Conflict | 1V1 FOR IT 🥊 | 1V1 FOR IT 🥊 |
| 410 | Gone | DELETED LIKE UR EX'S PICS 📸💔 | DELETED LIKE UR EX'S PICS 📸💔 |
| 411 | Length Required | SIZE MATTERS HERE BRO 📐💀 | U FORGOT TO MEASURE BRO 📐💀 |
| 412 | Precondition Failed | PLOT CHANGED WHILE U SLEPT 🎬 | PLOT CHANGED WHILE U SLEPT 🎬 |
| 413 | Content Too Large | AIN'T NO WAY THAT FITS 😳 | AIN'T NO WAY THAT FITS 😳 |
| 414 | URI Too Long | AIN'T READING ALL THAT 📖💀 | AIN'T READING ALL THAT 📖💀 |
| 415 | Unsupported Media Type | BRO SENT A FAX 📠😭 | BRO SENT A FAX 📠😭 |
| 416 | Range Not Satisfiable | THE MOVIE ENDED BRO GO HOME 🎬 | THE MOVIE ENDED BRO GO HOME 🎬 |
| 417 | Expectation Failed | EXPECTATION VS REALITY 💀 | EXPECTATION VS REALITY 💀 |
| 418 | I'm a Teapot | BRO ASKED A TEAPOT FOR COFFEE 🫖😭 | BRO ASKED A TEAPOT FOR COFFEE 🫖😭 |
| 421 | Misdirected Request | NO WOPPER IN MCDONALDS 🍔 | NO WOPPER IN MCDONALDS 🍔 |
| 422 | Unprocessable Content | PERFECT SPELLING ZERO SENSE 🧠🚫 | PERFECT SPELLING ZERO SENSE 🧠🚫 |
| 423 | Locked | OCCUPIED. KNOCK FIRST 🚽💀 | OCCUPIED. KNOCK FIRST 🚽💀 |
| 424 | Failed Dependency | GROUP PROJECT MOMENT 📚😭 | GROUP PROJECT MOMENT 📚😭 |
| 425 | Too Early | THE SUN AIN'T EVEN UP 🌅😭 | THE SUN AIN'T EVEN UP 🌅😭 |
| 426 | Upgrade Required | BRO STILL ON WINDOWS XP 🪟😭 | BRO STILL ON WINDOWS XP 🪟😭 |
| 428 | Precondition Required | U SKIPPED THE TUTORIAL 🎮💀 | U SKIPPED THE TUTORIAL 🎮💀 |
| 429 | Too Many Requests | SAY LESS BRO 🤫 | SAY LESS BRO 🤫 |
| 431 | Request Header Fields Too Large | TOO MANY COOKIES FATTY 🍪💀 | TOO MANY COOKIES BRO 🍪💀 |
| 451 | Unavailable For Legal Reasons | THAT'S ILLEGAL LIL BRO 🚨 | THAT'S ILLEGAL LIL BRO 🚨 |
| 500 | Internal Server Error | SERVER HAD A STROKE 🧠💥 | SERVER FORGOT HOW TO SERVER 🧠💥 |
| 501 | Not Implemented | BUY THE DLC FOR THAT 🎮💸 | BUY THE DLC FOR THAT 🎮💸 |
| 502 | Bad Gateway | WHERE THE FUCK R U GOING? 💀 | WHERE THE FRICK R U GOING? 💀 |
| 503 | Service Unavailable | NOT TODAY LIL BRO ✋😭 | NOT TODAY LIL BRO ✋😭 |
| 504 | Gateway Timeout | LEFT ON READ FR 📱🥀 | LEFT ON READ FR 📱🥀 |
| 505 | HTTP Version Not Supported | WHAT YEAR IS IT BRO 📅💀 | WHAT YEAR IS IT BRO 📅💀 |
| 506 | Variant Also Negotiates | ARGUING WITH MYSELF RN 🪞💀 | ARGUING WITH MYSELF RN 🪞💀 |
| 507 | Insufficient Storage | I'M STUFFED BRO 🍔🤢 | I'M STUFFED BRO 🍔🤢 |
| 508 | Loop Detected | HAMSTER WHEEL SIMULATOR 🐹😭 | HAMSTER WHEEL SIMULATOR 🐹😭 |
| 510 | Not Extended | U NEED A LONGER ONE 📏💀 | MISSING THE EXPANSION PACK 📦💀 |
| 511 | Network Authentication Required | ACCEPT THE 90 PAGE TERMS 📜💀 | ACCEPT THE 90 PAGE TERMS 📜💀 |
<!-- /codes -->

## Contributing

Bug reports, configs for other servers and better 67 content are welcome.

```sh
npm ci
npm test                       # unit tests
npx playwright install && npm run test:browser
npm run test:servers           # all servers, needs Docker
npm run test:servers -- caddy  # only one
```

- The texts live in `67-errors.md` and `67-errors-censored.md`. After editing them run `npm run build:data && npm run build:readme`.
- The server configs with a "Generated by" line come from `scripts/build-configs.js`, run `npm run build:configs`.
- A new server needs a folder in `configs/` and `test/servers/`, a line in `test/servers/servers.js` and in the CI matrix, and a guide. It must pass the shared tests, real limits go into the guide.
- Only add pictures you made or may share, without existing brainrot characters, logos or real people.
- Small [Conventional Commits](https://www.conventionalcommits.org/), one topic per pull request.

## License

[MIT](LICENSE). The pictures were generated locally with Z-Image-Turbo, the [prompts](docs/67-image-prompts.md) are included.
