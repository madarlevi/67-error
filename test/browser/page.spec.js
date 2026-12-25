import { expect, test } from '@playwright/test';
import { errors } from '../../src/errors.js';

const notFound = errors.find(({ code }) => code === 404);
const layoutUrl = (code) => (code === 407 ? '/layout/407' : `/real/${code}`);
const hasSound = (page) => page.evaluate(() => Boolean(window.AudioContext)); // missing in WebKit on Windows
const imageUrl = (page) => page.locator('.img').evaluate((node) => getComputedStyle(node).backgroundImage);

test.describe('without motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  for (const part of [0, 1, 2, 3]) {
    test(`layout of all codes, part ${part + 1}`, async ({ page }) => {
      for (const { code, normal } of errors.filter((_, index) => index % 4 === part)) {
        const response = await page.goto(layoutUrl(code));
        if (code !== 407) expect(response.status()).toBe(code);
        await expect(page).toHaveTitle(`67 ERROR | ${code}`);
        await expect(page.locator('.msg')).toHaveText(normal);
        const problems = await page.evaluate(() => {
          const boxes = ['.big', '.err', '.pic', '.msg', '.home', '.code', ...(window.AudioContext ? ['.sound'] : [])].map((name) => {
            const { left, right, top, bottom, width, height } = document.querySelector(name).getBoundingClientRect();
            return { name, left, right, top, bottom, width, height };
          });
          const found = boxes
            .filter((b) => !b.width || !b.height || b.left < 0 || b.right > innerWidth || b.top < 0 || b.bottom > innerHeight)
            .map((b) => `${b.name} is outside`);
          boxes.slice(0, 5).reduce((above, below) => {
            if (above.bottom > below.top + 1) found.push(`${above.name} covers ${below.name}`);
            return below;
          });
          if (document.documentElement.scrollWidth > innerWidth) found.push('sideways scroll');
          const corner = boxes[5];
          if (innerWidth - corner.right > 20 || innerHeight - corner.bottom > 20 || corner.height > 14) found.push('code is not small in the corner');
          return found;
        });
        expect(problems, String(code)).toEqual([]);
      }
    });
  }

  test('nothing moves, not even after a click', async ({ page }) => {
    for (const { code } of errors.slice(0, 8)) {
      await page.goto(layoutUrl(code));
      await page.locator('.pic').click();
      expect(await page.evaluate(() => document.getAnimations().length), String(code)).toBe(0);
      await expect(page.locator('.fire')).toHaveCount(0);
    }
  });
});

test('animations run by default and the picture explodes by itself, again and again', async ({ page }) => {
  await page.goto('/real/404');
  expect(await page.evaluate(() => document.getAnimations().length)).toBeGreaterThan(5);
  // Headless browsers without a graphics card may have no WebGL, then the CSS explosion plays.
  const webgl = await page.evaluate(() => Boolean(document.createElement('canvas').getContext('webgl')));
  if (webgl) {
    const fire = page.locator('.pic .fire');
    await expect(fire).toHaveCount(1);
    await expect(page.locator('.blast')).toBeHidden();
    expect(await fire.evaluate((node) => [node.offsetLeft, node.offsetTop, node.offsetWidth - node.parentNode.clientWidth, node.offsetHeight - node.parentNode.clientHeight])).toEqual([0, 0, 0, 0]);
    await expect(fire).toHaveCount(0); // burnt out
    await expect(fire).toHaveCount(1, { timeout: 7000 });
  } else {
    expect(await page.locator('.blast').evaluate((node) => node.getAnimations().length)).toBe(1);
  }
});

test('at most one explosion per second', async ({ page }) => {
  await page.goto('/real/404');
  await page.waitForTimeout(2500); // the first explosion is over a second ago by then
  const flashes = await page.evaluate(() => {
    let count = 0;
    document.querySelector('.img').getAnimations = () => { count += 1; return []; };
    for (let index = 0; index < 10; index += 1) document.querySelector('.pic').click();
    return count;
  });
  expect(flashes).toBe(1);
});

test('the fire leaves the button clickable', async ({ page }) => {
  await page.goto('/real/404');
  await page.locator('.home').click({ force: true });
  await expect(page).toHaveURL('/');
});

test('image: random one of the folder, a click shows the next', async ({ page }) => {
  const seen = new Set();
  for (let index = 0; index < 25 && seen.size < 2; index += 1) {
    await page.goto('/real/404');
    await expect(page.locator('html')).toHaveClass(/has-image/);
    seen.add(await imageUrl(page));
  }
  expect(seen.size).toBe(2);
  const before = await imageUrl(page);
  await page.locator('.pic').click({ force: true });
  expect(await imageUrl(page)).not.toBe(before);
});

for (const kind of ['none', 'corrupt']) {
  test(`image ${kind}: the emoji is shown instead`, async ({ page }) => {
    await page.goto(`/${kind}/404`);
    await page.waitForLoadState('networkidle');
    await expect(page.locator('.emoji')).toBeVisible();
    await expect(page.locator('.emoji')).toHaveText('💔');
    await expect(page.locator('html')).not.toHaveClass(/has-image/);
    await expect(page.locator('img, object, picture')).toHaveCount(0);
  });
}

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  for (const kind of ['real', 'none', 'corrupt']) {
    test(`images ${kind}: readable, button works, no broken image`, async ({ page }) => {
      const images = [];
      page.on('response', (response) => { if (/\/img\//.test(response.url())) images.push(response.status()); });
      await page.goto(`/${kind}/404`, { waitUntil: 'networkidle' });
      await expect(page.locator('h1')).toBeVisible();
      await expect(page.locator('.msg')).toHaveText(notFound.normal);
      await expect(page.locator('.emoji')).toBeVisible();
      await expect(page.locator('.code')).toHaveText('404');
      await expect(page.locator('img, object, picture')).toHaveCount(0);
      expect(images).toEqual(kind === 'none' ? [] : [200]);
      await page.locator('.home').click();
      await expect(page).toHaveURL('/');
    });
  }
});

test('strict CSP: no console error, no external request', async ({ page, baseURL }) => {
  const problems = [];
  const url = `${baseURL}/real/404`;
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => {
    // Chromium reports the intended 404 of the page itself.
    if (message.type() === 'error' && message.location().url !== url) problems.push(message.text());
  });
  page.on('request', (request) => { if (!request.url().startsWith(`${baseURL}/`)) problems.push(request.url()); });
  const response = await page.goto(url);
  expect(response.headers()['content-security-policy']).toContain("default-src 'none'");
  if (await hasSound(page)) await page.locator('.sound').click();
  await page.locator('.pic').click({ force: true });
  await page.waitForLoadState('networkidle');
  expect(problems).toEqual([]);
});

test('music button turns the tune on and off and remembers it', async ({ page }) => {
  await page.goto('/real/404');
  const button = page.getByRole('button', { name: 'Music' });
  if (!await hasSound(page)) {
    await expect(button).toHaveCount(0);
    return;
  }
  await expect(button).toHaveAttribute('aria-pressed', 'false');
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'false');
  await page.reload();
  await page.keyboard.press('a');
  await expect(button).toHaveAttribute('aria-pressed', 'false');
});

test('music starts by itself when the browser allows it', async ({ page }) => {
  await page.addInitScript(() => {
    // Stands in for a browser that allows sound without a click.
    if (window.AudioContext) Object.defineProperty(AudioContext.prototype, 'state', { get: () => 'running' });
  });
  await page.goto('/real/404');
  if (await hasSound(page)) await expect(page.getByRole('button', { name: 'Music' })).toHaveAttribute('aria-pressed', 'true');
});
