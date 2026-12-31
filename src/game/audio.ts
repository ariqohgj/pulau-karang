/**
 * Cozy Web Audio synthesizer — zero external audio files needed.
 * Generates tactile farming SFX plus an optional gentle island kalimba + ocean breeze loop.
 */
export class CozyAudio {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private ambientTimer: number | null = null;
  private waveNode: GainNode | null = null;
  private waveSource: AudioBufferSourceNode | null = null;
  private chordStep = 0;

  isEnabled(): boolean {
    return this.enabled;
  }

  unlock(): void {
    if (!this.enabled) return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    if (!this.ambientTimer) {
      this.startAmbient();
    }
  }

  toggle(): boolean {
    this.enabled = !this.enabled;
    if (this.enabled) {
      this.unlock();
      this.playClick();
    } else {
      this.stopAmbient();
      if (this.ctx && this.ctx.state === 'running') {
        void this.ctx.suspend();
      }
    }
    return this.enabled;
  }

  private startAmbient(): void {
    if (!this.ctx || !this.enabled) return;

    // Gentle filtered ocean noise bed
    const sr = this.ctx.sampleRate;
    const len = sr * 3;
    const buf = this.ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      const swell = 0.55 + 0.45 * Math.sin((i / len) * Math.PI * 2);
      data[i] = last * 1.9 * swell;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;

    const gain = this.ctx.createGain();
    gain.gain.value = 0.025;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start();

    this.waveSource = src;
    this.waveNode = gain;

    // Warm tropical pentatonic kalimba arpeggio (C major pentatonic)
    const progressions = [
      [523.25, 659.25, 783.99, 659.25], // C
      [440.0, 523.25, 659.25, 523.25],  // Am
      [349.23, 440.0, 523.25, 587.33],  // F6
      [392.0, 493.88, 587.33, 659.25],  // G6
    ];

    this.ambientTimer = window.setInterval(() => {
      if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
      if (Math.random() < 0.25) return; // gentle pauses so it stays relaxing
      const chord = progressions[Math.floor(this.chordStep / 4) % progressions.length];
      const freq = chord[this.chordStep % 4];
      this.chordStep++;
      this.playTone(freq, 'sine', 0.55, 0.022, freq * 1.003);
      if (this.chordStep % 4 === 1) {
        this.playTone(freq * 0.5, 'triangle', 0.9, 0.015);
      }
    }, 850);
  }

  private stopAmbient(): void {
    if (this.ambientTimer !== null) {
      clearInterval(this.ambientTimer);
      this.ambientTimer = null;
    }
    if (this.waveSource) {
      try {
        this.waveSource.stop();
      } catch {
        // ignore if already stopped
      }
      this.waveSource.disconnect();
      this.waveSource = null;
    }
    if (this.waveNode) {
      this.waveNode.disconnect();
      this.waveNode = null;
    }
  }

  private playTone(
    freq: number,
    type: OscillatorType,
    duration: number,
    volume: number,
    endFreq?: number,
    delay = 0
  ): void {
    if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  private playNoise(duration: number, filterFreq: number, volume: number, q = 1): void {
    if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const count = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, count, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < count; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.Q.value = q;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
  }

  playClick(): void {
    this.playTone(620, 'sine', 0.07, 0.045, 760);
  }

  playTill(): void {
    this.playTone(135, 'triangle', 0.14, 0.09, 68);
    this.playNoise(0.11, 380, 0.08, 0.9);
  }

  playWater(): void {
    this.playNoise(0.24, 1400, 0.065, 1.4);
    this.playTone(540, 'sine', 0.09, 0.03, 760, 0.04);
    this.playTone(680, 'sine', 0.09, 0.025, 920, 0.09);
  }

  playPlant(): void {
    this.playTone(340, 'sine', 0.1, 0.055, 520);
    this.playTone(520, 'triangle', 0.1, 0.035, 660, 0.05);
  }

  playHarvest(): void {
    this.playTone(480, 'triangle', 0.11, 0.065, 640);
    this.playTone(640, 'sine', 0.12, 0.06, 880, 0.06);
    this.playTone(960, 'sine', 0.18, 0.05, 1080, 0.12);
  }

  playRock(): void {
    this.playTone(280, 'square', 0.08, 0.045, 120);
    this.playNoise(0.08, 1900, 0.06, 2);
  }

  playChop(): void {
    this.playTone(190, 'sawtooth', 0.1, 0.05, 95);
    this.playNoise(0.08, 700, 0.07, 1.2);
  }

  playCoin(): void {
    this.playTone(987.77, 'sine', 0.1, 0.055);
    this.playTone(1318.51, 'sine', 0.22, 0.055, undefined, 0.065);
  }

  playSplash(): void {
    this.playNoise(0.28, 950, 0.08, 0.8);
    this.playTone(420, 'sine', 0.16, 0.04, 180);
  }

  playBite(): void {
    this.playTone(880, 'triangle', 0.09, 0.08, 1175);
    this.playTone(1175, 'sine', 0.12, 0.075, 1568, 0.08);
  }

  playError(): void {
    this.playTone(220, 'triangle', 0.13, 0.05, 175);
  }

  playNewDay(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.playTone(n, 'sine', 0.35, 0.05, undefined, i * 0.1);
    });
  }
}
