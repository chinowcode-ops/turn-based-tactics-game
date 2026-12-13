// Synthesized WebAudio for Taktik Senja: no audio files, no network. A
// pentatonic pluck drifts in the background while playing; moves tick,
// swords swish, bows twang, healing chimes, and a level ends in a fanfare.

const SCALE = [0, 3, 5, 7, 10, 12, 15];

export function createAudio() {
  let ctx = null;
  let muted = false;
  let nextPluck = 0;

  function ensure() {
    if (ctx === null) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx !== null && ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, gain, when, slideTo) {
    const ac = ensure();
    if (ac === null || muted) return;
    const t0 = ac.currentTime + (when ?? 0);
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = type ?? 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== undefined) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.exponentialRampToValueAtTime(gain ?? 0.08, t0 + 0.015);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp);
    amp.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, gain, when, lowpass) {
    const ac = ensure();
    if (ac === null || muted) return;
    const t0 = ac.currentTime + (when ?? 0);
    const len = Math.max(1, Math.floor(ac.sampleRate * dur));
    const buffer = ac.createBuffer(1, len, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass ?? 1800;
    const amp = ac.createGain();
    amp.gain.setValueAtTime(gain ?? 0.1, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(amp);
    amp.connect(ac.destination);
    src.start(t0);
  }

  const penta = (step) => 220 * Math.pow(2, SCALE[step % SCALE.length] / 12 + Math.floor(step / SCALE.length));

  return {
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    unlock() {
      ensure();
    },
    /** A soft background pluck, called from the loop every couple of seconds. */
    ambient(now) {
      if (muted) return;
      if (now < nextPluck) return;
      nextPluck = now + 2.4 + Math.random() * 2.2;
      const step = Math.floor(Math.random() * SCALE.length);
      tone(penta(step), 1.4, 'triangle', 0.035);
      tone(penta(step) * 2, 0.9, 'sine', 0.015, 0.05);
    },
    move() {
      tone(340, 0.09, 'triangle', 0.05, 0, 260);
    },
    slash() {
      noise(0.16, 0.14, 0, 2600);
      tone(190, 0.14, 'sawtooth', 0.05, 0, 90);
    },
    bow() {
      tone(520, 0.18, 'triangle', 0.07, 0, 180);
      noise(0.08, 0.05, 0, 3200);
    },
    heal() {
      tone(660, 0.35, 'sine', 0.06);
      tone(880, 0.4, 'sine', 0.05, 0.09);
      tone(1320, 0.5, 'sine', 0.04, 0.18);
    },
    hit() {
      tone(140, 0.16, 'square', 0.07, 0, 70);
    },
    select() {
      tone(520, 0.07, 'sine', 0.045);
    },
    fanfare() {
      const notes = [0, 2, 4, 7, 9, 12];
      notes.forEach((n, i) => tone(penta(n), 0.5, 'triangle', 0.07, i * 0.11));
    },
    defeat() {
      tone(220, 0.7, 'sawtooth', 0.05, 0, 110);
      tone(165, 0.9, 'sawtooth', 0.05, 0.2, 82);
    },
  };
}
