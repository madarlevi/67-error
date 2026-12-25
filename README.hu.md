# 67 ERROR 🫲 6️⃣7️⃣ 🫱

[English](README.md) · **[Nézd meg élőben mind a 40 oldalt](https://madarlevi.github.io/67-error/)**

A szervered megfőtt. Adott egy 502-t, negatív az aurája, a látogató pedig egy 1996-os szürke szöveget néz. Ez most nagyon nem volt sigma.

A **67-error** bármelyik weboldal unalmas hibaoldalait lecseréli egy ordító 67-re, egy újra meg újra felrobbanó véletlen elátkozott képre és egy hátborzongató zenére, amit senki sem kért. Az oldal komolytalan, a HTTP-státusz viszont valódi: a 404 továbbra is 404.

![A 404-es oldal: hatalmas 67 ERROR, egy galamb randizik egy üres ruhával, alatta az IT'S IMAGINARY LIKE UR GF szöveg](docs/screenshot.webp)

- 40 hibakód, mindegyikhez 4 kép, 8 effekt, 2 mód: `censored` (alapértelmezett) és `normal` (ez káromkodik)
- Bármilyen nyelven írt oldal elé jó: Nginx, Apache, Caddy, Traefik, HAProxy, Docker vagy Express middleware
- Akkor is működik, ha az alkalmazásod leállt, és békén hagyja az API-d JSON-hibáit
- Semmit sem tölt be más oldalról, JavaScript nélkül is működik, és nem mozog annál, aki a rendszerében kevesebb mozgást kért
- Soha nem mutat stack trace-t, fájlútvonalat vagy belső hibaüzenetet

## Gyors kezdés

Ehhez Docker kell.

1. `git clone https://github.com/madarlevi/67-error.git && cd 67-error`
2. `docker build -t 67-error .`
3. `docker run --rm -p 127.0.0.1:8080:80 67-error`
4. Nyisd meg: <http://localhost:8080/skibidi>. Ez egy valódi 404.
5. Tetszik? Válaszd ki lent a szerveredet.

## Szerverek

Minden szerver konténerben fut egy szándékosan hibázó alkalmazás előtt, és mindegyiknek [ugyanazokon a teszteken](test/servers/suite.js) kell átmennie minden pull requestnél: valódi státuszkódok, mind a 40 kód, leállított és lassú alkalmazás, érintetlen API-hibák, betöltődő képek és stílusok leállt alkalmazásnál is.

| Szerver | Tesztelt verzió | Eredmény | Ismert korlátok | Útmutató |
|---|---|---|---|---|
| Nginx | 1.30.9 | ✅ átment | A 408-nál az alkalmazás oldala marad | [docs/nginx.md](docs/nginx.md) |
| Apache | 2.4.72 | ✅ átment | A 418-nál és a 425-nél az alkalmazás oldala marad, a lassú alkalmazás 502, az alkalmazás `Allow` és `Retry-After` fejléce elvész | [docs/apache.md](docs/apache.md) |
| Nginx Proxy Manager | 2.17.1 | ✅ átment | Mint az Nginxnél, hostonként kell beállítani | [docs/nginx-proxy-manager.md](docs/nginx-proxy-manager.md) |
| Caddy | 2.11.9 | ✅ átment | A hibás formájú kéréseknél a beépített szöveg marad | [docs/caddy.md](docs/caddy.md) |
| Traefik | 3.8.3 | ✅ átment | Kell hozzá a Docker image, a 401-nél az alkalmazás oldala marad, az alkalmazás `Allow` és `Retry-After` fejléce elvész | [docs/traefik.md](docs/traefik.md) |
| HAProxy | 3.4.10 | ✅ átment | Kell hozzá a Docker image, a hibás formájú kéréseknél a beépített oldal marad | [docs/haproxy.md](docs/haproxy.md) |
| Express | 5.3.0, 4.22.3 | ✅ átment, a 4-es csak unit teszttel | Ha a folyamat leállt, nem tud válaszolni | [docs/express.md](docs/express.md) |
| Docker image | nginx 1.30.9 | ✅ átment | Mint az Nginxnél, HTTPS és WebSocket nélkül | [docs/docker.md](docs/docker.md) |
| Statikus tárhely | GitHub Pages | ✅ a 404 kézzel ellenőrizve | Gyakorlatilag csak a 404 működik | [docs/static-hosting.md](docs/static-hosting.md) |

**Nem tesztelt:** más verziók, HTTPS, HTTP/2 és HTTP/3 a szerverek előtt, Linux-csomagból telepített szerverek konténer helyett, Traefik Docker labelekkel vagy Kubernetesszel, más statikus tárhelyek.

Az útmutatók angolul vannak.

## Beállítások

**Mód:** a generátornak `--mode normal` vagy `--mode censored` adható meg. A generátor, az Express middleware és a Docker image a `BRAINROT_MODE` változót is figyeli. Ha a legenerált oldalak módját váltod át, generáld le és másold fel őket újra.

**Képek:** az `images/<kód>/` mappába kerülnek, például `images/404/`. A fájlnév mindegy, minden betöltéskor véletlenül választ egyet. Amelyik kódhoz nincs kép, az az `images/common/` mappából kap, és ha az is üres, egy nagy emoji jelenik meg. Saját mappát az `--images sajat-mappa` kapcsolóval adhatsz meg, ugyanilyen felépítéssel.

**Gomb és zene:** `--home-url https://example.com --home-label "Vissza" --music sajat-zene.mp3`. A beépített zene saját szerzemény, a böngésző állítja elő, és minden hibakódnak külön sejtelmes dallama van. Magától indul, ha a böngésző engedi, különben az első kattintásra. A jobb felső gombbal kapcsolható ki.

Az összes kapcsolót a `node bin/67-error.js --help` írja ki.

## Kipróbálás és eltávolítás

- **Megnézés:** [az összes oldal mindkét módban](https://madarlevi.github.io/67-error/)
- **Kipróbálás:** a fenti gyors kezdés semmit sem állít át a gépeden, a `Ctrl+C` leállítja, a `docker image rm 67-error` törli
- **Eltávolítás:** minden útmutató mentéssel kezdődik és visszaállítással („Undo”) végződik

## Mind a 40 kód

Az ismeretlen 4xx kódok a 400, az ismeretlen 5xx kódok az 500 szövegét kapják. A valódi státusz megmarad.

<!-- codes -->
| Kód | Név | Normál | Cenzúrázott |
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

## Közreműködés

Jöhet hibajelentés, más szerver konfigurációja és jobb 67-es tartalom is.

```sh
npm ci
npm test                       # unit tesztek
npx playwright install && npm run test:browser
npm run test:servers           # minden szerver, Docker kell hozzá
npm run test:servers -- caddy  # csak egy
```

- A szövegek a `67-errors.md` és a `67-errors-censored.md` fájlban vannak. Módosítás után futtasd: `npm run build:data && npm run build:readme`.
- A „Generated by” sorral kezdődő szerverkonfigurációk a `scripts/build-configs.js` fájlból készülnek, futtasd: `npm run build:configs`.
- Új szerverhez kell egy mappa a `configs/` és a `test/servers/` alá, egy sor a `test/servers/servers.js` fájlba és a CI-mátrixba, valamint egy útmutató. Át kell mennie a közös teszteken, a valódi korlátokat az útmutatóba írd.
- Csak olyan képet adj hozzá, amit te készítettél vagy megoszthatsz, létező brainrot karakter, logó és valódi ember nélkül.
- Kicsi [Conventional Commitok](https://www.conventionalcommits.org/), pull requestenként egy téma.

## Licenc

[MIT](LICENSE). A képek helyben készültek a Z-Image-Turbo modellel, a [promptok](docs/67-image-prompts.md) is itt vannak.
