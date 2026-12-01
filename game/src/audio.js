// All sound is synthesized with WebAudio: no audio files, nothing to load.
// The context is created on the first gesture; every call before that is a
// silent no-op, so headless screenshots never throw.
export function createSoundBank() {
  let ctx = null;
  let muted = false;
  let musicTimer = 0;
  let beat = 0;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      return null;
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    try {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, c.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), c.currentTime + dur);
      gain.gain.setValueAtTime(vol, c.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
      osc.connect(gain).connect(c.destination);
      osc.start();
      osc.stop(c.currentTime + dur);
    } catch {
      // Audio is decoration; a failure never breaks the game.
    }
  }

  function noise(dur, vol, lowpass) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    try {
      const len = Math.floor(c.sampleRate * dur);
      const buffer = c.createBuffer(1, len, c.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = c.createBufferSource();
      src.buffer = buffer;
      const filter = c.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowpass;
      const gain = c.createGain();
      gain.gain.setValueAtTime(vol, c.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
      src.connect(filter).connect(gain).connect(c.destination);
      src.start();
    } catch {
      // Audio is decoration; a failure never breaks the game.
    }
  }

  const bank = {
    unlock() {
      const c = ensure();
      if (c && c.state === 'suspended') c.resume().catch(() => {});
    },
    setMuted(value) {
      muted = value;
    },
    isMuted() {
      return muted;
    },
    shoot() {
      tone(880, 0.07, 'square', 0.05, 320);
    },
    boom() {
      noise(0.35, 0.22, 900);
      tone(140, 0.3, 'sawtooth', 0.12, 40);
    },
    pickup(combo) {
      const base = 520 + Math.min(combo, 8) * 60;
      tone(base, 0.09, 'sine', 0.09);
      tone(base * 1.5, 0.12, 'sine', 0.07);
    },
    graze() {
      tone(1400, 0.05, 'sine', 0.05, 1800);
    },
    hurt() {
      noise(0.3, 0.25, 600);
      tone(220, 0.35, 'sawtooth', 0.14, 55);
    },
    wave() {
      tone(330, 0.16, 'triangle', 0.1);
      tone(495, 0.22, 'triangle', 0.1);
    },
    over() {
      tone(392, 0.25, 'triangle', 0.12);
      tone(311, 0.25, 'triangle', 0.12);
      tone(233, 0.5, 'triangle', 0.12);
    },
    // A two-note bass pulse that keeps the arcade heartbeat while playing.
    music(dt, playing) {
      if (muted || !playing) return;
      musicTimer += dt;
      if (musicTimer < 0.24) return;
      musicTimer = 0;
      beat += 1;
      const notes = [55, 55, 65.4, 49];
      tone(notes[beat % 4], 0.2, 'triangle', 0.045);
      if (beat % 8 === 4) tone(110, 0.1, 'sine', 0.03);
    },
  };
  return bank;
}
