import { BEATS, MARKS } from './song-data.js';
import { balloon, noyRun, PARTY, sprite, text, type Ctx, type Mood, type SpriteName } from './sprites.js';

export const WORD = ['מ', 'ז', 'ל', 'ט', 'ו', 'ב'] as const;
type Kind = 'bite' | 'letter' | 'hit' | 'sharing' | 'shield' | 'stroller';
interface Item { t: number; lane: number; kind: Kind; art: SpriteName; letter: number; done: boolean; pull: number }
interface Pop { s: string; x: number; y: number; life: number; color: string }
interface Bit { x: number; y: number; vx: number; vy: number; r: number; spin: number; life: number; color: string }
export interface Hooks { score(n: number): void; letters(on: readonly boolean[]): void; mood(m: Mood): void; banner(s: string): void; power(s: string, share: number): void; sfx: { bite(n: number): void; letter(): void; power(): void; party(): void; hit(): void } }

const SPEED = 27, FOCAL = 21, FAR = 130;   // world units per second, camera depth, draw distance
const SHARE_FOR = 9, GAIA_FOR = 10, PARTY_FOR = 8;
const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const pick = <T,>(a: readonly T[], r: number): T => a[Math.floor(r * a.length) % a.length]!;

// The sky follows the song: noon in the wheat, sunset over dinner, stars for Gaia.
type RGB = readonly [number, number, number];
const SKY: ReadonlyArray<{ t: number; top: RGB; low: RGB; tint: number; stars: number }> = [
  { t: 0, top: [24, 168, 200], low: [196, 240, 226], tint: 0, stars: 0 }, { t: MARKS.chorus, top: [44, 160, 204], low: [255, 226, 170], tint: 0, stars: 0 },
  { t: MARKS.diet + 12, top: [255, 122, 108], low: [255, 214, 130], tint: .06, stars: 0 }, { t: MARKS.nails + 8, top: [150, 44, 122], low: [255, 134, 120], tint: .2, stars: .25 },
  { t: MARKS.gaia + 5, top: [34, 14, 70], low: [150, 50, 122], tint: .36, stars: 1 }, { t: 999, top: [34, 14, 70], low: [150, 50, 122], tint: .36, stars: 1 },
];
const ARCHES: ReadonlyArray<readonly [number, string, string]> = [
  [MARKS.rishon, 'ברוכה הבאה לנתיבות', '#17b5b0'], [MARKS.chorus, 'מזל טוב לנוי!', '#ff3f7f'], [MARKS.diet, 'יום ראשון, דיאטה', '#e8262f'],
  [MARKS.nails, 'הסלון של נוי', '#8a4fd8'], [MARKS.gaia, 'גאיה הקטנה', '#17b5b0'], [MARKS.finale, 'המסיבה של נוי', '#ff3f7f'],
];
const YUM = ['ביס!', 'טעימה!', 'חצי מנה!', 'עוד ביס!'] as const;

export class Game {
  now = 0; score = 0; bites = 0; words = 0; lane = 0; x = 0;
  w = 0; h = 0; calm = false;
  private items: Item[] = []; private pops: Pop[] = []; private bits: Bit[] = [];
  private got = WORD.map(() => false); private streak = 0; private shake = 0; private hurt = 0; private shield = false;
  private shareTill = 0; private gaiaTill = 0; private partyTill = 0; private moodTill = 0; private spark = 0;
  constructor(private hooks: Hooks) {}

  reset() {
    this.now = this.score = this.bites = this.words = this.lane = this.x = this.streak = this.shake = this.hurt = 0;
    this.shareTill = this.gaiaTill = this.partyTill = this.moodTill = 0; this.shield = false; this.got = WORD.map(() => false);
    this.pops = []; this.bits = []; this.items = this.compose();
    this.hooks.score(0); this.hooks.letters(this.got); this.hooks.mood('smile'); this.hooks.power('', 0);
  }

  /** Lays the course on the beat, four beats at a time, always leaving a free lane. */
  private compose(): Item[] {
    const out: Item[] = [], beats = BEATS.filter(b => b > MARKS.intro + .6 && b < MARKS.finale - 1.6);
    const add = (t: number, lane: number, kind: Kind, art: SpriteName) => out.push({ t, lane, kind, art, letter: -1, done: false, pull: 0 });
    const powers: Array<[number, Kind, SpriteName]> = [[MARKS.rishon + 9, 'shield', 'shield'], [MARKS.sharing + .3, 'sharing', 'sharing'], [MARKS.nails + .5, 'shield', 'shield'], [MARKS.gaia + .3, 'stroller', 'stroller'], [MARKS.chorus + 7, 'sharing', 'sharing']].sort((a, b) => (a[0] as number) - (b[0] as number)) as Array<[number, Kind, SpriteName]>;
    let lane = 0;
    for (let i = 0, bar = 0; i + 3 < beats.length; i += 4, bar++) {
      const t = beats[i]!, at = (k: number) => beats[i + k]!, r = Math.random();
      const chorus = t >= MARKS.chorus && t < MARKS.diet, easy = t < MARKS.rishon, hard = t > MARKS.burger;
      lane = lane === 0 ? (r < .5 ? -1 : 1) : (r < .65 ? 0 : lane);
      const others = [-1, 0, 1].filter(l => l !== lane), side = pick(others, Math.random()), other = others.find(l => l !== side)!;
      const food: readonly SpriteName[] = t < MARKS.diet ? ['cake', 'icecream'] : t < MARKS.burger ? ['pasta', 'cake', 'fries'] : t < MARKS.burger + 1.6 ? ['burger'] : t < MARKS.burger + 3 ? ['fries'] : t < MARKS.nails ? ['cake', 'burger', 'icecream', 'pasta'] : t < MARKS.gaia ? ['polish'] : ['icecream', 'cake'];
      const blocker = (): SpriteName => t < MARKS.diet ? 'camel' : t < MARKS.nails ? (Math.random() < .75 ? 'sign' : 'camel') : (Math.random() < .5 ? 'sign' : 'camel');
      const due = powers[0] && t >= powers[0][0] - .9 ? powers.shift()! : null, art = pick(food, Math.random());
      for (let k = 0; k < 3; k++) if (due && k === 1) add(at(k), lane, due[1], due[2]); else add(at(k), lane, 'bite', art);
      if (chorus || bar % 3 === 1) add(at(3), Math.random() < .5 ? lane : side, 'letter', 'bunch'); else if (!easy) add(at(3), side, 'bite', pick(food, Math.random()));
      if (easy && bar < 3) continue;
      add(at(1), side, 'hit', blocker());
      if (!easy && !chorus && Math.random() < (hard ? .75 : .45)) add(at(hard ? 1 : 2), other, 'hit', blocker());
    }
    return out.sort((a, b) => a.t - b.t);
  }

  steer(dir: -1 | 1) { this.lane = Math.max(-1, Math.min(1, this.lane + dir)); }

  // ---- geometry
  private get hor() { return this.h * .37; }
  private get foot() { return this.h * .815; }
  private get lw() { return Math.min(this.w * .3, this.h * .19); }
  private k(z: number) { return FOCAL / (z + FOCAL); }
  private at(lane: number, z: number) { const k = this.k(z); return { x: this.w / 2 + lane * this.lw * k, y: this.hor + (this.foot - this.hor) * k, k }; }

  // ---- simulation
  update(now: number, dt: number) {
    this.now = now; this.x += (this.lane - this.x) * Math.min(1, dt * 15);
    this.shake = Math.max(0, this.shake - dt * 2.4); this.hurt = Math.max(0, this.hurt - dt);
    const share = now < this.shareTill, h = this.hooks;
    for (const it of this.items) {
      const d = it.t - now; if (d > 4.5) break; if (it.done || d < -.12) { if (!it.done && it.kind === 'bite' && d > -.2) this.streak = 0; continue; }
      if (it.kind === 'letter' && it.letter < 0) it.letter = this.nextLetter();
      if (share && it.kind !== 'hit' && d < .42) it.pull = Math.min(1, it.pull + dt * 5);
      if (Math.abs(d) < .1 && (it.pull > .5 || Math.abs(it.lane - this.x) < .52)) this.touch(it);
    }
    const left: ReadonlyArray<readonly [string, number, number]> = [['מזל טוב! הכול כפול', this.partyTill, PARTY_FOR], ['שרינג', this.shareTill, SHARE_FOR], ['גאיה: נקודות כפולות', this.gaiaTill, GAIA_FOR]];
    const on = left.find(([, till]) => till > now);
    h.power(on ? on[0] : this.shield ? 'מגן לק ג׳ל' : '', on ? (on[1] - now) / on[2] : this.shield ? 1 : 0);
    if (this.moodTill && now > this.moodTill) { this.moodTill = 0; h.mood(now < this.partyTill ? 'joy' : 'smile'); }
    if (now < this.partyTill && (this.spark -= dt) < 0) { this.spark = this.calm ? .9 : .32; this.burst(this.w * (.12 + Math.random() * .76), this.h * (.1 + Math.random() * .24), this.calm ? 10 : 26, 190); }
    this.drift(dt);
  }
  private nextLetter(): number {
    const seen = new Set(this.items.filter(i => i.kind === 'letter' && i.letter >= 0 && !i.done && i.t > this.now).map(i => i.letter));
    const miss = WORD.map((_, i) => i).filter(i => !this.got[i]); return miss.find(i => !seen.has(i)) ?? miss[0] ?? 0;
  }
  private add(n: number) { const m = (this.now < this.partyTill ? 2 : 1) * (this.now < this.gaiaTill ? 2 : 1); this.score = Math.max(0, this.score + (n > 0 ? n * m : n)); this.hooks.score(this.score); return n > 0 ? n * m : n; }
  private feel(m: Mood, s: number) { this.moodTill = this.now + s; this.hooks.mood(m); }
  private pop(s: string, color = '#fff', dy = 0) { const p = this.at(this.x, 0); this.pops.push({ s, x: p.x, y: p.y - this.lw * 1.75 + dy, life: 1, color }); }

  private touch(it: Item) {
    it.done = true; const h = this.hooks, p = this.at(it.pull > .5 ? this.x : it.lane, 0), top = p.y - this.lw * .7;
    if (it.kind === 'hit') {
      if (this.hurt > 0) return;
      if (this.shield) { this.shield = false; this.burst(p.x, top, 24, 260, ['#ff3f7f', '#ffc62e', '#fff']); this.pop('הלק הציל!', '#ffc62e'); h.sfx.power(); return; }
      this.hurt = 1; this.shake = this.calm ? 0 : 1; this.streak = 0; this.add(-5); this.feel('wow', 1.1); h.sfx.hit();
      this.pop(it.art === 'camel' ? 'גמל! 5-' : 'ממחר, באמת! 5-', '#ffe1e1'); return;
    }
    if (it.kind === 'bite') { this.bites++; this.streak++; const n = this.add(1); h.sfx.bite(this.streak); this.burst(p.x, top, 5, 130); if (this.streak % 4 === 1) this.pop(it.art === 'polish' ? 'לק ג׳ל!' : pick(YUM, Math.random()), n > 1 ? '#ffc62e' : '#fff'); if (this.streak % 6 === 0) this.feel('kiss', 1); return; }
    if (it.kind === 'letter') {
      this.got[it.letter] = true; this.add(5); h.letters(this.got); this.burst(p.x, top, 16, 220); 
      if (this.got.every(Boolean)) { this.words++; this.partyTill = this.now + PARTY_FOR; this.add(33); h.banner('מזל טוב!'); h.sfx.party(); this.feel('joy', PARTY_FOR); this.got = WORD.map(() => false); setTimeout(() => h.letters(this.got), 1600); }
      else { h.sfx.letter(); this.pop(WORD[it.letter]!, '#ffc62e'); }
      return;
    }
    h.sfx.power(); this.burst(p.x, top, 22, 240); this.feel('joy', 1.6);
    if (it.kind === 'sharing') { this.shareTill = this.now + SHARE_FOR; h.banner('בואו נעשה שרינג!'); }
    if (it.kind === 'shield') { this.shield = true; h.banner('לק ג׳ל! מגן נוצץ'); }
    if (it.kind === 'stroller') { this.gaiaTill = this.now + GAIA_FOR; h.banner('גאיה! נקודות כפולות'); }
  }

  burst(x: number, y: number, n: number, v: number, colors: readonly string[] = PARTY) {
    if (this.bits.length > 260) return;
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = v * (.35 + Math.random() * .65); this.bits.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - v * .35, r: 3 + Math.random() * 4, spin: Math.random() * 6, life: 1, color: pick(colors, Math.random()) }); }
  }
  rain(dt: number, most = 150) { if (this.bits.length < (this.calm ? 24 : most) && Math.random() < dt * most * .4) this.bits.push({ x: Math.random() * this.w, y: -12, vx: (Math.random() - .5) * 40, vy: 60 + Math.random() * 70, r: 4 + Math.random() * 4, spin: Math.random() * 6, life: 5, color: pick(PARTY, Math.random()) }); }
  drift(dt: number) {
    for (const b of this.bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += (b.life > 1 ? 8 : 330) * dt; b.vx *= 1 - dt; b.spin += dt * 7; b.life -= dt * (b.life > 1 ? .6 : 1.05); }
    this.bits = this.bits.filter(b => b.life > 0 && b.y < this.h + 20);
    for (const q of this.pops) { q.life -= dt * 1.15; q.y -= dt * 62; } this.pops = this.pops.filter(q => q.life > 0);
  }

  // ---- drawing
  sky(c: Ctx, now: number, full = false) {
    const { w, h } = this; let i = 0; while (i < SKY.length - 2 && now > SKY[i + 1]!.t) i++;
    const a = SKY[i]!, b = SKY[i + 1]!, f = Math.max(0, Math.min(1, (now - a.t) / (b.t - a.t))), mix = (p: RGB, q: RGB) => `rgb(${p.map((v, n) => Math.round(v + (q[n]! - v) * f)).join()})`;
    const end = full ? h : this.hor, g = c.createLinearGradient(0, 0, 0, end); g.addColorStop(0, mix(a.top, b.top)); g.addColorStop(1, mix(a.low, b.low)); c.fillStyle = g; c.fillRect(-20, -20, w + 40, (full ? h : end + 2) + 20);
    const stars = a.stars + (b.stars - a.stars) * f;
    if (stars > 0) { c.fillStyle = '#fff'; for (let s = 0; s < 60; s++) { c.globalAlpha = stars * (.3 + .6 * Math.abs(Math.sin(now * (.6 + rnd(s)) + s))); c.fillRect(rnd(s) * w, rnd(s + 90) * end * .85, 2, 2); } c.globalAlpha = 1; }
    if (!full) {
      const sunY = this.hor * (.45 + Math.min(1, now / MARKS.nails) * .62); c.fillStyle = stars > .9 ? 'rgba(255,240,214,0)' : `rgba(255,246,206,${.95 * (1 - stars)})`; c.beginPath(); c.arc(w * .77, sunY, Math.min(w, h) * .075, 0, 7); c.fill();
      if (stars > .3) { c.globalAlpha = stars; c.fillStyle = '#fff0d6'; c.beginPath(); c.arc(w * .22, this.hor * .4, Math.min(w, h) * .05, 0, 7); c.fill(); c.globalAlpha = 1; }
      c.fillStyle = `rgba(255,255,255,${.75 - stars * .62})`; for (let n = 0; n < 4; n++) { const x = ((rnd(n) * w * 1.4 + now * (3 + n)) % (w * 1.4)) - w * .2, y = this.hor * (.22 + n * .14), r = 15 + rnd(n + 5) * 12; c.beginPath(); c.ellipse(x, y, r * 2.4, r * .62, 0, 0, 7); c.ellipse(x - r * .5, y - r * .5, r * .95, r * .7, 0, 0, 7); c.ellipse(x + r * .7, y - r * .32, r * .7, r * .5, 0, 0, 7); c.fill(); }
    }
    return a.tint + (b.tint - a.tint) * f;
  }

  world(c: Ctx, now: number, playing: boolean) {
    const { w, h, hor, lw } = this, dist = now * SPEED; c.save();
    if (this.shake > 0) c.translate(Math.sin(now * 70) * 9 * this.shake, Math.cos(now * 57) * 6 * this.shake);
    const tint = this.sky(c, now);
    // hills
    for (const [col, amp, off] of [['#e7c98e', .1, 0], ['#c9b45c', .06, 40]] as const) { c.fillStyle = col; c.beginPath(); c.moveTo(-20, hor + 4); for (let x = -20; x <= w + 20; x += 20) c.lineTo(x, hor - h * amp * (.4 + .35 * Math.sin((x + off) * .011) + .25 * Math.sin((x + off) * .027 + 2))); c.lineTo(w + 20, hor + 4); c.fill(); }
    // ground, far to near
    const seg = 6, first = Math.floor((dist - 9) / seg), last = Math.floor((dist + 160) / seg), quad = (x0: number, x1: number, a: { y: number; k: number }, b: { y: number; k: number }, col: string) => { c.fillStyle = col; c.beginPath(); c.moveTo(w / 2 + x0 * lw * a.k, a.y); c.lineTo(w / 2 + x1 * lw * a.k, a.y); c.lineTo(w / 2 + x1 * lw * b.k, b.y + .7); c.lineTo(w / 2 + x0 * lw * b.k, b.y + .7); c.fill(); };
    c.fillStyle = '#c3bf52'; c.fillRect(-20, hor, w + 40, h - hor + 20);
    { const a = this.at(0, 9000), b = this.at(0, last * seg + seg - dist); quad(-1.95, 1.95, a, b, '#ecd9a3'); quad(-1.6, 1.6, a, b, '#ff8fb0'); quad(-1.52, 1.52, a, b, '#5d3463'); }
    for (let n = last; n >= first; n--) {
      const a = this.at(0, n * seg + seg - dist), b = this.at(0, Math.max(-14, n * seg - dist)), odd = n & 1;
      c.fillStyle = odd ? '#c9c455' : '#b5b648'; c.fillRect(-20, a.y, w + 40, b.y - a.y + 1);
      quad(-1.95, 1.95, a, b, '#ecd9a3'); quad(-1.64, 1.64, a, b, odd ? '#ff3f7f' : '#fff'); quad(-1.52, 1.52, a, b, odd ? '#5d3463' : '#58305e');
      if (n % 3 === 0) { quad(-.52, -.48, a, b, '#ffe9c9'); quad(.48, .52, a, b, '#ffe9c9'); }
    }
    // things standing on it
    const list: Array<{ z: number; draw: () => void }> = [], step = 7;
    for (let n = Math.floor(dist / step) - 1; n * step < dist + FAR; n++) for (const s of [-1, 1]) {
      const r = rnd(n * 2 + s), z = n * step - dist; if (z < -12) continue; const lane = s * (2.25 + r * 1.5), what: SpriteName = r > .93 ? 'palm' : r > .84 ? 'bunch' : r > .77 ? 'gifts' : 'wheat', size = what === 'palm' ? 2.5 : what === 'wheat' ? 1.05 : 1.15;
      list.push({ z, draw: () => { const p = this.at(lane, z); sprite(c, what, p.x, p.y, lw * size * p.k); } });
    }
    const flush = () => { list.sort((a, b) => b.z - a.z); for (const o of list) o.draw(); list.length = 0; };
    flush(); if (tint > 0) { c.fillStyle = `rgba(44,8,74,${tint})`; c.fillRect(-20, hor, w + 40, h); }
    if (playing) {
      for (const [t, label, col] of ARCHES) { const z = (t - now) * SPEED; if (z > -9 && z < FAR) list.push({ z, draw: () => this.arch(c, z, label, col) }); }
      for (const it of this.items) { const z = (it.t - now) * SPEED; if (z > FAR) break; if (!it.done && z > -13) list.push({ z, draw: () => this.item(c, it, z) }); }
      list.push({ z: -.01, draw: () => this.noy(c, now) });
    }
    flush(); c.restore(); this.overlay(c);
  }
  overlay(c: Ctx) {
    for (const b of this.bits) { c.save(); c.globalAlpha = Math.min(1, b.life * 1.6); c.translate(b.x, b.y); c.rotate(b.spin); c.fillStyle = b.color; c.fillRect(-b.r, -b.r * .5 * Math.abs(Math.cos(b.spin)), b.r * 2, b.r * Math.max(.25, Math.abs(Math.cos(b.spin)))); c.restore(); }
    for (const q of this.pops) { const s = Math.min(this.lw * .42, 46); c.globalAlpha = Math.min(1, q.life * 2); c.lineWidth = 6; c.lineJoin = 'round'; c.strokeStyle = '#4a143c'; c.font = `700 ${s}px Karantina, Rubik, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl'; const half = c.measureText(q.s).width / 2 + 8, x = Math.max(half, Math.min(this.w - half, q.x)); c.strokeText(q.s, x, q.y); text(c, q.s, x, q.y, s, q.color); c.globalAlpha = 1; }
  }
  private shadow(c: Ctx, x: number, y: number, r: number) { c.fillStyle = 'rgba(40,6,48,.3)'; c.beginPath(); c.ellipse(x, y, r, r * .26, 0, 0, 7); c.fill(); }
  private item(c: Ctx, it: Item, z: number) {
    const p = this.at(it.lane + (this.x - it.lane) * it.pull, z), s = this.lw * p.k, hop = Math.abs(Math.sin(this.now * 7.3 + it.t)) * .1;
    if (it.kind === 'hit') { this.shadow(c, p.x, p.y, s * .42); sprite(c, it.art, p.x, p.y, s * .98); return; }
    this.shadow(c, p.x, p.y, s * .26);
    if (it.kind === 'letter') { balloon(c, p.x, p.y - s * (.66 + hop), s * .33, PARTY[Math.max(0, it.letter) % PARTY.length]!, WORD[it.letter] ?? '', Math.sin(this.now * 5 + it.t) * s * .05, 1.9); return; }
    sprite(c, it.art, p.x, p.y - s * (.12 + hop), s * (it.kind === 'bite' ? .62 : .86));
  }
  private noy(c: Ctx, now: number) {
    const p = this.at(this.x, 0), lw = this.lw, s = lw * 1.62 / 300, lean = this.lane - this.x;
    this.shadow(c, p.x, p.y, lw * .36); const sway = Math.sin(now * 5) * 5 - lean * 26, top = p.y - lw * 1.74, side = Math.max(0, this.x);
    balloon(c, p.x + lw * (.37 - .78 * side) + sway, top, lw * .125, '#17b5b0', '3', 0, 4.6); balloon(c, p.x + lw * (.62 - 1.28 * side) + sway * 1.2, top + lw * .13, lw * .125, '#ffc62e', '3', 0, 3.8);
    if (this.hurt > 0 && Math.sin(now * 34) > .3) return; // blink while recovering
    c.save(); c.translate(p.x, p.y); c.scale(s, s); noyRun(c, now * 7.31 * 2, lean, this.hurt > 0); c.restore();
    if (this.shield) for (let i = 0; i < 9; i++) { const a = now * 2 + i * .7, r = lw * .6; c.fillStyle = i % 2 ? '#ff3f7f' : '#ffc62e'; c.beginPath(); c.arc(p.x + Math.cos(a) * r, p.y - lw * .82 + Math.sin(a) * r * 1.45, 4 + (i % 3), 0, 7); c.fill(); }
  }
  private arch(c: Ctx, z: number, label: string, col: string) {
    const p = this.at(0, z), s = this.lw * p.k, L = p.x - s * 1.85, R = p.x + s * 1.85, top = p.y - s * 3.5;
    c.fillStyle = '#fff'; c.fillRect(L - s * .06, top, s * .12, s * 3.5); c.fillRect(R - s * .06, top, s * .12, s * 3.5);
    c.fillStyle = col; c.beginPath(); c.roundRect(L - s * .1, top, R - L + s * .2, s * .78, s * .14); c.fill(); text(c, label, p.x, top + s * .42, s * .62, '#fff');
    for (let i = 0; i < 12; i++) { const x = L + (R - L) * (i + .5) / 12, y = top + s * .78; c.fillStyle = PARTY[i % PARTY.length]!; c.beginPath(); c.moveTo(x - s * .14, y); c.lineTo(x + s * .14, y); c.lineTo(x, y + s * .3); c.fill(); }
    for (const [x, q] of [[L, 0], [R, 3]] as const) for (let i = 0; i < 3; i++) balloon(c, x + (i - 1) * s * .24, top - s * (i === 1 ? .3 : .08), s * .2, PARTY[(q + i) % PARTY.length]!, '', 0, 1.2);
  }
}
