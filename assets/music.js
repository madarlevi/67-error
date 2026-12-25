// Original, eerie music made by the browser. The status code is the seed,
// so every error has its own tune and always the same one.
(() => {
  'use strict';
  const SCALES = [
    [0, 2, 3, 6, 7, 8, 11], // hungarian minor
    [0, 1, 4, 5, 7, 8, 11], // double harmonic
    [0, 1, 3, 5, 7, 8, 10], // phrygian
    [0, 2, 3, 5, 7, 8, 11], // harmonic minor
  ];
  // Roots of four minor chords. The far jumps are what sounds mysterious.
  const CHORDS = [[0, 0, 8, 1], [0, 3, 11, 0], [0, 6, 0, 8], [0, 8, 4, 11], [0, 1, 0, 6], [0, 9, 5, 8]];
  const RHYTHMS = ['x..x..x.', 'x.xx..x.', 'x...x.x.', 'x..xx...', 'xx..x..x', 'x.x...xx', 'x.....xx', '..x.x.x.'];
  const LEADS = ['musicbox', 'pluck', 'ghost', 'bell', 'flute'];
  const STEPS = 8;

  function random(seed) {
    let state = Math.imul(seed, 0x9e3779b1);
    return () => {
      state = (state + 0x6d2b79f5) | 0;
      let value = Math.imul(state ^ (state >>> 15), 1 | state);
      value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
      return ((value ^ (value >>> 14)) >>> 0) / 2 ** 32;
    };
  }

  /** Eight bars that loop. Notes are MIDI numbers. */
  function compose(code) {
    const next = random(code);
    const pick = (list) => list[Math.floor(next() * list.length)];
    const root = 43 + Math.floor(next() * 9);
    const scale = pick(SCALES);
    const chords = pick(CHORDS);
    const rhythm = [pick(RHYTHMS), pick(RHYTHMS)];
    const degree = (index) => scale[((index % 7) + 7) % 7] + 12 * Math.floor(index / 7);
    const motif = Array.from({ length: STEPS }, () => Math.floor(next() * 5) - 2);

    const bars = Array.from({ length: 8 }, (_, bar) => {
      const chord = chords[bar % 4];
      let place = pick([0, 2, 4]);
      const notes = [];
      [...rhythm[bar % 2]].forEach((mark, step) => {
        if (mark !== 'x') return;
        place = Math.max(-2, Math.min(9, place + motif[(step + (bar > 5 ? 3 : 0)) % STEPS]));
        // Strong beats sit on the chord, the rest wanders through the scale.
        const pitch = step % 4 === 0 ? chord + pick([0, 3, 7, 12]) : degree(place);
        const note = root + 24 + pitch;
        notes.push({ step, note: note > 91 ? note - 12 : note });
      });
      return { chord: root + 12 + (chord > 6 ? chord - 12 : chord), notes };
    });
    return { root, beat: 60 / (68 + Math.floor(next() * 26)), lead: pick(LEADS), clock: next() < 0.5, bars };
  }

  const hertz = (note) => 440 * 2 ** ((note - 69) / 12);

  /** Everything that makes sound, on any audio context. */
  function createBand(context) {
    const noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
    const samples = noise.getChannelData(0);
    for (let index = 0; index < samples.length; index += 1) samples[index] = Math.random() * 2 - 1;

    const hall = context.createBuffer(2, context.sampleRate * 2.8, context.sampleRate);
    for (const channel of [0, 1]) {
      const data = hall.getChannelData(channel);
      for (let index = 0; index < data.length; index += 1) data[index] = (Math.random() * 2 - 1) * (1 - index / data.length) ** 3;
    }
    const limiter = context.createDynamicsCompressor();
    limiter.threshold.value = -10;
    limiter.ratio.value = 12;
    const master = context.createGain();
    master.gain.value = 0.6;
    const echo = context.createConvolver();
    echo.buffer = hall;
    const wet = context.createGain();
    wet.gain.value = 0.55;
    limiter.connect(master).connect(context.destination);
    echo.connect(wet).connect(limiter);

    // A volume curve from [seconds, volume] points, wired to the dry output and the hall.
    function envelope(time, points, room) {
      const gain = context.createGain();
      gain.gain.setValueAtTime(0.0001, time);
      for (const [after, volume] of points) gain.gain.exponentialRampToValueAtTime(Math.max(volume, 0.0001), time + after);
      gain.connect(limiter);
      if (room) {
        const send = context.createGain();
        send.gain.value = room;
        gain.connect(send).connect(echo);
      }
      return gain;
    }
    function wave(type, frequency, time, length, target, detune = 0) {
      const oscillator = context.createOscillator();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, time);
      oscillator.detune.value = detune;
      oscillator.connect(target);
      oscillator.start(time);
      oscillator.stop(time + length);
      return oscillator;
    }
    function hiss(time, length, type, from, to, target) {
      const source = context.createBufferSource();
      source.buffer = noise;
      source.loop = true;
      const filter = context.createBiquadFilter();
      filter.type = type;
      filter.frequency.setValueAtTime(from, time);
      filter.frequency.exponentialRampToValueAtTime(to, time + length);
      source.connect(filter).connect(target);
      source.start(time, Math.random());
      source.stop(time + length);
    }
    function thump(time, volume, from = 70, length = 0.35) {
      wave('sine', from, time, length, envelope(time, [[0.008, volume], [length, 0]], 0.1))
        .frequency.exponentialRampToValueAtTime(32, time + length);
    }
    function vibrato(oscillator, time, length, cents) {
      const depth = context.createGain();
      depth.gain.value = cents;
      depth.connect(oscillator.detune);
      wave('sine', 5.2, time, length, depth);
    }

    const LEAD = {
      musicbox(pitch, time) {
        wave('sine', pitch * 2, time, 1.6, envelope(time, [[0.004, 0.17], [1.6, 0]], 0.8));
        wave('sine', pitch * 6.1, time, 0.3, envelope(time, [[0.003, 0.05], [0.3, 0]], 0.5));
      },
      pluck(pitch, time) {
        wave('triangle', pitch, time, 0.9, envelope(time, [[0.005, 0.34], [0.12, 0.12], [0.9, 0]], 0.6));
        wave('square', pitch * 2, time, 0.15, envelope(time, [[0.003, 0.03], [0.15, 0]], 0.4));
      },
      ghost(pitch, time, length) {
        const oscillator = wave('sine', pitch * 0.94, time, length + 0.7, envelope(time, [[0.15, 0.2], [length, 0.12], [length + 0.7, 0]], 0.9));
        oscillator.frequency.exponentialRampToValueAtTime(pitch, time + 0.16);
        vibrato(oscillator, time, length + 0.7, 32);
      },
      bell(pitch, time) {
        [[1, 0.17, 2.4], [2.76, 0.07, 1.4], [5.4, 0.03, 0.7]].forEach(([ratio, volume, length]) =>
          wave('sine', pitch * ratio, time, length, envelope(time, [[0.004, volume], [length, 0]], 0.8)));
      },
      flute(pitch, time, length) {
        const target = envelope(time, [[0.09, 0.2], [length, 0.1], [length + 0.3, 0]], 0.8);
        vibrato(wave('triangle', pitch, time, length + 0.3, target), time, length + 0.3, 14);
        hiss(time, 0.25, 'bandpass', pitch * 2, pitch * 2.2, envelope(time, [[0.03, 0.05], [0.25, 0]], 0.6));
      },
    };

    return {
      bar(song, index, time) {
        const { chord, notes } = song.bars[index % song.bars.length];
        const step = song.beat / 2;
        const length = step * STEPS;
        // strings: soft, detuned and dark
        const dark = context.createBiquadFilter();
        dark.type = 'lowpass';
        dark.frequency.setValueAtTime(380, time);
        dark.frequency.linearRampToValueAtTime(950, time + length * 0.6);
        dark.frequency.linearRampToValueAtTime(380, time + length + 0.6);
        dark.connect(envelope(time, [[length * 0.35, 0.075], [length * 0.8, 0.06], [length + 0.6, 0]], 0.7));
        for (const third of [0, 3, 7]) {
          for (const detune of [-9, 8]) wave('sawtooth', hertz(chord + third), time, length + 0.6, dark, detune);
        }
        wave('sine', hertz(chord - 12), time, length, envelope(time, [[0.06, 0.3], [length * 0.8, 0.2], [length, 0]], 0));
        // heartbeat and clock
        for (const beat of [0, 0.36, 2, 2.36]) thump(time + beat * song.beat, beat % 1 ? 0.3 : 0.5);
        if (song.clock) {
          for (let tick = 0; tick < 4; tick += 1) {
            const at = time + tick * song.beat;
            hiss(at, 0.03, 'highpass', tick % 2 ? 5200 : 7000, 5000, envelope(at, [[0.002, 0.09], [0.03, 0]], 0.3));
          }
        }
        notes.forEach(({ step: place, note }, order) => {
          const hold = ((notes[order + 1]?.step ?? STEPS) - place) * step;
          LEAD[song.lead](hertz(note), time + place * step, hold);
        });
        // a breath in before the loop starts again
        if (index % 4 === 3) {
          hiss(time + length / 2, length / 2, 'bandpass', 300, 2600, envelope(time + length / 2, [[length / 2 - 0.03, 0.16], [length / 2, 0]], 0.5));
        }
        return length;
      },
      boom(time) {
        hiss(time, 2.6, 'lowpass', 4200, 60, envelope(time, [[0.012, 1.3], [0.25, 0.7], [2.6, 0]], 0.5));
        hiss(time, 0.12, 'highpass', 900, 2500, envelope(time, [[0.003, 0.5], [0.12, 0]], 0.3));
        thump(time, 1.4, 120, 1.3);
      },
    };
  }

  function createMusic(code) {
    const song = compose(code);
    let context;
    let band;
    let timer;
    let bar = 0;
    let nextTime = 0;
    function schedule() {
      while (nextTime < context.currentTime + 0.5) nextTime += band.bar(song, bar++, nextTime);
    }
    return {
      play() {
        if (!context) {
          context = new AudioContext();
          band = createBand(context);
        }
        context.resume();
        nextTime = Math.max(nextTime, context.currentTime + 0.05);
        schedule();
        clearInterval(timer);
        timer = setInterval(schedule, 150);
      },
      pause() { clearInterval(timer); context?.suspend(); },
      boom() { band.boom(context.currentTime); },
    };
  }

  window.E67 = { ...window.E67, compose, createBand, createMusic };
})();
