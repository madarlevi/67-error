(() => {
  'use strict';
  const root = document.documentElement;
  const count = Number(root.dataset.images) || 0;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const REPEAT = 6000; // milliseconds between two explosions, the same as in 67.css
  const pick = (max) => Math.floor(Math.random() * max);
  let variant = 1;

  function show(next) {
    [...root.classList].filter((name) => /^v\d+$/.test(name)).forEach((name) => root.classList.remove(name));
    variant = next;
    if (variant > 1) root.classList.add(`v${variant}`);
  }

  // Runs in <head>, before the first paint, so only the chosen image is downloaded.
  root.classList.add('js');
  if (count) show(1 + pick(count));

  addEventListener('DOMContentLoaded', () => {
    const pic = document.querySelector('.pic');
    const image = pic.querySelector('.img');
    let fire;
    let again;
    let lastBoom = -Infinity;
    createSound();

    // Hide the emoji once the image really decodes; skip to the next one when it does not.
    function check(triesLeft, done = () => {}) {
      const url = /url\("(.+)"\)/.exec(getComputedStyle(image).backgroundImage)?.[1];
      if (!url || !triesLeft) { done(); return; }
      const probe = new Image();
      probe.onload = () => { root.classList.add('has-image'); done(); };
      probe.onerror = () => { show(variant % count + 1); check(triesLeft - 1, done); };
      probe.src = url;
    }

    function boom() {
      const now = performance.now();
      if (calm.matches || now - lastBoom < 1000) return; // one flash per second at most
      lastBoom = now;
      for (const part of [image, pic.querySelector('.blast')]) {
        part.getAnimations().forEach((animation) => { animation.currentTime = 0; animation.play(); });
      }
      burn();
    }
    // Explodes again and again by itself. The CSS explosion repeats on its own.
    function burn() {
      if (!fire) return;
      if (!document.hidden) fire(pic);
      clearTimeout(again);
      again = setTimeout(burn, REPEAT);
    }

    // Starting WebGL can block a browser for half a second, so the page and the picture load first.
    // The simpler CSS explosion stays hidden until WebGL turns out to be missing.
    let started = calm.matches || !window.E67?.createFire;
    function start() {
      if (started) return;
      if (document.readyState !== 'complete') {
        addEventListener('load', () => setTimeout(start, 50), { once: true });
        return;
      }
      started = true;
      fire = window.E67.createFire();
      if (!fire) root.classList.remove('webgl');
      boom();
    }
    if (!started) root.classList.add('webgl');
    check(count, start);
    pic.addEventListener('click', () => {
      if (count > 1) { root.classList.remove('has-image'); show(variant % count + 1); check(count); }
      boom();
    });
  });

  function createSound() {
    const KEY = '67-muted';
    if (!root.dataset.music && !(window.AudioContext && window.E67?.createMusic)) return; // no sound, no button
    const button = document.createElement('button');
    const player = root.dataset.music ? filePlayer(root.dataset.music) : window.E67.createMusic(Number(document.querySelector('.code').textContent));
    let playing = false;
    let muted = calm.matches;
    try { muted = muted || localStorage.getItem(KEY) === '1'; } catch { /* storage may be blocked */ }

    function set(on) {
      playing = on;
      button.textContent = on ? '🔊' : '🔇';
      button.setAttribute('aria-pressed', String(on));
      if (on) player.play(); else player.pause();
    }
    function toggle() {
      set(!playing);
      muted = !playing;
      try { localStorage.setItem(KEY, muted ? '1' : '0'); } catch { /* storage may be blocked */ }
    }
    // Browsers only allow sound after the visitor touched the page.
    function firstTouch(event) {
      if (button.contains(event.target)) return;
      removeEventListener('pointerup', firstTouch);
      removeEventListener('keydown', firstTouch);
      if (!muted && !playing) set(true);
    }

    button.type = 'button';
    button.className = 'sound';
    button.setAttribute('aria-label', 'Music');
    button.addEventListener('click', toggle);
    set(false);
    document.body.append(button);
    // Starts by itself where the browser allows it, otherwise with the first touch.
    if (!muted) player.auto(() => { if (!muted && !playing) set(true); });
    addEventListener('pointerup', firstTouch);
    addEventListener('keydown', firstTouch);
    document.addEventListener('visibilitychange', () => {
      if (playing) { if (document.hidden) player.pause(); else player.play(); }
    });
  }

  function filePlayer(url) {
    const audio = new Audio();
    audio.loop = true;
    audio.preload = 'none';
    audio.volume = 0.5;
    audio.src = url;
    return {
      auto: (started) => audio.play().then(started, () => {}),
      play: () => audio.play().catch(() => {}),
      pause: () => audio.pause(),
    };
  }
})();
