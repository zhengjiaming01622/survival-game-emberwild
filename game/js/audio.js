// Synthesized sound effects with WebAudio — no external audio files.
export function createAudio() {
  return {
    ctx: null,
    muted: false,
    ensure() {
      if (!this.ctx) {
        try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { /* no audio */ }
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    },
    tone(freq, dur, type = 'sine', vol = 0.12, slideTo = null, delay = 0) {
      if (!this.ctx || this.muted) return;
      const t0 = this.ctx.currentTime + delay;
      const o = this.ctx.createOscillator(), gn = this.ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t0);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
      gn.gain.setValueAtTime(vol, t0);
      gn.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      o.connect(gn);
      gn.connect(this.ctx.destination);
      o.start(t0);
      o.stop(t0 + dur + 0.02);
    },
    play(name) {
      if (!this.ctx || this.muted) return;
      switch (name) {
        case 'gather': this.tone(620, 0.09, 'triangle', 0.12); this.tone(880, 0.12, 'triangle', 0.1, null, 0.07); break;
        case 'eat': this.tone(500, 0.08, 'sine', 0.14); this.tone(760, 0.1, 'sine', 0.12, null, 0.08); break;
        case 'hurt': this.tone(170, 0.25, 'sawtooth', 0.16, 90); break;
        case 'build': this.tone(210, 0.12, 'square', 0.1, 120); this.tone(320, 0.08, 'triangle', 0.08, null, 0.05); break;
        case 'howl': this.tone(880, 1.1, 'sine', 0.07, 420); break;
        case 'deny': this.tone(140, 0.15, 'square', 0.08); break;
        case 'click': this.tone(700, 0.05, 'sine', 0.08); break;
        case 'dawn': this.tone(523, 0.18, 'sine', 0.1); this.tone(659, 0.18, 'sine', 0.1, null, 0.15); this.tone(784, 0.3, 'sine', 0.1, null, 0.3); break;
        default: break;
      }
    },
  };
}
