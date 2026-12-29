/**
 * Procedural Web Audio holiday music box (celesta chimes + magical snowstorm whoosh).
 * Zero external audio assets required!
 */
export function createHolidayAudio() {
  let ctx = null;
  let master = null;
  let enabled = false;
  let timer = null;
  let noteIdx = 0;

  // Delicate holiday music-box arpeggio + classic festive motif (in Hz)
  const melody = [
    // Soft crystalline chimes ("We Wish You..." inspired festive phrasing)
    [392.0, 0.42], [523.25, 0.42], [523.25, 0.22], [587.33, 0.22], [523.25, 0.22], [493.88, 0.22],
    [440.0, 0.42], [440.0, 0.42], [440.0, 0.42], [587.33, 0.42],
    [587.33, 0.22], [659.25, 0.22], [587.33, 0.22], [523.25, 0.22],
    [493.88, 0.42], [392.0, 0.42], [392.0, 0.42], [659.25, 0.42],
    [659.25, 0.22], [698.46, 0.22], [659.25, 0.22], [587.33, 0.22],
    [523.25, 0.42], [440.0, 0.42], [392.0, 0.24], [392.0, 0.24],
    [440.0, 0.42], [587.33, 0.42], [493.88, 0.42], [523.25, 0.9],
  ];

  const ensureContext = () => {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.22;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return true;
  };

  const playBell = (freq, dur = 1.4, vol = 0.26) => {
    if (!ctx || !master) return;
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc1.type = 'sine';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq * 2.0, now);

    const g2 = ctx.createGain();
    g2.gain.value = 0.18;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(vol, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc1.connect(gain);
    osc2.connect(g2);
    g2.connect(gain);
    gain.connect(master);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + dur + 0.05);
    osc2.stop(now + dur + 0.05);
  };

  const scheduleNext = () => {
    if (!enabled) return;
    const [freq, waitSec] = melody[noteIdx % melody.length];
    playBell(freq, 1.85, 0.24);
    // Occasional high celesta octave sparkle
    if (noteIdx % 4 === 0) {
      playBell(freq * 2.0, 1.2, 0.06);
    }
    noteIdx++;
    timer = window.setTimeout(scheduleNext, waitSec * 1000 * 1.12);
  };

  const toggle = () => {
    if (!ensureContext()) return false;
    enabled = !enabled;
    if (enabled) {
      scheduleNext();
    } else if (timer) {
      window.clearTimeout(timer);
      timer = null;
    }
    return enabled;
  };

  const playStormChime = () => {
    if (!enabled || !ensureContext()) return;
    // Sparkling ascending celesta cascade
    const notes = [783.99, 987.77, 1174.66, 1567.98, 1975.53];
    notes.forEach((f, i) => {
      window.setTimeout(() => playBell(f, 1.35, 0.16), i * 65);
    });

    // Subtle filtered blizzard wind whoosh
    const now = ctx.currentTime;
    const bufSize = ctx.sampleRate * 2.4;
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.6;
    filter.frequency.setValueAtTime(280, now);
    filter.frequency.exponentialRampToValueAtTime(1150, now + 0.55);
    filter.frequency.exponentialRampToValueAtTime(260, now + 2.3);

    const wGain = ctx.createGain();
    wGain.gain.setValueAtTime(0.0001, now);
    wGain.gain.linearRampToValueAtTime(0.14, now + 0.35);
    wGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.35);

    noise.connect(filter);
    filter.connect(wGain);
    wGain.connect(master);
    noise.start(now);
    noise.stop(now + 2.4);
  };

  return { toggle, playStormChime, isEnabled: () => enabled };
}
