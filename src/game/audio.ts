const NOTE_FREQ: Record<string, number> = {
  C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, B3: 246.94,
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0,
};

const BGM_CHORDS: Array<{ bass: string; notes: string[] }> = [
  { bass: 'C3', notes: ['E4', 'G4', 'B4'] },  // Cmaj7
  { bass: 'G3', notes: ['D4', 'G4', 'B4'] },  // G
  { bass: 'A3', notes: ['C4', 'E4', 'G4'] },  // Am7
  { bass: 'F3', notes: ['C4', 'E4', 'A4'] },  // Fmaj7
  { bass: 'C3', notes: ['E4', 'G4', 'C5'] },  // C
  { bass: 'E3', notes: ['D4', 'G4', 'B4'] },  // Em7
  { bass: 'F3', notes: ['C4', 'F4', 'A4'] },  // F
  { bass: 'G3', notes: ['D4', 'F4', 'B4'] },  // G7
];

// 8 bars × 8 eighth-notes = 64 steps (cheerful relaxing pantry marimba/kalimba motif)
const BGM_MELODY: Array<string | null> = [
  // Bar 1 (Cmaj7)
  'E5', null, 'G5', 'E5', 'D5', null, 'C5', null,
  // Bar 2 (G)
  'D5', null, 'G5', 'D5', 'B4', null, 'D5', null,
  // Bar 3 (Am7)
  'E5', null, 'C5', 'E5', 'A5', null, 'G5', 'E5',
  // Bar 4 (Fmaj7)
  'C5', null, 'A4', 'C5', 'E5', null, 'D5', null,
  // Bar 5 (C)
  'G5', null, 'E5', 'C5', 'D5', 'E5', 'G5', null,
  // Bar 6 (Em7)
  'E5', null, 'B4', 'D5', 'G5', null, 'E5', null,
  // Bar 7 (F)
  'F5', null, 'C5', 'F5', 'A5', null, 'G5', 'F5',
  // Bar 8 (G7)
  'E5', null, 'D5', 'C5', 'D5', null, null, null,
];

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private bgmMuted = false;
  private bgmGain: GainNode | null = null;
  private bgmFilter: BiquadFilterNode | null = null;
  private bgmComp: DynamicsCompressorNode | null = null;
  private bgmTimer: number | null = null;
  private bgmRunning = false;
  private bgmStep = 0;
  private nextStepTime = 0;
  private onVisibilityBound: () => void;

  private static readonly BGM_VOLUME = 0.58;
  private static readonly BGM_DUCK_VOLUME = 0.2;

  constructor(initialMuted = false, initialBgmMuted = false) {
    this.muted = initialMuted;
    this.bgmMuted = initialBgmMuted;
    this.onVisibilityBound = this.handleVisibility.bind(this);
    document.addEventListener('visibilitychange', this.onVisibilityBound);
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(val: boolean): void {
    this.muted = val;
  }

  public isBgmMuted(): boolean {
    return this.bgmMuted;
  }

  public setBgmMuted(val: boolean): void {
    this.bgmMuted = val;
    this.updateBgmGain();
    if (!val) {
      this.unlock();
      this.startBgm();
    }
  }

  public setBgmPausedDuck(paused: boolean): void {
    if (!this.bgmGain || !this.ctx) return;
    const target = this.bgmMuted
      ? 0
      : paused
      ? SoundEngine.BGM_DUCK_VOLUME
      : SoundEngine.BGM_VOLUME;
    this.bgmGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.12);
  }

  private updateBgmGain(): void {
    if (!this.bgmGain || !this.ctx) return;
    const target = this.bgmMuted ? 0 : SoundEngine.BGM_VOLUME;
    this.bgmGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
  }

  private ensureContext(): AudioContext | null {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (!this.ctx) return null;

    if (!this.bgmGain) {
      this.bgmFilter = this.ctx.createBiquadFilter();
      this.bgmFilter.type = 'lowpass';
      this.bgmFilter.frequency.value = 2800;
      this.bgmFilter.Q.value = 0.7;

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = this.bgmMuted ? 0 : SoundEngine.BGM_VOLUME;

      // Soft limiter so higher BGM level stays warm and clip-free on mobile speakers
      this.bgmComp = this.ctx.createDynamicsCompressor();
      this.bgmComp.threshold.value = -14;
      this.bgmComp.knee.value = 12;
      this.bgmComp.ratio.value = 4;
      this.bgmComp.attack.value = 0.01;
      this.bgmComp.release.value = 0.15;

      this.bgmFilter.connect(this.bgmGain);
      this.bgmGain.connect(this.bgmComp);
      this.bgmComp.connect(this.ctx.destination);
    }

    return this.ctx;
  }

  public unlock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    if (!this.bgmMuted && !this.bgmRunning) {
      this.startBgm();
    }
  }

  private getContext(): AudioContext | null {
    if (this.muted) return null;
    const ctx = this.ensureContext();
    if (!ctx) return null;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    if (ctx.state !== 'running') return null;
    return ctx;
  }

  public startBgm(): void {
    if (this.bgmRunning) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.bgmRunning = true;
    this.nextStepTime = ctx.currentTime + 0.08;
    this.bgmTimer = window.setInterval(() => this.schedulerTick(), 65);
  }

  public stopBgm(): void {
    this.bgmRunning = false;
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  private handleVisibility(): void {
    if (!this.ctx) return;
    if (document.hidden) {
      this.ctx.suspend().catch(() => {});
    } else {
      this.ctx.resume().catch(() => {});
      if (this.bgmRunning) {
        this.nextStepTime = this.ctx.currentTime + 0.1;
      }
    }
  }

  private schedulerTick(): void {
    if (!this.ctx || !this.bgmRunning || this.bgmMuted || this.ctx.state !== 'running') return;
    const stepDur = 60 / 108 / 2; // 108 BPM eighth notes (~0.277s)
    const lookAhead = 0.24;

    // Catch up cleanly if tab was throttled
    if (this.nextStepTime < this.ctx.currentTime - 0.15) {
      this.nextStepTime = this.ctx.currentTime + 0.05;
    }

    while (this.nextStepTime < this.ctx.currentTime + lookAhead) {
      this.scheduleBgmStep(this.bgmStep, this.nextStepTime, stepDur);
      this.nextStepTime += stepDur;
      this.bgmStep = (this.bgmStep + 1) % BGM_MELODY.length;
    }
  }

  private scheduleBgmStep(step: number, time: number, stepDur: number): void {
    const ctx = this.ctx;
    const dest = this.bgmFilter;
    if (!ctx || !dest) return;

    const bar = Math.floor(step / 8);
    const beatInBar = step % 8;
    const chord = BGM_CHORDS[bar % BGM_CHORDS.length];

    // 1. Cozy warm electric-piano chord pad on beat 1 of each bar
    if (beatInBar === 0) {
      chord.notes.forEach((n, idx) => {
        const freq = NOTE_FREQ[n];
        if (!freq) return;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, time + idx * 0.015);
        gain.gain.setValueAtTime(0.0001, time + idx * 0.015);
        gain.gain.linearRampToValueAtTime(0.095, time + 0.14 + idx * 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, time + stepDur * 7.6);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(time + idx * 0.015);
        osc.stop(time + stepDur * 7.8);
      });
    }

    // 2. Soft warm pizzicato bass on beats 1 and 3 (steps 0 and 4)
    if (beatInBar === 0 || beatInBar === 4) {
      const baseFreq = NOTE_FREQ[chord.bass];
      if (baseFreq) {
        const freq = beatInBar === 4 ? baseFreq * 1.5 : baseFreq;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, time);
        gain.gain.setValueAtTime(0.0001, time);
        gain.gain.linearRampToValueAtTime(0.22, time + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0001, time + stepDur * 2.8);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(time);
        osc.stop(time + stepDur * 3);
      }
    }

    // 3. Cheerful wooden kalimba / marimba melody
    const melNote = BGM_MELODY[step];
    if (melNote) {
      const freq = NOTE_FREQ[melNote];
      if (freq) {
        const osc = ctx.createOscillator();
        const over = ctx.createOscillator();
        const gain = ctx.createGain();
        const overGain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, time);
        over.type = 'triangle';
        over.frequency.setValueAtTime(freq * 2, time);

        // Crisp joyful pluck envelope
        gain.gain.setValueAtTime(0.0001, time);
        gain.gain.linearRampToValueAtTime(0.22, time + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, time + stepDur * 1.85);

        overGain.gain.setValueAtTime(0.0001, time);
        overGain.gain.linearRampToValueAtTime(0.05, time + 0.008);
        overGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.11);

        osc.connect(gain);
        over.connect(overGain);
        overGain.connect(gain);
        gain.connect(dest);

        osc.start(time);
        over.start(time);
        osc.stop(time + stepDur * 2);
        over.stop(time + 0.14);
      }
    }

    // 4. Tiny light shaker tick on off-beats for cheerful sunny bounce
    if (beatInBar === 2 || beatInBar === 6) {
      const len = Math.floor(ctx.sampleRate * 0.035);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 4200;
      const sg = ctx.createGain();
      sg.gain.setValueAtTime(0.04, time);
      sg.gain.exponentialRampToValueAtTime(0.0001, time + 0.035);
      src.connect(hp);
      hp.connect(sg);
      sg.connect(dest);
      src.start(time);
    }
  }

  private tone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private noiseBurst(duration: number, volume: number, filterFreq: number, delay = 0): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = 1.6;

    const gain = ctx.createGain();
    const now = ctx.currentTime + delay;
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start(now);
  }

  public playPickup(): void {
    this.unlock();
    this.tone(240, 380, 0.09, 'triangle', 0.14);
  }

  public playPlace(): void {
    this.tone(210, 110, 0.09, 'sine', 0.18);
    this.noiseBurst(0.04, 0.06, 950);
  }

  public playCancel(): void {
    this.tone(190, 130, 0.11, 'triangle', 0.1);
  }

  public playMatch(combo: number): void {
    const boost = Math.min(combo - 1, 6);
    const base = 523.25 * Math.pow(1.06, boost);
    this.noiseBurst(0.14, 0.16, 2600, 0.02);
    this.noiseBurst(0.1, 0.1, 4200, 0.05);
    this.tone(base, base * 1.25, 0.16, 'triangle', 0.16, 0);
    this.tone(base * 1.25, base * 1.5, 0.2, 'sine', 0.15, 0.07);
    this.tone(base * 1.5, base * 2, 0.26, 'sine', 0.14, 0.13);
  }

  public playLayerSlide(): void {
    this.tone(160, 260, 0.14, 'sine', 0.08, 0.04);
    this.noiseBurst(0.1, 0.05, 650, 0.03);
  }

  public playHammer(): void {
    this.tone(180, 58, 0.2, 'sawtooth', 0.16);
    this.noiseBurst(0.18, 0.22, 1400, 0.02);
    this.tone(660, 990, 0.22, 'triangle', 0.12, 0.08);
  }

  public playShuffle(): void {
    for (let i = 0; i < 4; i++) {
      this.tone(300 + i * 95, 420 + i * 95, 0.07, 'triangle', 0.1, i * 0.055);
    }
  }

  public playMagic(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.tone(n, n * 1.02, 0.22, 'sine', 0.13, idx * 0.06);
    });
    this.noiseBurst(0.18, 0.1, 3800, 0.14);
  }

  public playVictory(): void {
    const melody = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    melody.forEach((n, i) => {
      this.tone(n, n, i === melody.length - 1 ? 0.55 : 0.18, 'triangle', 0.16, i * 0.09);
    });
  }

  public playGameOver(): void {
    this.tone(340, 260, 0.22, 'triangle', 0.14, 0);
    this.tone(260, 180, 0.34, 'triangle', 0.14, 0.18);
  }

  public playButton(): void {
    this.unlock();
    this.tone(420, 560, 0.06, 'sine', 0.1);
  }

  public dispose(): void {
    this.stopBgm();
    document.removeEventListener('visibilitychange', this.onVisibilityBound);
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.bgmGain = null;
    this.bgmFilter = null;
    this.bgmComp = null;
  }
}
