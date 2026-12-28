import { SONG_BYTES } from './song-data.js';

/** The birthday song is the master clock. If it cannot play, the game keeps its own time and carries on. */
export class Song {
  private el = new Audio();
  private t = 0;
  playing = false;

  /** Downloads the whole file first, so that replays can jump back to the start on any host. */
  async load(progress: (share: number) => void): Promise<void> {
    try {
      const res = await fetch('song.mp3'); if (!res.ok || !res.body) throw new Error(String(res.status));
      const parts: Uint8Array<ArrayBuffer>[] = [], reader = res.body.getReader(); let size = 0;
      for (;;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); size += value.length; progress(Math.min(1, size / SONG_BYTES)); }
      this.el.src = URL.createObjectURL(new Blob(parts, { type: 'audio/mpeg' }));
    } catch { this.el.src = 'song.mp3'; }
    this.el.preload = 'auto'; this.el.load();
  }

  /** Must be called from a tap. Resolves once sound is running, or after a short wait without it. */
  async start(at = 0): Promise<void> {
    this.t = at; this.el.volume = 1;
    try { this.el.currentTime = at; } catch { /* not loaded yet: starts from 0 */ }
    const ready = this.el.play().catch(() => undefined);
    await Promise.race([ready, new Promise(r => setTimeout(r, 7000))]);
    this.playing = true;
  }
  pause() { this.playing = false; this.el.pause(); }
  async resume() { await this.el.play().catch(() => undefined); this.playing = true; }
  stop() { this.pause(); this.t = 0; }
  set muted(m: boolean) { this.el.muted = m; }

  /** Smooth song time: runs on frame time and leans towards the audio position. */
  tick(dt: number): number {
    if (!this.playing) return this.t;
    this.t += dt;
    if (!this.el.paused && this.el.readyState >= 2) {
      const gap = this.el.currentTime - this.t;
      this.t += Math.abs(gap) > .35 ? gap : gap * Math.min(1, dt * 4);
    }
    return this.t;
  }
}

/** Short synthesized effects, kept quiet under the song. */
export class Sfx {
  private ac: AudioContext | null = null;
  muted = false;
  unlock() { try { this.ac ??= new AudioContext(); void this.ac.resume(); } catch { this.ac = null; } }
  private tone(freq: number, to: number, len: number, vol: number, type: OscillatorType = 'sine', delay = 0) {
    const a = this.ac; if (!a || this.muted) return;
    const t = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + len);
  }
  private hiss(len: number, vol: number, freq: number) {
    const a = this.ac; if (!a || this.muted) return;
    const b = a.createBuffer(1, a.sampleRate * len, a.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
    const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = vol; s.connect(f).connect(g).connect(a.destination); s.start();
  }
  bite(streak: number) { const f = 520 * 2 ** (Math.min(streak, 12) / 12); this.tone(f, f * 1.5, .09, .1, 'triangle'); }
  letter() { [784, 988, 1175].forEach((f, i) => this.tone(f, f, .22, .12, 'triangle', i * .06)); }
  power() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, f, .2, .12, 'triangle', i * .05)); }
  party() { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => this.tone(f, f, .3, .13, 'triangle', i * .06)); }
  hit() { this.tone(220, 70, .3, .25, 'sawtooth'); this.hiss(.18, .25, 500); }
  blow() { this.hiss(.22, .3, 1400); }
}
