import { Sfx, Song } from './audio.js';
import { Cake } from './cake.js';
import { Game, WORD } from './game.js';
import { LYRICS, MARKS } from './song-data.js';
import { balloon, clearSprites, noyFace, PARTY, sprite, type Mood } from './sprites.js';

type Phase = 'title' | 'loading' | 'run' | 'cake' | 'end';
interface Score { name: string; score: number }
interface Saved { phase?: Phase; score?: number; bites?: number; words?: number; who?: string }
interface Hot { snapshot(fn: () => Saved): void; ready?(fn: (d: Saved) => void): void; data?: Saved }
declare global { interface Window { claude?: { hot?: Hot } } }

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const canvas = $<HTMLCanvasElement>('c'), ctx = canvas.getContext('2d')!, faceCtx = $<HTMLCanvasElement>('face').getContext('2d')!;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const START = 'יאללה, למסיבה';
const song = new Song(), sfx = new Sfx(), cake = new Cake();
let phase: Phase = 'title', paused = false, clock = 0, last = 0, w = 0, h = 0, lyric = -1, waveAt = 0, doneAt = 0;

const show = (id: string, on: boolean) => { $(id).hidden = !on; };
const face = (m: Mood) => { faceCtx.setTransform(1, 0, 0, 1, 0, 0); faceCtx.clearRect(0, 0, 186, 186); faceCtx.setTransform(1.06, 0, 0, 1.06, -13, 2); noyFace(faceCtx, m); };
const banner = (s: string) => { const b = $('banner'); b.textContent = s; b.classList.remove('go'); void b.offsetWidth; b.classList.add('go'); };

let powerText = '';
const game = new Game({
  score: n => { $('points').textContent = String(n); },
  letters: on => { [...$('word').children].forEach((li, i) => li.classList.toggle('on', !!on[i])); },
  mood: face, banner, sfx,
  power: (s, share) => { const p = $('power'); if (s !== powerText) { powerText = s; p.textContent = s; p.hidden = !s; } p.style.setProperty('--p', share.toFixed(2)); },
});
game.calm = calm;
$('word').append(...WORD.map((ch, i) => { const li = document.createElement('li'); li.textContent = ch; li.style.setProperty('--b', PARTY[i % PARTY.length]!); return li; }));

function resize() {
  const dpr = Math.min(devicePixelRatio || 1, 2); w = innerWidth; h = innerHeight;
  canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  game.w = w; game.h = h; cake.layout(w, h);
}

function go(next: Phase) {
  phase = next; document.body.dataset.phase = next;
  show('title', next === 'title'); show('hud', next === 'run'); show('lyric', next === 'run' || next === 'cake');
  show('blow', next === 'cake'); show('puff', next === 'cake'); show('end', next === 'end');
}

async function start() {
  sfx.unlock(); game.reset(); cake.reset(); lyric = -1; waveAt = doneAt = clock = 0; setLyric(0);
  $('left').textContent = '33'; go('loading'); show('title', true);
  song.stop(); await song.start(0); $('start').textContent = START; go('run'); $('banner').textContent = '';
}

function setLyric(t: number) {
  let i = -1; while (i + 1 < LYRICS.length && LYRICS[i + 1]![0] <= t + .1) i++;
  if (i !== lyric || t === 0) { lyric = i; $('lyric').textContent = LYRICS[i]?.[1] ?? 'מחליקים ימינה ושמאלה, או לוחצים על הצד'; }
}

function setPaused(on: boolean) {
  if (phase !== 'run' && phase !== 'cake') return;
  if (on === paused) return; paused = on; show('paused', on);
  if (on) { song.pause(); $('resume').focus(); } else void song.resume();
}

// ---- frame
function frame(ms: number) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (ms - last) / 1000 || 0); last = ms; if (paused) return;
  clock += dt; const t = song.tick(dt); ctx.clearRect(0, 0, w, h);
  if (phase === 'title' || phase === 'loading') { drawTitle(clock); return; }
  if (phase === 'run') {
    game.update(t, dt); game.world(ctx, t, true); setLyric(t);
    if (t >= MARKS.finale) { go('cake'); show('blow', false); setTimeout(() => { if (phase === 'cake' && !doneAt) show('blow', true); }, 1700); banner('מזל טוב!'); sfx.party(); game.burst(w / 2, h * .3, 60, 420); }
  } else if (phase === 'cake') {
    game.world(ctx, MARKS.finale, false); cake.draw(ctx, w, h, t, dt); game.drift(dt); game.overlay(ctx); setLyric(t);
    if (waveAt && clock > waveAt) { if (cake.blowOne()) { sfx.blow(); waveAt = clock + .045; blown(); } else waveAt = 0; }
    if (doneAt) { game.rain(dt); if (clock > doneAt) finish(); }
  } else { game.sky(ctx, 999, true); game.rain(dt, 55); game.drift(dt); drawParty(clock); game.overlay(ctx); }
}
function blown() { const n = cake.left; $('left').textContent = String(n); if (n === 0 && !doneAt) { doneAt = clock + 2.4; show('puff', false); show('blow', false); banner('מזל טוב נוי!'); sfx.party(); for (let i = 0; i < 4; i++) game.burst(w * (.2 + i * .2), h * .28, 40, 380); } }

function drawTitle(t: number) {
  const panel = $('title').offsetHeight, room = h - panel;
  game.world(ctx, t * .5, false);
  const s = Math.min(w * .7, room * .64) / 200, cx = w / 2;
  sprite(ctx, 'camel', cx - s * 108, room + s * 6, s * 104); sprite(ctx, 'gifts', cx + s * 110, room + s * 4, s * 78);
  ctx.save(); ctx.translate(cx - 100 * s, room - 222 * s + Math.sin(t * 2.2) * 3); ctx.scale(s, s); noyFace(ctx, t % 7 > 5.4 ? 'kiss' : 'smile', t % 3.4 < .13); ctx.restore();
  // letters read right to left: מזל טוב
  const r = Math.min(w * .066, room * .062, 40), gap = r * 2.08;
  WORD.forEach((ch, i) => { const u = i - 2.5, x = cx - u * gap - Math.sign(u) * r * .5; balloon(ctx, x, r * 1.6 + u * u * r * .16 + Math.sin(t * 2 + i) * 4, r, PARTY[i % PARTY.length]!, ch, Math.sin(t * 2 + i) * 4, 2.5); });
}
function drawParty(t: number) { for (let i = 0; i < 9; i++) { const x = w * ((i * .37 + .06) % 1), y = h * 1.15 - ((t * (26 + i * 5) + i * 170) % (h * 1.35)); ctx.globalAlpha = .55; balloon(ctx, x + Math.sin(t + i) * 12, y, 20 + i % 3 * 7, PARTY[i % PARTY.length]!, i % 3 === 0 ? '3' : '', Math.sin(t + i) * 6); } ctx.globalAlpha = 1; }

// ---- end screen
const KEY = 'noy-scores-v1';
const load = (): Score[] => { try { const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(v) ? v.filter((s): s is Score => typeof s?.name === 'string' && typeof s?.score === 'number') : memory; } catch { return memory; } };
let memory: Score[] = [], mine: Score | null = null;
const RANKS: ReadonlyArray<readonly [number, string]> = [[780, 'מלכת הנתיבות בכבודה ובעצמה'], [600, 'נסיכת השרינג'], [350, 'מותג בהשגחה'], [0, 'מתחילה דיאטה ביום ראשון']];
function finish() {
  $('total').textContent = String(game.score); $('rank').textContent = RANKS.find(([n]) => game.score >= n)![1];
  $('detail').textContent = `${game.bites} ביסים` + (game.words === 0 ? '' : game.words === 1 ? ', מזל טוב אחד' : `, ${game.words} פעמים מזל טוב`);
  mine = null; show('save', true); show('who-label', true); board(); go('end'); $('end').scrollTop = 0;
}
function board() {
  $('top').replaceChildren(...load().slice(0, 7).map((s, i) => { const li = document.createElement('li'), a = document.createElement('span'), b = document.createElement('b'); a.textContent = `${i + 1}. ${s.name}`; b.textContent = String(s.score); li.append(a, b); li.classList.toggle('me', !!mine && s.name === mine.name && s.score === mine.score); return li; }));
}
$('save').addEventListener('submit', e => {
  e.preventDefault(); const name = $<HTMLInputElement>('who').value.trim(); if (!name) { $('who').focus(); return; }
  mine = { name, score: game.score }; memory = [...load(), mine].sort((a, b) => b.score - a.score).slice(0, 30);
  try { localStorage.setItem(KEY, JSON.stringify(memory)); } catch { /* private mode: kept for this visit */ }
  show('save', false); show('who-label', false); $('who').blur(); board();
});

// ---- input
// One gesture moves one lane, however long the swipe is: lift the finger to move again.
const SWIPE = 28, TAP = 10;
let px = 0, py = 0, down = false, moved = false;
canvas.addEventListener('pointerdown', e => { if (!e.isPrimary) return; down = true; moved = false; px = e.clientX; py = e.clientY; canvas.setPointerCapture(e.pointerId); if (phase === 'cake') puffAt(e); });
canvas.addEventListener('pointermove', e => {
  if (!down || !e.isPrimary) return; if (phase === 'cake') { puffAt(e); return; }
  const dx = e.clientX - px; if (phase === 'run' && !moved && Math.abs(dx) > SWIPE && Math.abs(dx) > Math.abs(e.clientY - py) * .8) { moved = true; game.steer(dx > 0 ? 1 : -1); }
});
canvas.addEventListener('pointerup', e => {
  if (down && !moved && phase === 'run') { const dx = e.clientX - px; game.steer((Math.abs(dx) > TAP ? dx > 0 : e.clientX > w / 2) ? 1 : -1); }
  down = false;
});
canvas.addEventListener('pointercancel', () => { down = false; });
function puffAt(e: PointerEvent) { if (cake.blow(e.clientX, e.clientY)) { sfx.blow(); blown(); } }
addEventListener('keydown', e => {
  if (phase === 'run' && !paused && !e.repeat && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { game.steer(e.key === 'ArrowRight' ? 1 : -1); e.preventDefault(); }
  if (e.key === 'Escape') setPaused(!paused);
});
$('start').addEventListener('click', () => { if (phase === 'title') void start(); });
$('again').addEventListener('click', () => void start());
$('puff').addEventListener('click', () => { waveAt = clock + .01; });
$('pause').addEventListener('click', () => setPaused(true)); $('resume').addEventListener('click', () => setPaused(false));
$('mute').addEventListener('click', () => { const m = !sfx.muted; sfx.muted = m; song.muted = m; $('mute').setAttribute('aria-pressed', String(m)); $('waves').style.display = m ? 'none' : ''; });
document.addEventListener('visibilitychange', () => { if (document.hidden) { setPaused(true); if (phase === 'end') song.pause(); } });
addEventListener('resize', resize);

// ---- boot
function boot(d: Saved) {
  resize(); face('smile'); $<HTMLInputElement>('who').value = d.who ?? '';
  if (d.phase === 'end') { game.score = d.score ?? 0; game.bites = d.bites ?? 0; game.words = d.words ?? 0; finish(); }
  requestAnimationFrame(frame);
  const go = $<HTMLButtonElement>('start'); go.disabled = true;
  void song.load(p => { go.textContent = `השיר נטען… ${Math.round(p * 100)}%`; }).then(() => { go.disabled = false; go.textContent = START; });
  void document.fonts.load('700 40px Karantina', 'מזל טוב').then(() => document.fonts.ready).then(clearSprites).catch(() => undefined);
}
const hot = window.claude?.hot;
hot?.snapshot(() => ({ phase, score: game.score, bites: game.bites, words: game.words, who: $<HTMLInputElement>('who').value }));
if (hot?.ready) hot.ready(boot); else boot(hot?.data ?? {});
