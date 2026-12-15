/**
 * Synthesized WebAudio SFX for BRONZE GAZE (zero audio files, zero network requests).
 * AudioContext activates lazily on first user gesture; M key toggles mute.
 */

export function createAudio() {
  let ctx = null;
  let unlocked = false;
  let muted = false;

  function unlock() {
    unlocked = true;
    if (muted || typeof window === 'undefined') return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function ensureCtx() {
    if (!unlocked || muted || !ctx) return null;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freqStart, freqEnd, dur, type = 'triangle', gainVal = 0.08, delay = 0) {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + dur);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  return {
    unlock,
    isMuted: () => muted,
    setMuted: (m) => { muted = Boolean(m); },
    toggleMute: () => {
      muted = !muted;
      return muted;
    },
    playSelect: () => tone(520, 660, 0.07, 'triangle', 0.05),
    playMoveStep: () => tone(190, 140, 0.06, 'sine', 0.05),
    playBeam: () => {
      tone(320, 640, 0.16, 'sawtooth', 0.05);
      tone(640, 960, 0.18, 'sine', 0.04, 0.03);
    },
    playMirrorPing: () => tone(1180, 1680, 0.14, 'sine', 0.07),
    playHit: () => tone(180, 72, 0.12, 'square', 0.07),
    playCoilZap: () => {
      tone(880, 260, 0.10, 'sawtooth', 0.06);
      tone(1320, 440, 0.09, 'square', 0.04, 0.04);
    },
    playBridgeCrumble: () => tone(120, 48, 0.28, 'sawtooth', 0.09),
    playGazeCharge: () => tone(140, 420, 0.36, 'sawtooth', 0.06),
    playVictory: () => {
      tone(392, 392, 0.16, 'triangle', 0.07, 0);
      tone(494, 494, 0.16, 'triangle', 0.07, 0.12);
      tone(587, 587, 0.24, 'triangle', 0.08, 0.24);
      tone(784, 784, 0.36, 'sine', 0.08, 0.36);
    },
    playDefeat: () => {
      tone(330, 294, 0.22, 'sawtooth', 0.06, 0);
      tone(247, 165, 0.38, 'sawtooth', 0.07, 0.2);
    },
  };
}
