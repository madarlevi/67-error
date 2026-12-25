(() => {
  'use strict';
  const root = document.documentElement;
  const count = Number(root.dataset.images) || 0;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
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
    const sound = createSound();
    let fire;
    let lastBoom = -Infinity;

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
      const { left, top, width, height } = pic.getBoundingClientRect();
      fire?.(left + width / 2, top + height / 2);
      sound.boom();
    }

    // Starting WebGL can block a browser for half a second. So the picture loads first, or gets
    // 1.5 seconds to do so, and the simpler CSS explosion waits until WebGL turns out to be missing.
    let started = calm.matches || !window.E67?.createFire;
    function start() {
      if (started) return;
      started = true;
      fire = window.E67.createFire();
      if (!fire) root.classList.remove('webgl');
      boom();
    }
    if (!started) root.classList.add('webgl');
    check(count, start);
    setTimeout(start, 1500);
    pic.addEventListener('click', () => {
      if (count > 1) { root.classList.remove('has-image'); show(variant % count + 1); check(count); }
      boom();
    });
  });

  function createSound() {
    const KEY = '67-muted';
    if (!root.dataset.music && !(window.AudioContext && window.E67?.createMusic)) return { boom: () => {} }; // no sound, no button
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
    if (navigator.getAutoplayPolicy?.('mediaelement') === 'allowed' && !muted) set(true);
    addEventListener('pointerup', firstTouch);
    addEventListener('keydown', firstTouch);
    document.addEventListener('visibilitychange', () => {
      if (playing) { if (document.hidden) player.pause(); else player.play(); }
    });
    return { boom: () => { if (playing) player.boom(); } };
  }

  function filePlayer(url) {
    const audio = new Audio();
    audio.loop = true;
    audio.preload = 'none';
    audio.volume = 0.5;
    audio.src = url;
    return { play: () => audio.play().catch(() => {}), pause: () => audio.pause(), boom: () => {} };
  }
})();
