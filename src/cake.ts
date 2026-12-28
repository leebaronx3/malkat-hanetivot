import { balloon, PARTY, text, type Ctx } from './sprites.js';

interface Candle { x: number; y: number; h: number; lit: boolean; smoke: number; phase: number }
const ROWS = [ // thirty-three candles: 7 + 11 + 15
  { n: 7, w: .46, top: 0, h: .2 }, { n: 11, w: .72, top: .2, h: .21 }, { n: 15, w: 1, top: .41, h: .25 },
] as const;

export class Cake {
  candles: Candle[] = [];
  private cx = 0; private y0 = 0; private W = 0;

  layout(w: number, h: number) {
    this.W = Math.min(w * .9, h * .58, 520); this.cx = w / 2; this.y0 = h * .52 - this.W * .24;
    const old = this.candles; this.candles = [];
    for (const r of ROWS) for (let i = 0; i < r.n; i++) {
      const u = i / (r.n - 1) * 2 - 1, half = r.w * this.W * .46, k = this.candles.length;
      this.candles.push({ x: this.cx + u * half, y: this.y0 + r.top * this.W + Math.sqrt(1 - (u * .96) ** 2) * r.w * this.W * .07, h: this.W * .1, lit: old[k]?.lit ?? true, smoke: old[k]?.smoke ?? 0, phase: k * 1.7 });
    }
  }
  reset() { for (const c of this.candles) { c.lit = true; c.smoke = 0; } }
  get left() { return this.candles.reduce((n, c) => n + (c.lit ? 1 : 0), 0); }

  /** Blows out candles near the finger's path. Returns how many went out. */
  blow(x: number, y: number): number {
    const r = this.W * .062; let n = 0;
    for (const c of this.candles) if (c.lit && Math.hypot(c.x - x, c.y - c.h - y) < r * 1.35) { c.lit = false; c.smoke = 1; n++; }
    return n;
  }
  blowOne(): boolean { const c = this.candles.filter(k => k.lit).sort((a, b) => a.x - b.x)[0]; if (!c) return false; c.lit = false; c.smoke = 1; return true; }

  draw(c: Ctx, w: number, h: number, t: number, dt: number) {
    const W = this.W, cx = this.cx, dark = .5 * this.left / 33;
    c.fillStyle = `rgba(58,10,60,${.25 + dark})`; c.fillRect(0, 0, w, h);
    const bottom = this.y0 + W * .66;
    // table
    c.fillStyle = '#7a1650'; c.fillRect(0, bottom + W * .03, w, h); c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(cx, bottom + W * .05, W * .62, W * .1, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#ead7ee'; c.beginPath(); c.ellipse(cx, bottom + W * .045, W * .54, W * .075, 0, 0, Math.PI * 2); c.fill();
    const colors = [['#ffd9e6', '#f7b4cd'], ['#fff6ea', '#f0dcc8'], ['#ff8db8', '#ee6c9f']] as const;
    for (let i = 2; i >= 0; i--) {
      const r = ROWS[i]!, rw = r.w * W / 2, top = this.y0 + r.top * W, base = top + r.h * W, e = r.w * W * .075;
      const side = new Path2D(); side.moveTo(cx - rw, top); side.lineTo(cx - rw, base); side.ellipse(cx, base, rw, e, 0, Math.PI, 0, true); side.lineTo(cx + rw, top); side.closePath();
      c.fillStyle = colors[i]![0]; c.fill(side); c.save(); c.clip(side); c.fillStyle = colors[i]![1]; c.fillRect(cx + rw * .45, top, rw, r.h * W + e);
      c.restore(); c.fillStyle = i === 1 ? '#ffffff' : '#fff0f5'; c.beginPath(); c.ellipse(cx, top, rw, e, 0, 0, Math.PI * 2); c.fill();
      const n = 9 + i * 4; // icing drips
      for (let k = 0; k < n; k++) { const u = (k + .5) / n * 2 - 1, x = cx + u * rw, y = top + Math.sqrt(1 - u * u) * e; c.beginPath(); c.ellipse(x, y, rw / n * 1.02, W * (.022 + (k * 7 % 5) * .006), 0, 0, Math.PI * 2); c.fill(); }
      for (let k = 0; k < n; k++) { const u = (k + .5) / n * 2 - 1; c.fillStyle = PARTY[k % PARTY.length]!; c.beginPath(); c.arc(cx + u * rw * .97, base + Math.sqrt(1 - u * u) * e - W * .008, W * .013, 0, Math.PI * 2); c.fill(); }
    }
    text(c, 'מזל טוב נוי!', cx, this.y0 + W * .585, W * .17, '#fff');
    for (const k of this.candles) {
      const cw = W * .018; c.fillStyle = PARTY[Math.floor(k.phase * 3) % PARTY.length]!; c.fillRect(k.x - cw / 2, k.y - k.h * .78, cw, k.h * .8);
      c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(k.x - cw / 2, k.y - k.h * .6, cw, cw * .6); c.fillRect(k.x - cw / 2, k.y - k.h * .3, cw, cw * .6);
      const fy = k.y - k.h * .78;
      if (k.lit) {
        const f = 1 + Math.sin(t * 13 + k.phase) * .14, s = W * .026;
        c.fillStyle = 'rgba(255,190,60,.22)'; c.beginPath(); c.arc(k.x, fy - s * .8, s * 2.3 * f, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#ff8a1f'; c.beginPath(); c.moveTo(k.x, fy - s * 2.3 * f); c.quadraticCurveTo(k.x + s, fy - s * .5, k.x, fy); c.quadraticCurveTo(k.x - s, fy - s * .5, k.x, fy - s * 2.3 * f); c.fill();
        c.fillStyle = '#fff2b0'; c.beginPath(); c.ellipse(k.x, fy - s * .6, s * .26, s * .55, 0, 0, Math.PI * 2); c.fill();
      } else if (k.smoke > 0) {
        k.smoke -= dt * .8; c.fillStyle = `rgba(255,255,255,${Math.max(0, k.smoke) * .5})`; const up = (1 - k.smoke) * W * .12;
        c.beginPath(); c.arc(k.x + Math.sin(up * .2 + k.phase) * 5, fy - up, W * .012 + up * .1, 0, Math.PI * 2); c.fill();
      }
    }
    const s = Math.sin(t * 1.3) * 6;
    balloon(c, w * .5 - W * .47, h * .2 + s, W * .085, '#17b5b0', '3', s); balloon(c, w * .5 + W * .47, h * .2 - s, W * .085, '#ffc62e', '3', -s);
  }
}
