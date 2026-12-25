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
    const emoji = pic.querySelector('.emoji').textContent;
    const sound = createSound();
    let lastBoom = -Infinity;

    // Hide the emoji once the image really decodes; skip to the next one when it does not.
    function check(triesLeft) {
      const url = /url\("(.+)"\)/.exec(getComputedStyle(image).backgroundImage)?.[1];
      if (!url || !triesLeft) return;
      const probe = new Image();
      probe.onload = () => root.classList.add('has-image');
      probe.onerror = () => { show(variant % count + 1); check(triesLeft - 1); };
      probe.src = url;
    }

    function boom() {
      const now = performance.now();
      if (calm.matches || now - lastBoom < 500) return; // at most two flashes per second
      lastBoom = now;
      for (const part of [image, pic.querySelector('.blast')]) {
        part.getAnimations().forEach((animation) => { animation.currentTime = 0; animation.play(); });
      }
      for (let index = 0; index < 14; index += 1) {
        const bit = document.createElement('i');
        const angle = (index / 14) * Math.PI * 2;
        const distance = 90 + pick(70);
        bit.className = 'bit';
        bit.textContent = index % 2 ? '💥' : emoji;
        bit.style.setProperty('--x', `${Math.cos(angle) * distance}px`);
        bit.style.setProperty('--y', `${Math.sin(angle) * distance}px`);
        bit.style.setProperty('--r', `${pick(720) - 360}deg`);
        bit.addEventListener('animationend', () => bit.remove());
        pic.append(bit);
      }
      sound.boom();
    }

    check(count);
    boom();
    pic.addEventListener('click', () => {
      if (count > 1) { root.classList.remove('has-image'); show(variant % count + 1); check(count); }
      boom();
    });
  });

  function createSound() {
    const KEY = '67-muted';
    if (!root.dataset.music && !window.AudioContext) return { boom: () => {} }; // no sound, no button
    const button = document.createElement('button');
    const player = root.dataset.music ? filePlayer(root.dataset.music) : synthPlayer();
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

  // An original, silly tarantella. Notes are MIDI numbers, 0 is a rest, twelve eighths per bar.
  function synthPlayer() {
    const STEP = 60 / 176 / 1.5;
    const MELODY = [
      76, 0, 76, 77, 76, 75, 76, 0, 72, 69, 0, 0, 74, 0, 74, 76, 74, 73, 74, 0, 71, 68, 0, 0,
      72, 0, 72, 74, 72, 71, 72, 0, 69, 77, 0, 76, 74, 72, 71, 68, 71, 74, 72, 0, 71, 69, 0, 0,
    ];
    const BASS = [45, 45, 40, 40, 45, 41, 40, 45];
    let context;
    let timer;
    let step = 0;
    let nextTime = 0;
    let output;

    function tone(type, note, time, length, volume) {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = type;
      oscillator.frequency.value = 440 * 2 ** ((note - 69) / 12);
      gain.gain.setValueAtTime(volume, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + length);
      oscillator.connect(gain).connect(output);
      oscillator.start(time);
      oscillator.stop(time + length);
      return oscillator;
    }
    function kick(time, volume, length) {
      tone('sine', 45, time, length, volume).frequency.exponentialRampToValueAtTime(35, time + length);
    }
    function schedule() {
      for (; nextTime < context.currentTime + 0.3; nextTime += STEP, step = (step + 1) % MELODY.length) {
        if (MELODY[step]) tone('square', MELODY[step], nextTime, STEP * 1.6, 0.16);
        if (step % 6 === 0) { tone('sawtooth', BASS[step / 6], nextTime, STEP * 3, 0.3); kick(nextTime, 0.7, 0.16); }
        if (step % 6 === 3) tone('triangle', BASS[Math.floor(step / 6)] + 19, nextTime, STEP, 0.25);
      }
    }
    return {
      play() {
        if (!context) {
          context = new AudioContext();
          output = context.createGain();
          output.gain.value = 0.35;
          output.connect(context.destination);
        }
        context.resume();
        nextTime = Math.max(nextTime, context.currentTime + 0.05);
        clearInterval(timer);
        timer = setInterval(schedule, 100);
      },
      pause() { clearInterval(timer); context?.suspend(); },
      boom() { kick(context.currentTime, 1.6, 0.7); },
    };
  }
})();
