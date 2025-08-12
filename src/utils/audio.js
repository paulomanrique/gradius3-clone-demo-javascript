// Simple retro WebAudio music/SFX generator and mixer

function createContext() {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  return ctx;
}

function createGain(ctx, value) {
  const g = ctx.createGain();
  g.gain.value = value;
  g.connect(ctx.destination);
  return g;
}

function createOsc(ctx, type, freq, dest) {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.value = freq;
  o.connect(dest);
  return o;
}

function scheduleNote(ctx, dest, type, startTime, duration, freqStart, freqEnd, gainStart = 0.2, gainEnd = 0.0001) {
  const g = ctx.createGain();
  g.connect(dest);
  g.gain.setValueAtTime(gainStart, startTime);
  g.gain.exponentialRampToValueAtTime(gainEnd, startTime + duration);

  const o = createOsc(ctx, type, freqStart, g);
  if (freqEnd && freqEnd !== freqStart) {
    o.frequency.setValueAtTime(freqStart, startTime);
    o.frequency.exponentialRampToValueAtTime(freqEnd, startTime + duration);
  }
  o.start(startTime);
  o.stop(startTime + duration + 0.02);
}

// Very lightweight pattern-based BGM sequencer (inspired by FM/chiptune aesthetics)
function createDemoSong(ctx, musicBus) {
  // Tempo and pattern
  const bpm = 120;
  const spb = 60 / bpm;
  const beat = spb; // quarter note
  const bar = beat * 4;

  const startAt = ctx.currentTime + 0.05;
  const loopLen = bar * 4; // 4 bars loop

  const root = 220; // A3
  const scale = [0, 3, 5, 7, 10, 12]; // minor-ish

  const toFreq = (semitones) => root * Math.pow(2, semitones / 12);

  const schedule = (offset) => {
    // Bass (triangle)
    for (let i = 0; i < 16; i++) {
      const t = startAt + offset + i * (beat / 2);
      const note = (i % 4 === 0) ? 0 : -5;
      scheduleNote(ctx, musicBus, 'triangle', t, beat * 0.45, toFreq(note), toFreq(note));
    }

    // Lead (sawtooth) - two-bar phrase
    const leadPattern = [0, 3, 5, 7, 5, 3, 0, -2, 0, 3, 7, 10, 7, 5, 3, 0];
    for (let i = 0; i < leadPattern.length; i++) {
      const t = startAt + offset + i * (beat / 2);
      const semi = leadPattern[i];
      scheduleNote(ctx, musicBus, 'sawtooth', t, beat * 0.42, toFreq(semi), toFreq(semi + 0.1), 0.09, 0.0008);
    }

    // Harmony stabs (square)
    for (let barIdx = 0; barIdx < 4; barIdx++) {
      const chordRoot = [0, -2, -5, -7][barIdx % 4];
      const t = startAt + offset + barIdx * bar;
      [0, 7, 12].forEach((semi) => {
        scheduleNote(ctx, musicBus, 'square', t, beat * 0.3, toFreq(chordRoot + semi), toFreq(chordRoot + semi + 0.1), 0.06, 0.0001);
      });
    }
  };

  schedule(0);
  schedule(loopLen);

  // Return a minimal music handle to re-loop by rescheduling
  let playing = true;
  function loopScheduler() {
    if (!playing) return;
    schedule(loopLen);
    setTimeout(loopScheduler, (loopLen - 0.1) * 1000);
  }
  setTimeout(loopScheduler, (loopLen - 0.1) * 1000);

  return {
    stop: () => { playing = false; },
  };
}

export function createAudio() {
  const ctx = createContext();
  const master = createGain(ctx, 0.6);
  const musicBus = ctx.createGain();
  musicBus.gain.value = 0.5;
  musicBus.connect(master);
  const sfxBus = ctx.createGain();
  sfxBus.gain.value = 0.7;
  sfxBus.connect(master);

  let unlocked = false;
  let musicHandle = null;

  async function unlock() {
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    unlocked = true;
  }

  function playMusic(name) {
    if (!unlocked) return;
    stopMusic();
    if (name === 'bgm_demo') {
      musicHandle = createDemoSong(ctx, musicBus);
    }
  }

  function stopMusic() {
    if (musicHandle) {
      musicHandle.stop();
      musicHandle = null;
    }
  }

  function pauseMusic() { ctx.suspend(); }
  function resumeMusic() { ctx.resume(); }

  // SFX — quick synths
  function sfxShoot() {
    const t = ctx.currentTime + 0.001;
    scheduleNote(ctx, sfxBus, 'square', t, 0.08, 1200, 600, 0.25, 0.0001);
  }
  function sfxExplosion() {
    const t = ctx.currentTime + 0.001;
    // Noise via detuned oscillators approximation
    for (let i = 0; i < 5; i++) {
      const det = 200 + Math.random() * 400;
      scheduleNote(ctx, sfxBus, 'sawtooth', t, 0.35, 100 + det, 40 + Math.random() * 80, 0.4, 0.0001);
    }
  }
  function sfxPowerUp() {
    const t = ctx.currentTime + 0.001;
    scheduleNote(ctx, sfxBus, 'triangle', t, 0.25, 480, 960, 0.2, 0.0001);
  }

  return {
    ctx,
    master,
    musicBus,
    sfxBus,
    unlock,
    playMusic,
    stopMusic,
    pauseMusic,
    resumeMusic,
    sfxShoot,
    sfxExplosion,
    sfxPowerUp,
  };
}


