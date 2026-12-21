/**
 * Tiny Web Audio cues for starting / pausing the timer.
 * Synthesised so there are no audio assets to ship.
 */
class UiSounds {
  private ctx: AudioContext | null = null;

  private ensure(): AudioContext {
    if (!this.ctx) {
      const Ctor: typeof AudioContext =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new Ctor();
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
    return this.ctx;
  }

  private note(
    ctx: AudioContext,
    freq: number,
    start: number,
    dur: number,
    peak: number,
    type: OscillatorType = "sine",
  ) {
    const t0 = ctx.currentTime + start;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  private cue(notes: [number, number, number][], volume: number) {
    const v = Math.min(1, Math.max(0, volume));
    if (v <= 0.001) return;
    try {
      const ctx = this.ensure();
      const peak = 0.16 * v;
      for (const [freq, start, dur] of notes) {
        this.note(ctx, freq, start, dur, peak);
        this.note(ctx, freq * 2, start, dur * 0.55, peak * 0.18);
      }
    } catch {
      /* audio unavailable — stay silent */
    }
  }

  /** Soft rising two-note chime when the timer starts. */
  start(volume = 0.7) {
    this.cue(
      [
        [523.25, 0, 0.16],
        [783.99, 0.085, 0.24],
      ],
      volume,
    );
  }

  /** Gentle falling two-note tone when the timer pauses. */
  pause(volume = 0.7) {
    this.cue(
      [
        [659.25, 0, 0.14],
        [440, 0.075, 0.22],
      ],
      volume,
    );
  }
}

export const uiSounds = new UiSounds();
