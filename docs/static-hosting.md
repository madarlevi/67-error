# Static hosting

On hosts such as GitHub Pages **practically only the 404 works**. The host sends every other error itself, and you cannot change the server.

Tested with GitHub Pages: [this address does not exist](https://madarlevi.github.io/67-error/this-page-does-not-exist). Official docs: [custom 404 page](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-custom-404-page-for-your-github-pages-site).

## 1. Back up

```sh
cp 404.html 404.backup.html # only when you already have one
```

## 2. Create the page

Run it in a clone of this repository. `--out` is the folder you publish:

```sh
# site at the root of a domain
node bin/67-error.js generate --root-404 --out ../my-site

# project page, for example https://name.github.io/my-site/
node bin/67-error.js generate --root-404 --out ../my-site --base /my-site/_67/ --home-url /my-site/
```

This writes `404.html` and the folder `_67/`. You can delete `_67/pages/`, a static host has no use for it.

On GitHub Pages also create an empty `.nojekyll` file next to `404.html` when you publish from a branch. Jekyll skips folders that start with an underscore.

## 3. Check

Publish it, then:

```sh
curl -i https://name.github.io/my-site/this-page-does-not-exist
```

The first line must say `404`. Opening `404.html` directly gives a 200, a static host cannot prevent that.

## Undo

Delete `404.html` and `_67/`, and rename `404.backup.html` back.
