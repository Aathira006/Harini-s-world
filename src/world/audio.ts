/**
 * Pure Web Audio API dreamy emotional piano + soft pad + ambient nature soundscape.
 * Original gentle ballad inspired by warm, nostalgic evening atmosphere (zero external files or copyright issues).
 * Safely begins only after first user interaction and handles mute smoothly.
 */

export class KingdomAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private riverGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private ambientTimer: number | null = null;
  private isMuted = false;
  private isStarted = false;
  private isNight = false;
  private chordStep = 0;

  // Dreamy romantic progression: Fmaj7 -> Cmaj7 -> Dm7 -> Bbmaj7 (soft nostalgic ballad warmth)
  private readonly chords: number[][] = [
    [174.61, 220.0, 261.63, 329.63, 440.0, 523.25], // Fmaj7
    [130.81, 196.0, 246.94, 329.63, 392.0, 493.88], // Cmaj7
    [146.83, 220.0, 261.63, 349.23, 440.0, 523.25], // Dm7
    [116.54, 174.61, 220.0, 293.66, 349.23, 440.0], // Bbmaj7
  ];

  private readonly melodyNotes: number[][] = [
    [659.25, 587.33, 523.25, 440.0],
    [587.33, 523.25, 493.88, 392.0],
    [523.25, 440.0, 392.0, 349.23],
    [440.0, 392.0, 349.23, 293.66],
  ];

  public start(): void {
    if (this.isStarted) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }

    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : 0.48, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);

      this.setupNatureBeds();
      this.startMusicLoop();
      this.startAmbientDetails();
      this.isStarted = true;
    } catch {
      // Silently ignore audio blocks in restrictive environments
    }
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.linearRampToValueAtTime(muted ? 0 : 0.48, now + 0.35);
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  public updateEnvironment(riverProximity: number, isNight: boolean): void {
    this.isNight = isNight;
    if (!this.ctx || !this.riverGain) return;
    const now = this.ctx.currentTime;
    const target = 0.015 + Math.max(0, Math.min(1, riverProximity)) * 0.14;
    this.riverGain.gain.setTargetAtTime(target, now, 0.5);
  }

  public playFootstep(onStone: boolean): void {
    if (!this.ctx || !this.masterGain || this.isMuted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(onStone ? 165 + Math.random() * 25 : 92 + Math.random() * 14, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.065);
    gain.gain.setValueAtTime(0.032, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playChime(type: 'soft' | 'discovery' | 'letter' = 'soft'): void {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    const now = this.ctx.currentTime;
    const freqs =
      type === 'letter'
        ? [523.25, 659.25, 783.99, 1046.5]
        : type === 'discovery'
          ? [587.33, 739.99, 880.0]
          : [659.25, 880.0];

    freqs.forEach((f, idx) => {
      const t = now + idx * 0.095;
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.085 / (idx * 0.35 + 1), t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.8);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 1.9);
    });
  }

  private setupNatureBeds(): void {
    if (!this.ctx || !this.masterGain) return;
    // Soft noise buffer for wind & river
    const bufLen = this.ctx.sampleRate * 3;
    const noiseBuf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufLen; i++) {
      const white = Math.random() * 2 - 1;
      // Warm pink-brown smoothing
      data[i] = (lastOut + 0.03 * white) / 1.03;
      lastOut = data[i];
      data[i] *= 2.8;
    }

    // Gentle wind rustle
    const windSrc = this.ctx.createBufferSource();
    windSrc.buffer = noiseBuf;
    windSrc.loop = true;
    const windFilter = this.ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 420;
    windFilter.Q.value = 0.7;
    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.038;
    windSrc.connect(windFilter);
    windFilter.connect(this.windGain);
    this.windGain.connect(this.masterGain);
    windSrc.start();

    // Flowing river / waterfall bed
    const riverSrc = this.ctx.createBufferSource();
    riverSrc.buffer = noiseBuf;
    riverSrc.loop = true;
    const riverFilter = this.ctx.createBiquadFilter();
    riverFilter.type = 'lowpass';
    riverFilter.frequency.value = 680;
    this.riverGain = this.ctx.createGain();
    this.riverGain.gain.value = 0.025;
    riverSrc.connect(riverFilter);
    riverFilter.connect(this.riverGain);
    this.riverGain.connect(this.masterGain);
    riverSrc.start();
  }

  private playPianoNote(freq: number, startTime: number, duration: number, velocity: number): void {
    if (!this.ctx || !this.masterGain) return;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    // Warm felt-piano timbre (soft sine fundamental + quiet warm harmonic triangle)
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, startTime);
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2.0, startTime);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400, startTime);
    filter.frequency.exponentialRampToValueAtTime(420, startTime + duration);

    const g2 = this.ctx.createGain();
    g2.gain.value = 0.14;

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(velocity, startTime + 0.045);
    gain.gain.exponentialRampToValueAtTime(velocity * 0.35, startTime + duration * 0.45);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc1.connect(filter);
    osc2.connect(g2);
    g2.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc1.start(startTime);
    osc2.start(startTime);
    osc1.stop(startTime + duration + 0.1);
    osc2.stop(startTime + duration + 0.1);
  }

  private startMusicLoop(): void {
    const playBar = () => {
      if (!this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime + 0.05;
      const chord = this.chords[this.chordStep % this.chords.length];
      const melody = this.melodyNotes[this.chordStep % this.melodyNotes.length];

      // Soft rolling warm left-hand felt piano arpeggio
      chord.slice(0, 4).forEach((f, i) => {
        this.playPianoNote(f, now + i * 0.58, 4.4, i === 0 ? 0.085 : 0.055);
      });

      // Gentle nostalgic high melody notes
      melody.forEach((f, i) => {
        if ((this.chordStep + i) % 3 !== 0 || i === 0) {
          this.playPianoNote(f, now + 0.9 + i * 1.15, 2.8, 0.048);
        }
      });

      this.chordStep++;
    };

    playBar();
    this.musicTimer = window.setInterval(playBar, 5200);
  }

  private startAmbientDetails(): void {
    const schedule = () => {
      if (!this.ctx || this.ctx.state !== 'running' || this.isMuted) return;
      const now = this.ctx.currentTime;
      if (this.isNight) {
        // Serene delicate nighttime cricket pulse
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(3400 + Math.random() * 400, now);
        gain.gain.setValueAtTime(0.0001, now);
        for (let k = 0; k < 3; k++) {
          const t = now + k * 0.08;
          gain.gain.linearRampToValueAtTime(0.008, t + 0.02);
          gain.gain.linearRampToValueAtTime(0.0001, t + 0.06);
        }
        osc.connect(gain);
        gain.connect(this.masterGain!);
        osc.start(now);
        osc.stop(now + 0.35);
      } else {
        // Distant sunlit morning songbird chirp
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const base = 1850 + Math.random() * 600;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(base, now);
        osc.frequency.exponentialRampToValueAtTime(base * 1.38, now + 0.11);
        osc.frequency.exponentialRampToValueAtTime(base * 1.05, now + 0.24);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.016, now + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
        osc.connect(gain);
        gain.connect(this.masterGain!);
        osc.start(now);
        osc.stop(now + 0.32);
      }
    };
    this.ambientTimer = window.setInterval(schedule, 4600);
  }

  public dispose(): void {
    if (this.musicTimer !== null) clearInterval(this.musicTimer);
    if (this.ambientTimer !== null) clearInterval(this.ambientTimer);
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.isStarted = false;
  }
}
