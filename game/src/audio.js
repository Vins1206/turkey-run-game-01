// Gobble Getaway — all sound is synthesized live with WebAudio.
// One clear job: gobbles, thuds, alarms, sizzles and jingles, with no audio
// files at all, so the game stays offline and self-contained.
export class SoundBank {
  constructor() {
    this.context = null;
    this.muted = false;
    this.master = null;
    this.musicTimer = null;
    this.musicStep = 0;
  }

  ensure() {
    if (this.context) {
      if (this.context.state === 'suspended') this.context.resume();
      return;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    this.context = new AudioContext();
    this.master = this.context.createGain();
    this.master.gain.value = 0.22;
    this.master.connect(this.context.destination);
    this.startMusic();
  }

  // A tiny synthesized music loop: a walking bass line under a sparse
  // folk melody, scheduled step by step. It plays through tone(), so the
  // mute key silences it with everything else.
  startMusic() {
    if (this.musicTimer || !this.context) return;
    const bass = [131, 0, 98, 0, 110, 0, 98, 0, 87, 0, 98, 0, 131, 0, 147, 0];
    const melody = [523, 0, 659, 0, 784, 659, 523, 0, 587, 0, 659, 0, 523, 0, 0, 0];
    this.musicTimer = setInterval(() => {
      if (!this.context || this.muted) return;
      const step = this.musicStep % 16;
      this.musicStep += 1;
      if (bass[step]) this.tone(bass[step], 0.2, 'triangle', null, 0, 0.32);
      if (melody[step]) this.tone(melody[step], 0.18, 'triangle', null, 0, 0.2);
    }, 220);
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(freq, dur, type, slideTo, when, vol) {
    if (!this.context || this.muted) return;
    const start = this.context.currentTime + (when || 0);
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), start + dur);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.9 * (vol || 1), start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(start);
    osc.stop(start + dur + 0.05);
  }

  noise(dur, when) {
    if (!this.context || this.muted) return;
    const start = this.context.currentTime + (when || 0);
    const size = Math.floor(this.context.sampleRate * dur);
    const buffer = this.context.createBuffer(1, size, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < size; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / size);
    const source = this.context.createBufferSource();
    const gain = this.context.createGain();
    gain.gain.value = 0.5;
    source.buffer = buffer;
    source.connect(gain);
    gain.connect(this.master);
    source.start(start);
  }

  // The turkey's own voice: two quick descending gobbles.
  gobble() {
    this.tone(320, 0.09, 'square', 180);
    this.tone(280, 0.11, 'square', 150, 0.09);
  }

  flap() {
    this.noise(0.12);
  }

  pickup() {
    this.tone(660, 0.08, 'triangle', 880);
    this.tone(990, 0.12, 'triangle', 1320, 0.07);
  }

  feather() {
    this.tone(523, 0.1, 'triangle');
    this.tone(659, 0.1, 'triangle', null, 0.09);
    this.tone(784, 0.16, 'triangle', null, 0.18);
  }

  thud() {
    this.tone(140, 0.18, 'sine', 55);
    this.noise(0.1);
  }

  knifeWhoosh() {
    this.noise(0.22);
    this.tone(900, 0.2, 'sawtooth', 240);
  }

  farmerShout() {
    this.tone(180, 0.14, 'sawtooth', 120);
    this.tone(160, 0.16, 'sawtooth', 100, 0.13);
  }

  ovenSizzle() {
    this.noise(0.4);
    this.tone(1200, 0.3, 'sawtooth', 900);
  }

  alarm() {
    this.tone(740, 0.12, 'square', 740);
    this.tone(988, 0.12, 'square', 988, 0.13);
  }

  winJingle() {
    const notes = [523, 659, 784, 1047, 784, 1047];
    notes.forEach((note, i) => this.tone(note, 0.16, 'triangle', null, i * 0.13));
  }

  loseJingle() {
    const notes = [392, 330, 262, 196];
    notes.forEach((note, i) => this.tone(note, 0.22, 'triangle', null, i * 0.18));
  }
}
