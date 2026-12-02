// audio.js — all sound is synthesised with WebAudio, no audio files.
// Engine hum (two detuned oscillators), skid noise, rain hiss, and a
// start-light beep. Created lazily on first user gesture.
export function makeAudio() {
  let ctx = null, engineOsc = null, engineOsc2 = null, engineGain = null;
  let rainGain = null, muted = false;
  function ensure() {
    if (ctx) return;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      engineGain = ctx.createGain(); engineGain.gain.value = 0;
      engineOsc = ctx.createOscillator(); engineOsc.type = "sawtooth";
      engineOsc2 = ctx.createOscillator(); engineOsc2.type = "square";
      const g2 = ctx.createGain(); g2.gain.value = 0.4;
      engineOsc.connect(engineGain); engineOsc2.connect(g2); g2.connect(engineGain);
      engineGain.connect(ctx.destination);
      engineOsc.start(); engineOsc2.start();
      // Rain: looped filtered noise.
      const len = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      const filt = ctx.createBiquadFilter(); filt.type = "highpass"; filt.frequency.value = 1200;
      rainGain = ctx.createGain(); rainGain.gain.value = 0;
      src.connect(filt); filt.connect(rainGain); rainGain.connect(ctx.destination);
      src.start();
    } catch (e) { ctx = null; }
  }
  return {
    unlock() { ensure(); if (ctx && ctx.state === "suspended") ctx.resume(); },
    setEngine(speedFrac, dt) {
      if (!ctx || muted) return;
      const f = 55 + speedFrac * 165;
      engineOsc.frequency.value = f;
      engineOsc2.frequency.value = f * 1.5;
      engineGain.gain.value = 0.05 + speedFrac * 0.06;
    },
    setRain(rain) {
      if (!ctx || !rainGain) return;
      rainGain.gain.value = muted ? 0 : rain * 0.035;
    },
    beep(freq, dur) {
      if (!ctx || muted) return;
      ensure();
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = "sine"; o.frequency.value = freq;
      g.gain.setValueAtTime(0.15, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      o.connect(g); g.connect(ctx.destination);
      o.start(); o.stop(ctx.currentTime + dur);
    },
    toggleMute() { muted = !muted; if (engineGain) engineGain.gain.value = 0; return muted; },
    isMuted() { return muted; },
  };
}
