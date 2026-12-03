// An original, lightweight chiptune; no audio download is required.
const melody = [76, 79, 81, 79, 76, 72, 74, 0, 74, 77, 79, 77, 74, 71, 72, 0,
  72, 76, 79, 84, 81, 79, 76, 0, 77, 76, 74, 71, 72, 0, 79, 0];
const bass = [48, 55, 50, 55, 48, 57, 53, 55];
const stepLength = .19;
const frequency = (note: number) => 440 * 2 ** ((note - 69) / 12);

function browserContext() {
  const browser = window as typeof window & { webkitAudioContext?: typeof AudioContext };
  const Context = browser.AudioContext || browser.webkitAudioContext;
  if (!Context) throw new Error('Audio is unavailable');
  return new Context();
}

export class LunchAudio {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private sources = new Set<OscillatorNode>();
  private timer: ReturnType<typeof setInterval> | null = null;
  private generation = 0;
  private active = false;
  private step = 0;
  private nextNoteAt = 0;

  private createContext: () => AudioContext;

  constructor(createContext: () => AudioContext = browserContext) { this.createContext = createContext; }

  async enable() {
    const generation = ++this.generation;
    try {
      this.context ??= this.createContext();
      const context = this.context;
      this.master ??= context.createGain();
      this.master.disconnect();
      this.master.connect(context.destination);
      // Called directly from the music button's user gesture, including on iOS.
      await context.resume();
      if (generation !== this.generation || context.state !== 'running') return false;
      if (this.active) return true;
      this.active = true;
      this.master.gain.setValueAtTime(.7, context.currentTime);
      this.step = 0;
      this.nextNoteAt = context.currentTime + .025;
      this.schedule();
      this.timer = setInterval(() => this.schedule(), 100);
      return true;
    } catch {
      if (generation === this.generation) this.mute();
      return false;
    }
  }

  private schedule() {
    const context = this.context;
    if (!this.active || !context || context.state !== 'running') return;
    if (this.nextNoteAt < context.currentTime) this.nextNoteAt = context.currentTime + .025;
    while (this.nextNoteAt < context.currentTime + .35) {
      const note = melody[this.step % melody.length];
      if (note) this.note(frequency(note), .14, this.nextNoteAt, 'square', .025);
      if (this.step % 4 === 0) this.note(frequency(bass[(this.step / 4) % bass.length]), .5, this.nextNoteAt, 'triangle', .055);
      this.step++;
      this.nextNoteAt += stepLength;
    }
  }

  private note(pitch: number, length: number, start: number, type: OscillatorType, volume: number) {
    if (!this.active || !this.context || !this.master) return;
    const oscillator = this.context.createOscillator(), gain = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.value = pitch;
    gain.gain.setValueAtTime(.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + .008);
    gain.gain.exponentialRampToValueAtTime(.0001, start + length);
    oscillator.connect(gain); gain.connect(this.master);
    this.sources.add(oscillator);
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); this.sources.delete(oscillator); };
    oscillator.start(start); oscillator.stop(start + length + .01);
  }

  tone(pitch: number, length = .07, delay = 0) {
    if (this.context?.state === 'running') this.note(pitch, length, this.context.currentTime + delay, 'square', .035);
  }

  mute() {
    this.generation++;
    this.active = false;
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    if (this.context) this.master?.gain.setValueAtTime(0, this.context.currentTime);
    for (const source of this.sources) source.stop();
    this.sources.clear();
    // A pending resume must not be followed by audible queued notes.
    if (this.context?.state === 'running') void this.context.suspend().catch(() => {});
  }

  close() {
    this.mute();
    if (this.context && this.context.state !== 'closed') void this.context.close().catch(() => {});
  }
}
