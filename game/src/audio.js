// VOID CHART — all sound is synthesised with WebAudio. No audio files,
// no network. A soft engine hum while thrusting, a scan ping, a discovery
// chime, a hull-strike thud and a short win / lose motif.
export function createAudio() {
  const audio = {
    ctx: null,
    master: null,
    hum: null,
    humGain: null,
    muted: false,
    unlocked: false,
  };

  function ensure() {
    if (audio.ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      audio.ctx = new AC();
      audio.master = audio.ctx.createGain();
      audio.master.gain.value = 0.5;
      audio.master.connect(audio.ctx.destination);
      // Engine hum: two detuned saws through a low-pass, gain follows thrust.
      const oscA = audio.ctx.createOscillator();
      oscA.type = 'sawtooth';
      oscA.frequency.value = 52;
      const oscB = audio.ctx.createOscillator();
      oscB.type = 'sawtooth';
      oscB.frequency.value = 55;
      const filter = audio.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 320;
      audio.humGain = audio.ctx.createGain();
      audio.humGain.gain.value = 0;
      oscA.connect(filter);
      oscB.connect(filter);
      filter.connect(audio.humGain);
      audio.humGain.connect(audio.master);
      oscA.start();
      oscB.start();
      audio.hum = { oscA, oscB };
      audio.unlocked = true;
      return true;
    } catch (err) {
      return false;
    }
  }

  function tone(freq, dur, type, vol, when = 0, slideTo = null) {
    if (!audio.ctx || audio.muted) return;
    const t0 = audio.ctx.currentTime + when;
    const osc = audio.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    const gain = audio.ctx.createGain();
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(audio.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  return {
    unlock() { ensure(); if (audio.ctx && audio.ctx.state === 'suspended') audio.ctx.resume(); },
    setMuted(m) {
      audio.muted = m;
      if (audio.master) audio.master.gain.value = m ? 0 : 0.5;
    },
    isMuted() { return audio.muted; },
    setThrust(on) {
      if (!audio.ctx || !audio.humGain) return;
      const target = on && !audio.muted ? 0.12 : 0;
      audio.humGain.gain.setTargetAtTime(target, audio.ctx.currentTime, 0.08);
    },
    scanPing() { tone(880, 0.18, 'sine', 0.16); tone(1320, 0.14, 'sine', 0.08, 0.05); },
    scanTick() { tone(660, 0.05, 'square', 0.04); },
    discovered() {
      tone(523, 0.22, 'triangle', 0.22);
      tone(659, 0.22, 'triangle', 0.22, 0.09);
      tone(784, 0.4, 'triangle', 0.24, 0.18);
    },
    strike() { tone(140, 0.3, 'sawtooth', 0.3, 0, 60); },
    win() {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.5, 'triangle', 0.2, i * 0.13));
    },
    lose() {
      [392, 330, 262].forEach((f, i) => tone(f, 0.5, 'sine', 0.18, i * 0.18));
    },
  };
}
