window.SextantAudio = (function () {
  let ctx = null;
  let muted = false;
  let lastTickTime = 0;

  function ensureContext() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone(freq, duration, type, gainPeak, delay = 0) {
    if (muted) return;
    const ac = ensureContext();
    if (!ac) return;

    const now = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ac.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  return {
    unlock() {
      ensureContext();
    },

    isMuted() {
      return muted;
    },

    toggleMute() {
      muted = !muted;
      return muted;
    },

    tick() {
      if (muted) return;
      const now = performance.now();
      if (now - lastTickTime < 45) return;
      lastTickTime = now;
      playTone(920, 0.035, "triangle", 0.025);
    },

    playFix(quality) {
      if (quality === "perfect") {
        playTone(587.33, 0.35, "sine", 0.11, 0);
        playTone(880, 0.45, "sine", 0.09, 0.06);
        playTone(1174.66, 0.55, "triangle", 0.06, 0.12);
      } else if (quality === "great") {
        playTone(493.88, 0.28, "sine", 0.09, 0);
        playTone(659.25, 0.34, "sine", 0.07, 0.07);
      } else if (quality === "good") {
        playTone(440, 0.22, "triangle", 0.08, 0);
      } else {
        playTone(165, 0.28, "sawtooth", 0.06, 0);
        playTone(123.47, 0.34, "triangle", 0.07, 0.06);
      }
    },

    playStart() {
      playTone(392, 0.24, "sine", 0.08, 0);
      playTone(587.33, 0.32, "sine", 0.08, 0.08);
    },

    playGameOver() {
      playTone(329.63, 0.3, "triangle", 0.08, 0);
      playTone(261.63, 0.36, "triangle", 0.08, 0.14);
      playTone(196, 0.55, "sine", 0.09, 0.28);
    }
  };
})();
