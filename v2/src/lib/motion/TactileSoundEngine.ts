/**
 * Zero-dependency Web Audio API tactile micro-interaction synthesizer.
 *
 * - SSR-safe: never touches `window` or `AudioContext` at module import time.
 * - Lazy AudioContext creation on user interaction.
 * - Muted by default (`enabled = false`).
 * - Completely fault-tolerant: never throws if AudioContext is unavailable or blocked.
 */

type AudioContextConstructor = typeof AudioContext;

function getAudioContextConstructor(): AudioContextConstructor | null {
  if (typeof window === "undefined") return null;
  const win = window as Window & {
    AudioContext?: AudioContextConstructor;
    webkitAudioContext?: AudioContextConstructor;
  };
  return win.AudioContext ?? win.webkitAudioContext ?? null;
}

export class TactileSoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = false;
  private noiseBuffer: AudioBuffer | null = null;
  private lastHoverAt = 0;

  /**
   * Enable or mute tactile audio feedback.
   * Muted by default until explicitly enabled.
   */
  public setEnabled(enabled: boolean): void {
    this.enabled = Boolean(enabled);
    if (this.enabled) {
      this.ensureContext();
    }
  }

  /**
   * Returns whether tactile audio feedback is currently enabled.
   */
  public isEnabled(): boolean {
    return this.enabled;
  }

  /**
   * Lazily initializes and resumes the Web Audio context.
   * Returns null if running on the server or blocked by the browser.
   */
  private ensureContext(): AudioContext | null {
    if (!this.enabled) return null;
    try {
      if (!this.ctx) {
        const Ctor = getAudioContextConstructor();
        if (!Ctor) return null;
        this.ctx = new Ctor();
      }
      if (this.ctx.state === "suspended") {
        void this.ctx.resume().catch(() => {
          // Silently ignore autoplay policy rejections until next user gesture.
        });
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer | null {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    try {
      const length = Math.floor(ctx.sampleRate * 0.35);
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
      return buffer;
    } catch {
      return null;
    }
  }

  /**
   * Ultra-soft 12ms filtered tick for hover micro-interactions.
   */
  public playHover(): void {
    if (!this.enabled) return;
    const nowMs = typeof performance !== "undefined" ? performance.now() : Date.now();
    if (nowMs - this.lastHoverAt < 28) return;
    this.lastHoverAt = nowMs;

    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const duration = 0.012;

      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(1420, now);
      osc.frequency.exponentialRampToValueAtTime(760, now + duration);

      filter.type = "bandpass";
      filter.frequency.setValueAtTime(1250, now);
      filter.Q.setValueAtTime(1.6, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.022, now + 0.002);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + duration + 0.002);
    } catch {
      // Never throw on audio scheduling errors.
    }
  }

  /**
   * Crisp subtle tactile snap for clicks, toggles, and selections.
   */
  public playClick(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;

      // Short pitched woody transient
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.028);

      oscGain.gain.setValueAtTime(0.0001, now);
      oscGain.gain.linearRampToValueAtTime(0.065, now + 0.002);
      oscGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);

      osc.connect(oscGain);
      oscGain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.034);

      // Subtle crisp high-frequency micro-snap
      const noiseBuf = this.getNoiseBuffer(ctx);
      if (noiseBuf) {
        const noise = ctx.createBufferSource();
        noise.buffer = noiseBuf;

        const filter = ctx.createBiquadFilter();
        filter.type = "highpass";
        filter.frequency.setValueAtTime(2200, now);

        const noiseGain = ctx.createGain();
        noiseGain.gain.setValueAtTime(0.0001, now);
        noiseGain.gain.linearRampToValueAtTime(0.032, now + 0.0015);
        noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.014);

        noise.connect(filter);
        filter.connect(noiseGain);
        noiseGain.connect(ctx.destination);

        noise.start(now);
        noise.stop(now + 0.016);
      }
    } catch {
      // Never throw on audio scheduling errors.
    }
  }

  /**
   * Warm harmonic glass bell for confirmations, plugin mounts, and exports.
   */
  public playChime(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const partials = [
        { freq: 587.33, amp: 0.042, decay: 0.42 }, // D5
        { freq: 880.0, amp: 0.026, decay: 0.36 }, // A5
        { freq: 1174.66, amp: 0.014, decay: 0.28 }, // D6
      ];

      for (const partial of partials) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = "sine";
        osc.frequency.setValueAtTime(partial.freq, now);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(partial.amp, now + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + partial.decay);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now);
        osc.stop(now + partial.decay + 0.02);
      }
    } catch {
      // Never throw on audio scheduling errors.
    }
  }

  /**
   * Airy subtle filtered noise sweep for drawer / mode transitions.
   */
  public playWhoosh(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const noiseBuf = this.getNoiseBuffer(ctx);
      if (!noiseBuf) return;

      const source = ctx.createBufferSource();
      source.buffer = noiseBuf;

      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.Q.setValueAtTime(1.1, now);
      filter.frequency.setValueAtTime(340, now);
      filter.frequency.exponentialRampToValueAtTime(1680, now + 0.12);
      filter.frequency.exponentialRampToValueAtTime(480, now + 0.24);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.036, now + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);

      source.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      source.start(now);
      source.stop(now + 0.26);
    } catch {
      // Never throw on audio scheduling errors.
    }
  }
}

/** Shared singleton tactile sound engine instance (muted by default). */
export const tactileSound = new TactileSoundEngine();

/** Convenience accessor for the shared tactile sound engine singleton. */
export function getTactileSoundEngine(): TactileSoundEngine {
  return tactileSound;
}
