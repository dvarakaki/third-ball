import type { StrokeType } from '../sim/strokes';

/** Todo o som é sintetizado: sem arquivos, sem licenças. */
export class Sound {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private noise!: AudioBuffer;
  private clap!: AudioBuffer;
  private crowd!: GainNode;
  volume = 0.7;

  /** Navegadores só liberam áudio após um gesto do usuário. */
  unlock(): void {
    if (this.ctx) { void this.ctx.resume(); return; }
    const c = (this.ctx = new AudioContext());
    this.master = c.createGain();
    this.master.gain.value = this.volume;
    const comp = c.createDynamicsCompressor();
    this.master.connect(comp).connect(c.destination);
    const sr = c.sampleRate;
    this.noise = c.createBuffer(1, sr * 2, sr);
    const n = this.noise.getChannelData(0);
    for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
    // Aplauso: milhares de estalos curtos e aleatórios
    this.clap = c.createBuffer(2, sr * 3, sr);
    for (let ch = 0; ch < 2; ch++) {
      const d = this.clap.getChannelData(ch);
      for (let k = 0; k < 900; k++) {
        const at = Math.floor(Math.random() * (d.length - 900)), g = 0.04 + Math.random() * 0.11, tau = 60 + Math.random() * 160;
        for (let i = 0; i < 900; i++) d[at + i] += (Math.random() * 2 - 1) * g * Math.exp(-i / tau);
      }
    }
    const src = c.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const f = c.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = 0.6;
    this.crowd = c.createGain();
    this.crowd.gain.value = 0.018;
    src.connect(f).connect(this.crowd).connect(this.master);
    src.start();
  }

  setVolume(v: number): void {
    this.volume = v;
    if (this.ctx) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.02);
  }

  private tone(freq: number, dur: number, gain: number, pan: number, type: OscillatorType = 'sine', drop = 0.8): void {
    const c = this.ctx;
    if (!c) return;
    const t = c.currentTime, o = c.createOscillator(), g = c.createGain(), p = c.createStereoPanner();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(freq * drop, t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    p.pan.value = pan;
    o.connect(g).connect(p).connect(this.master);
    o.start(t);
    o.stop(t + dur);
  }
  private burst(freq: number, q: number, dur: number, gain: number, pan: number): void {
    const c = this.ctx;
    if (!c) return;
    const t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner();
    s.buffer = this.noise;
    f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    p.pan.value = pan;
    s.connect(f).connect(g).connect(p).connect(this.master);
    s.start(t, Math.random());
    s.stop(t + dur);
  }

  hit(stroke: StrokeType, speed: number, x: number): void {
    const v = Math.min(1, 0.35 + speed / 22), pan = Math.max(-0.7, Math.min(0.7, x * 0.6));
    const f = stroke === 'flat' ? 1050 : stroke === 'topspin' ? 820 : 640;
    this.tone(f, 0.05, 0.5 * v, pan, 'triangle', 0.7);
    this.tone(f * 0.42, 0.07, 0.35 * v, pan);
    this.burst(stroke === 'backspin' ? 2600 : 1900, 0.9, stroke === 'flat' ? 0.03 : 0.06, 0.5 * v, pan);
  }
  table(speed: number, x: number): void {
    const v = Math.min(1, 0.2 + speed / 5);
    this.tone(1480, 0.045, 0.32 * v, x * 0.6, 'sine', 0.92);
    this.tone(610, 0.06, 0.3 * v, x * 0.6);
    this.burst(3200, 1.2, 0.015, 0.25 * v, x * 0.6);
  }
  net(): void { this.burst(520, 0.8, 0.14, 0.6, 0); }
  floor(speed: number, x: number): void { this.tone(760, 0.04, Math.min(0.25, speed * 0.05), Math.max(-0.8, Math.min(0.8, x * 0.4)), 'sine', 0.85); }
  whoosh(): void { this.burst(900, 0.7, 0.16, 0.12, 0); }
  ui(): void { this.tone(980, 0.05, 0.12, 0, 'triangle', 1.1); }

  applause(level: number): void {
    const c = this.ctx;
    if (!c) return;
    const t = c.currentTime, s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter();
    s.buffer = this.clap;
    f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 0.5;
    const d = 1 + level * 1.7;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.5 * level, t + 0.18);
    g.gain.linearRampToValueAtTime(0, t + d);
    s.connect(f).connect(g).connect(this.master);
    s.start(t);
    s.stop(t + d);
    this.crowd.gain.cancelScheduledValues(t);
    this.crowd.gain.setTargetAtTime(0.018 + 0.1 * level, t, 0.12);
    this.crowd.gain.setTargetAtTime(0.018, t + 0.8, 0.7);
  }
}
