export type SoundId = "bell" | "chime" | "digital" | "birds" | "woodblock" | "custom";

export interface SoundOption {
  id: SoundId;
  name: string;
  hint: string;
}

export const SOUNDS: SoundOption[] = [
  { id: "bell", name: "Bell", hint: "Warm struck bell, 3 hits" },
  { id: "chime", name: "Chime", hint: "Soft rising arpeggio" },
  { id: "digital", name: "Digital Beep", hint: "Retro 8-bit double beep" },
  { id: "birds", name: "Birds", hint: "Morning chirp sweep" },
  { id: "woodblock", name: "Woodblock", hint: "Dry percussive knock" },
  { id: "custom", name: "Custom file", hint: "Upload .mp3 / .wav / .ogg" },
];

/**
 * AlarmEngine
 * -----------
 * Built-in sounds are synthesised with the Web Audio API so the app ships
 * with zero binary assets (important for a small Electron installer).
 * A custom alarm is played back through an <audio> element so any codec the
 * OS Chromium build supports works (mp3 / wav / ogg / flac / m4a).
 */
class AlarmEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private customAudio: HTMLAudioElement | null = null;
  private customUrl: string | null = null;
  private loopTimer: number | null = null;
  private nodes: AudioScheduledSourceNode[] = [];

  volume = 0.7;
  repeat = 2;

  private ensureCtx(): AudioContext {
    if (!this.ctx) {
      const Ctor: typeof AudioContext =
        window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.volume;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
    return this.ctx;
  }

  setVolume(v: number) {
    this.volume = Math.min(1, Math.max(0, v));
    if (this.master) this.master.gain.value = this.volume;
    if (this.customAudio) this.customAudio.volume = this.volume;
  }

  setCustomUrl(url: string | null) {
    this.customUrl = url;
  }

  stop() {
    if (this.loopTimer !== null) {
      window.clearTimeout(this.loopTimer);
      this.loopTimer = null;
    }
    this.nodes.forEach((n) => {
      try {
        n.stop();
      } catch {
        /* already stopped */
      }
    });
    this.nodes = [];
    if (this.customAudio) {
      this.customAudio.pause();
      this.customAudio.currentTime = 0;
    }
  }

  /* ---------------- primitive voices ---------------- */

  private tone(
    freq: number,
    start: number,
    dur: number,
    type: OscillatorType,
    peak: number,
    detune = 0,
  ) {
    const ctx = this.ensureCtx();
    const t0 = ctx.currentTime + start;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (detune) osc.frequency.exponentialRampToValueAtTime(freq * detune, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(peak, t0 + Math.min(0.02, dur * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(this.master!);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
    this.nodes.push(osc);
  }

  private strike(freq: number, start: number, dur: number, peak: number) {
    // inharmonic partials -> bell-ish
    const partials = [1, 2.02, 2.99, 4.13, 5.42];
    const weights = [1, 0.55, 0.34, 0.18, 0.1];
    partials.forEach((p, i) => this.tone(freq * p, start, dur * (1 - i * 0.12), "sine", peak * weights[i]));
  }

  private noiseBurst(start: number, dur: number, peak: number, hp = 1200) {
    const ctx = this.ensureCtx();
    const t0 = ctx.currentTime + start;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = hp;
    const gain = ctx.createGain();
    gain.gain.value = peak;
    src.connect(filter).connect(gain).connect(this.master!);
    src.start(t0);
    this.nodes.push(src);
  }

  /* ---------------- patterns ---------------- */

  private playPattern(id: SoundId) {
    switch (id) {
      case "bell":
        [0, 0.55, 1.1].forEach((t, i) => this.strike(587.33, t, 1.5, 0.5 * (1 - i * 0.2)));
        break;
      case "chime":
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
          this.tone(f, i * 0.16, 1.1, "sine", 0.34);
          this.tone(f * 2, i * 0.16, 0.6, "sine", 0.09);
        });
        break;
      case "digital":
        [0, 0.22, 0.6, 0.82].forEach((t) => {
          this.tone(1046.5, t, 0.12, "square", 0.24);
          this.tone(1318.5, t + 0.06, 0.1, "square", 0.16);
        });
        break;
      case "birds":
        [0, 0.35, 0.62, 1.05, 1.3].forEach((t, i) => {
          this.tone(1800 + i * 260, t, 0.16, "sine", 0.2, 2.4);
          this.noiseBurst(t, 0.1, 0.05, 2600);
        });
        break;
      case "woodblock":
        [0, 0.3, 0.6].forEach((t) => {
          this.tone(320, t, 0.09, "triangle", 0.5);
          this.noiseBurst(t, 0.07, 0.3, 900);
        });
        break;
      default:
        break;
    }
  }

  /** Fire the alarm once (or repeat N times for built-in sounds). */
  play(id: SoundId, volume = this.volume) {
    this.setVolume(volume);
    this.stop();
    if (id === "custom") {
      if (!this.customUrl) {
        this.playPattern("chime");
        return;
      }
      const audio = new Audio(this.customUrl);
      audio.volume = this.volume;
      this.customAudio = audio;
      void audio.play().catch(() => this.playPattern("chime"));
      return;
    }
    this.playPattern(id);
    const rounds = Math.max(1, this.repeat);
    if (rounds > 1) {
      let played = 1;
      const tick = () => {
        if (played >= rounds) return;
        this.playPattern(id);
        played++;
        this.loopTimer = window.setTimeout(tick, 1800);
      };
      this.loopTimer = window.setTimeout(tick, 1800);
    }
  }

  /** Short preview used by the settings panel. */
  preview(id: SoundId, volume = this.volume) {
    if (id === "custom" && !this.customUrl) {
      this.playPattern("chime");
      return;
    }
    this.play(id, volume);
  }
}

export const alarm = new AlarmEngine();
