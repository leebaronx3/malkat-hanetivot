// Everything on screen is drawn here with plain paths. Light comes from the upper left.
export type Ctx = CanvasRenderingContext2D;
export type Mood = 'smile' | 'kiss' | 'wow' | 'joy';
export type SpriteName =
  | 'burger' | 'fries' | 'cake' | 'pasta' | 'icecream' | 'polish'
  | 'camel' | 'sign' | 'sharing' | 'shield' | 'stroller'
  | 'palm' | 'wheat' | 'gifts' | 'bunch';

const TAU = Math.PI * 2;
const p = (c: Ctx, fill: string | CanvasGradient, d: string) => { c.fillStyle = fill; c.fill(new Path2D(d)); };
const line = (c: Ctx, color: string, w: number, d: string) => {
  c.strokeStyle = color; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(new Path2D(d));
};
const oval = (c: Ctx, fill: string | CanvasGradient, x: number, y: number, rx: number, ry = rx, rot = 0) => {
  c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); c.fill();
};
const mirror = (c: Ctx, cx: number, draw: () => void) => {
  draw(); c.save(); c.translate(cx * 2, 0); c.scale(-1, 1); draw(); c.restore();
};
export const text = (c: Ctx, s: string, x: number, y: number, size: number, fill: string, font = 'Karantina', weight = 700) => {
  c.font = `${weight} ${size}px ${font}, Rubik, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.direction = 'rtl'; c.fillStyle = fill; c.fillText(s, x, y);
};
const shine = (c: Ctx, x: number, y: number, r: number, color = '#fff') =>
  p(c, color, `M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`);

const HAIR = '#2e1d18', HAIR_LIGHT = '#5a3a2e', SKIN = '#ecb68f', SKIN_SHADE = '#d6976f', GOLD = '#ffc62e', GOLD_DEEP = '#e8951a';
export const PARTY = ['#ff3f7f', '#17b5b0', '#ffc62e', '#8a4fd8', '#ff7a3d', '#3f8cff'] as const;

/** Balloon with a letter or number. Centre of the balloon at (x, y), radius r. */
export function balloon(c: Ctx, x: number, y: number, r: number, color: string, label = '', sway = 0, string = 2.2) {
  line(c, 'rgba(74,20,60,.45)', Math.max(1, r * .05), `M${x} ${y + r * 1.15}Q${x + r * .35 + sway} ${y + r * 1.7} ${x + sway * .4} ${y + r * string}`);
  oval(c, color, x, y, r * .92, r * 1.1);
  p(c, color, `M${x} ${y + r * 1.02}L${x - r * .16} ${y + r * 1.26}L${x + r * .16} ${y + r * 1.26}Z`);
  c.save(); c.beginPath(); c.ellipse(x, y, r * .92, r * 1.1, 0, 0, TAU); c.clip();
  oval(c, 'rgba(60,0,60,.16)', x + r * .5, y + r * .55, r * 1.0, r * 1.0); c.restore();
  oval(c, 'rgba(255,255,255,.65)', x - r * .42, y - r * .52, r * .16, r * .3, .5);
  if (label) text(c, label, x, y + r * .06, r * 1.35, '#fff', 'Rubik', 900);
}

/** Portrait of Noy, front view, inside a 200 x 226 box: thick arched brows, side glance, full mauve lips. */
export function noyFace(c: Ctx, mood: Mood = 'smile', blink = false) {
  const BROW = '#1f130f', LID = '#24150f', CREASE = '#c08560', LIP_TOP = '#ab5562', LIP_LOW = '#c67480', LIP_LINE = '#74303c';
  // hair behind the shoulders
  p(c, HAIR, 'M100 28C54 28 38 66 38 108C38 150 30 186 17 228L183 228C170 186 162 150 162 108C162 66 146 28 100 28Z');
  // neck, tee, fine chain with one stone
  p(c, SKIN_SHADE, 'M80 150L78 190Q100 208 122 190L120 150Z'); p(c, '#c98560', 'M80 160Q100 182 120 160L120 168Q100 188 80 168Z');
  p(c, '#ffffff', 'M14 228Q22 194 76 182Q100 208 124 182Q178 194 186 228Z'); p(c, '#e6dde8', 'M124 182Q178 194 186 228L152 228Q150 200 124 182Z'); line(c, '#e6dde8', 3, 'M76 183Q100 209 124 183');
  line(c, '#eef0f6', 1.3, 'M80 178Q100 199 120 178'); oval(c, '#ffffff', 100, 190, 2.6); shine(c, 100, 190, 5.5);
  // face
  const FACE = 'M100 47C75 47 60.5 65 57.5 92C54.5 112 55.5 131 64 147C73 162 87 171.5 100 171.5C113 171.5 127 162 136 147C144.5 131 145.5 112 142.5 92C139.5 65 125 47 100 47Z';
  p(c, SKIN, FACE); c.save(); c.clip(new Path2D(FACE));
  c.globalAlpha = .3; p(c, SKIN_SHADE, 'M126 40C140 80 138 140 104 176L160 176L160 40Z');
  for (const x of [70, 130]) { const g = c.createRadialGradient(x, 126, 0, x, 126, 17); g.addColorStop(0, 'rgba(232,104,94,.5)'); g.addColorStop(1, 'rgba(232,104,94,0)'); c.globalAlpha = 1; oval(c, g, x, 126, 17); }
  c.globalAlpha = .3; oval(c, SKIN_SHADE, 100, 162.5, 9, 2.6); c.restore();
  oval(c, '#b0714f', 94, 68, 1.1);
  // brows and eyes; both eyes look the same way
  const up = mood === 'wow' ? 5 : mood === 'joy' ? 2 : 0, gaze = mood === 'wow' ? 0 : 3;
  for (const s of [1, -1] as const) {
    c.save(); if (s < 0) { c.translate(200, 0); c.scale(-1, 1); }
    c.save(); c.translate(0, -up - (mood === 'kiss' && s < 0 ? 4 : 0));
    p(c, BROW, 'M92.6 83.4C85.5 80.6 77.5 78 71 79C66 80 62.4 84.4 60 90.4C66 86.2 72.4 85.2 78.2 85.8C83.6 86.4 88.4 88.2 92 90.6Q94.2 87 92.6 83.4Z'); c.restore();
    if (blink || mood === 'joy') { line(c, LID, 2.8, 'M66 107.5Q78 98.5 91 107.5'); }
    else {
      const EYE = mood === 'wow' ? 'M65.5 107C70 96.5 82 95 91.5 107.5C84 115 72 114.5 65.5 107Z' : 'M65.5 107.5C70 99.5 81 97.5 91.5 107.8C84 113.4 72 113.4 65.5 107.5Z';
      p(c, '#fffaf6', EYE); c.save(); c.clip(new Path2D(EYE)); const ix = 79 + gaze * s;
      oval(c, '#4a2a1b', ix, 105.4, 6.3); oval(c, '#6b4029', ix, 107.4, 4.2, 3.4); oval(c, '#150a07', ix, 105.2, 3); oval(c, '#fff', ix - 2 * s, 103, 1.7);
      c.fillStyle = 'rgba(40,15,10,.22)'; c.fillRect(60, 95, 36, 6.4); c.restore();
      line(c, LID, 2.6, mood === 'wow' ? 'M64.5 106.5C70 96 82 94.5 91.5 107.5' : 'M63.8 106.6C70 98.6 81 96.8 91.5 107.8'); line(c, LID, 1.6, 'M64.5 106.5L61.4 103.6M67.6 103L65.2 99.6');
      line(c, 'rgba(192,133,96,.75)', 1.2, 'M67 99.6C72 94 83 93 90.4 99.6');
    }
    c.restore();
  }
  // nose: straight bridge, rounded tip
  c.save(); c.globalAlpha = .5; line(c, CREASE, 1.8, 'M93.5 97C94 108 92 117 89.5 124'); c.restore();
  c.save(); c.globalAlpha = .28; p(c, SKIN_SHADE, 'M103 98C104 112 107 120 112 128Q108 136 101 135Q104 116 103 98Z'); c.restore();
  line(c, '#bd7c59', 2.1, 'M88.6 126.5C86.4 131 89.4 134.6 93.4 133.2C96.6 137 103.4 137 106.6 133.2C110.6 134.6 113.6 131 111.4 126.5'); oval(c, '#8d4f38', 95.4, 133.4, 2, 1.1, .3); oval(c, '#8d4f38', 104.6, 133.4, 2, 1.1, -.3);
  c.save(); c.globalAlpha = .3; oval(c, '#fff', 98.6, 124.5, 3.2, 2.4); c.restore();
  // mouth
  if (mood === 'kiss') {
    p(c, LIP_LOW, 'M88 147.5C90 161 110 161 112 147.5C106 151 94 151 88 147.5Z'); p(c, LIP_TOP, 'M100 141.4C95 135.4 85.6 140 88 147.5C93 151 107 151 112 147.5C114.4 140 105 135.4 100 141.4Z');
    line(c, LIP_LINE, 1.5, 'M90 147.8Q100 151.6 110 147.8'); line(c, 'rgba(116,48,60,.45)', 1, 'M96 152.6L95.4 156M100 153L100 157M104 152.6L104.6 156M97 141.6L96.6 145M103 141.6L103.4 145');
  } else if (mood === 'wow') {
    oval(c, LIP_LOW, 100, 150.5, 11, 11.5); p(c, LIP_TOP, 'M89 150C89 141 95 138 100 140.6C105 138 111 141 111 150Z'); oval(c, '#54131f', 100, 150.5, 6.4, 7);
  } else if (mood === 'joy') {
    p(c, LIP_LOW, 'M78.5 144.5C87 145 113 145 121.5 144.5C117.5 158.5 109 164 100 164C91 164 82.5 158.5 78.5 144.5Z'); p(c, LIP_TOP, 'M78.5 144.5C86 141 93 138.6 97 138.6Q100 140.6 103 138.6C107 138.6 114 141 121.5 144.5C114 148.6 86 148.6 78.5 144.5Z');
    p(c, '#fff', 'M83.5 146Q100 149.4 116.5 146C112.6 154.6 107 157.8 100 157.8C93 157.8 87.4 154.6 83.5 146Z'); line(c, 'rgba(190,125,95,.8)', 1.5, 'M76.6 141Q74.8 145 77.4 148.4M123.4 141Q125.2 145 122.6 148.4');
  } else {
    p(c, LIP_LOW, 'M78.5 145C87 149 94 150 100 150.4C106 150 113 149 121.5 145C117.5 156 109 161.4 100 161.4C91 161.4 82.5 156 78.5 145Z'); p(c, LIP_TOP, 'M78.5 145C86 142.6 92.5 140 96.6 140C98.4 140 99.4 141.6 100 141.6C100.6 141.6 101.6 140 103.4 140C107.5 140 114 142.6 121.5 145C113 149.8 106 150.4 100 150.8C94 150.4 87 149.8 78.5 145Z');
    line(c, LIP_LINE, 1.6, 'M77.4 143.6C85 149.4 94 150.2 100 150.8C106 150.2 115 149.4 122.6 143.6'); c.save(); c.globalAlpha = .38; oval(c, '#fff', 98, 155.2, 7, 1.8); c.restore();
    line(c, 'rgba(190,125,95,.8)', 1.4, 'M75.4 140.4Q74 143.4 76 146M124.6 140.4Q126 143.4 124 146');
  }
  // small hoops at the jaw, then hair swept off the forehead with one side falling forward
    p(c, HAIR, 'M106 31C68 28 42 60 42 108C42 150 34 190 20 222Q38 238 54 225C63 190 51.5 150 51.6 124C51.6 94 64 62 106 47Z');
  p(c, HAIR, 'M102 31C138 29 157 60 158 106C159 138 157 164 165 192C171 212 164 229 151 231C139 214 136 190 142.5 162C148 142 148.6 118 146 102C142 76 128 57 102 47Z');
  const strand = '#5b3d31'; c.save(); c.globalAlpha = .85;
  line(c, strand, 1.8, 'M98 37Q57 52 48 104Q49 158 37 210'); line(c, strand, 1.2, 'M90 46Q59 66 50.4 108M45 150Q42 184 30 214'); line(c, strand, 1.8, 'M112 37Q147 54 152.4 104Q153 156 155 206'); line(c, strand, 1.2, 'M120 46Q143 66 149 104M149 152Q144 184 151 218');
  c.restore(); for (const x of [57, 143]) { c.strokeStyle = '#eef0f6'; c.lineWidth = 2.6; c.beginPath(); c.arc(x, 145, 5, 0, TAU); c.stroke(); }
  crown(c, 101, 44, 1);
}

export function crown(c: Ctx, x: number, y: number, s: number) {
  c.save(); c.translate(x, y); c.scale(s, s);
  p(c, GOLD, 'M-34 4L-42 -32L-20 -14L0 -44L20 -14L42 -32L34 4Q0 -8 -34 4Z');
  p(c, GOLD_DEEP, 'M0 -44L20 -14L42 -32L34 4Q17 -3 6 -3Z');
  p(c, '#fff3b8', 'M-34 4L-42 -32L-37 -28L-29 2Z');
  oval(c, '#ff3f7f', 0, -14, 5.5); oval(c, '#17b5b0', -21, -8, 3.6); oval(c, '#17b5b0', 21, -8, 3.6);
  oval(c, '#fff3b8', 0, -46, 4.5); oval(c, '#fff3b8', -42, -34, 3.8); oval(c, '#fff3b8', 42, -34, 3.8);
  c.restore();
}

/** Noy from behind, running. Origin at her feet, about 300 units tall. `run` is the stride phase in radians. */
export function noyRun(c: Ctx, run: number, lean: number, hurt: boolean) {
  const s = Math.sin(run), bob = Math.abs(Math.cos(run)) * 9;
  c.save(); c.translate(0, -bob); c.rotate(lean * .16);
  // legs: the lifted foot shortens
  for (const side of [-1, 1] as const) {
    const up = Math.max(0, s * side), x = side * 19, foot = -4 - up * 46 + bob;
    line(c, side < 0 ? SKIN : SKIN_SHADE, 22, `M${x} -96Q${x + side * 4} -58 ${x} ${foot - 8}`);
    p(c, '#a86f5c', `M${x - 13} ${foot - 6}Q${x} ${foot - 16} ${x + 13} ${foot - 6}L${x + 12} ${foot + 5}Q${x} ${foot + 10} ${x - 12} ${foot + 5}Z`);
  }
  // satin skirt
  const w = s * 6;
  p(c, '#fbf3e6', `M-38 -160L38 -160Q50 -118 ${52 + w} -80Q0 -64 ${-52 + w} -80Q-50 -118 -38 -160Z`);
  p(c, '#e2d2bd', `M12 -160L38 -160Q50 -118 ${52 + w} -80Q36 -72 ${22 + w} -71Q28 -120 12 -160Z`);
  line(c, '#fffdf8', 5, `M-22 -148Q-32 -112 ${-32 + w} -84`);
  // arms
  for (const side of [-1, 1] as const) {
    const sw = s * side * 18;
    line(c, side < 0 ? SKIN : SKIN_SHADE, 16, `M${side * 46} -206Q${side * 66} -176 ${side * 56} ${-150 + sw}`);
    oval(c, side < 0 ? SKIN : SKIN_SHADE, side * 55, -146 + sw, 9); 
    for (let i = -1; i < 2; i++) oval(c, '#ff5f9a', side * 55 + i * 5, -138 + sw, 2.4, 3.4);
  }
  // tee
  p(c, '#ffffff', 'M-34 -232Q-62 -228 -62 -194L-44 -186L-42 -150Q0 -140 42 -150L44 -186L62 -194Q62 -228 34 -232Z');
  p(c, '#e4dae6', 'M20 -234L34 -232Q62 -228 62 -194L44 -186L42 -150Q30 -146 18 -145Q34 -190 20 -234Z');
  // birthday sash
  p(c, '#ff3f7f', 'M-40 -232L-22 -234L44 -166L42 -150Z');
  // head and long swinging hair
  oval(c, SKIN, 0, -256, 26, 30);
  const h = -s * 12 - lean * 14;
  p(c, HAIR, `M0 -304C-40 -304 -44 -268 -42 -240C-41 -210 ${-44 + h} -178 ${-34 + h} -152Q${h} -134 ${34 + h} -152C${44 + h} -178 41 -210 42 -240C44 -268 40 -304 0 -304Z`);
  line(c, HAIR_LIGHT, 4, `M-20 -290Q-32 -250 ${-24 + h} -166`); line(c, HAIR_LIGHT, 3, `M4 -294Q0 -240 ${4 + h} -158`); line(c, HAIR_LIGHT, 3, `M22 -288Q32 -246 ${24 + h} -170`);
  crown(c, 0, -292, .86);
  if (hurt) for (let i = 0; i < 3; i++) shine(c, Math.cos(run + i * 2.1) * 48, -330 + Math.sin(run + i * 2.1) * 10, 11, GOLD);
  c.restore();
}

export function gaia(c: Ctx, x: number, y: number, s: number) {
  c.save(); c.translate(x, y); c.scale(s, s);
  p(c, '#e6cba6', 'M-34 64Q-38 26 0 24Q38 26 34 64Z'); 
  for (let i = -24; i <= 24; i += 8) line(c, '#cfae83', 1.8, `M${i} 32L${i * 1.15} 62`);
  oval(c, '#f6c5a4', 0, 0, 33, 31); c.save(); c.globalAlpha = .4; oval(c, '#f0705f', -20, 9, 7, 5); oval(c, '#f0705f', 20, 9, 7, 5); c.restore();
  p(c, HAIR, 'M-34 -2C-40 -36 -20 -44 -12 -40L-16 -52L-2 -42L4 -56L10 -41L22 -50L20 -37C38 -32 38 -12 34 -2C30 -14 24 -18 20 -20L14 -10L8 -21L0 -9L-7 -21L-14 -10L-21 -19C-28 -14 -32 -8 -34 -2Z');
  oval(c, '#2a2220', -12, 2, 4.6, 5.4); oval(c, '#2a2220', 12, 2, 4.6, 5.4); oval(c, '#fff', -13.4, 0, 1.7); oval(c, '#fff', 10.6, 0, 1.7);
  line(c, '#a9485a', 2.8, 'M-8 13Q0 21 8 13');
  c.restore();
}

// Sprites live in a 200 x 200 box and stand on its bottom edge.
const draw: Record<SpriteName, (c: Ctx) => void> = {
  burger(c) {
    p(c, '#d98a35', 'M26 158Q26 186 56 186L144 186Q174 186 174 158Z'); p(c, '#b96f22', 'M118 158L174 158Q174 186 144 186L108 186Q122 176 118 158Z');
    p(c, '#5d2c1d', 'M22 136Q22 126 36 126L164 126Q178 126 178 136L178 146Q178 160 164 160L36 160Q22 160 22 146Z');
    p(c, '#ffd23f', 'M24 118L176 118L152 128L136 146L116 128L70 128L54 140L42 128Z');
    p(c, '#e8433a', 'M30 104L170 104Q176 118 164 120L36 120Q24 118 30 104Z');
    p(c, '#6cc04a', 'M18 104Q26 92 40 98Q56 90 72 98Q88 90 102 98Q118 90 132 98Q148 90 162 98Q176 92 182 104Q172 114 158 108Q144 116 130 108Q114 116 100 108Q84 116 70 108Q54 116 42 108Q28 114 18 104Z');
    p(c, '#efa648', 'M26 94Q26 34 100 34Q174 34 174 94Q100 102 26 94Z'); p(c, '#d98a35', 'M128 38Q174 50 174 94Q152 97 128 98Q152 70 128 38Z');
    oval(c, 'rgba(255,255,255,.45)', 66, 58, 20, 9, -.5);
    for (const [x, y] of [[92, 52], [118, 60], [80, 74], [106, 78], [136, 78], [54, 82]] as const) oval(c, '#fff3cf', x, y, 5, 3.2, .5);
  },
  fries(c) {
    [[52, 40, -.16], [74, 26, -.06], [98, 34, .02], [120, 22, .06], [144, 38, .15], [62, 62, -.08], [88, 56, 0], [112, 58, .04], [134, 64, .1]].forEach(([x, y, r], i) => {
      c.save(); c.translate(x!, 120); c.rotate(r!); p(c, i % 2 ? '#ffd23f' : '#ffc01f', `M-9 ${y! - 120}L9 ${y! - 120}L9 20L-9 20Z`); p(c, '#e79f12', `M3 ${y! - 120}L9 ${y! - 120}L9 20L3 20Z`); c.restore();
    });
    p(c, '#ff3f7f', 'M34 96Q100 130 166 96L150 188L50 188Z'); p(c, '#d6215f', 'M132 110Q152 104 166 96L150 188L118 188Z');
    p(c, '#fff', 'M100 164C78 148 80 132 90 132C96 132 100 138 100 141C100 138 104 132 110 132C120 132 122 148 100 164Z');
  },
  cake(c) {
    p(c, '#f6d3a2', 'M22 108L178 86L178 172L22 188Z'); p(c, '#ff7fae', 'M22 138L178 118L178 132L22 152Z');
    p(c, '#ff3f7f', 'M22 108Q86 34 178 62L178 90Q168 104 158 90Q148 112 136 94Q124 116 112 98Q98 122 86 102Q74 126 62 106Q48 128 38 110Q28 120 22 108Z');
    p(c, '#ff86b0', 'M34 100Q92 46 168 66Q96 62 34 100Z');
    p(c, '#17b5b0', 'M110 24L122 22L124 66L112 68Z'); line(c, '#fff', 3, 'M111 36L123 30M112 50L124 44'); p(c, '#ffb01f', 'M116 -2Q128 12 117 20Q106 14 116 -2Z');
    oval(c, '#d5173f', 70, 62, 13); oval(c, '#fff', 66, 57, 3.4);
  },
  pasta(c) {
    oval(c, '#d9cfe0', 100, 158, 86, 28); oval(c, '#fff', 100, 150, 86, 28); oval(c, '#eee4f0', 100, 148, 62, 18);
    p(c, '#f2bd4e', 'M42 146Q42 84 100 78Q158 84 158 146Q100 168 42 146Z');
    for (let i = 0; i < 7; i++) line(c, i % 2 ? '#ffdd83' : '#dd9c2c', 5, `M${48 + i * 5} ${140 - i * 6}Q100 ${168 - i * 15} ${152 - i * 5} ${140 - i * 6}`);
    p(c, '#d8372c', 'M58 100Q72 66 100 64Q130 66 142 100Q128 118 116 104Q102 122 88 106Q72 118 58 100Z'); oval(c, '#ff8069', 84, 82, 12, 5, -.4);
    oval(c, '#8b3a22', 112, 74, 15); oval(c, '#a9502f', 108, 70, 8); p(c, '#4fae3d', 'M84 62Q70 40 92 42Q104 52 84 62Z');
  },
  icecream(c) {
    p(c, '#e2a04b', 'M64 112L136 112L100 194Z'); p(c, '#c2802e', 'M112 112L136 112L100 194Z'); line(c, '#b9742a', 3, 'M76 116L112 164M96 114L120 146M124 116L88 166M104 114L80 148');
    oval(c, '#8a4fd8', 76, 92, 32); oval(c, '#17c3bd', 126, 92, 32); oval(c, '#ff7fae', 100, 58, 36); oval(c, 'rgba(255,255,255,.5)', 86, 42, 12, 7, -.6);
    oval(c, '#d5173f', 104, 20, 11); line(c, '#3c7d2c', 3, 'M104 10Q108 0 120 0');
  },
  polish(c) {
    p(c, '#33203a', 'M80 12Q100 4 120 12L124 88L76 88Z'); p(c, '#5c4168', 'M84 14L92 12L92 88L80 88Z');
    p(c, '#ff3f7f', 'M58 100Q58 86 76 86L124 86Q142 86 142 100L150 172Q150 190 132 190L68 190Q50 190 50 172Z'); p(c, '#d6215f', 'M118 86L124 86Q142 86 142 100L150 172Q150 190 132 190L112 190Q130 140 118 86Z');
    p(c, 'rgba(255,255,255,.55)', 'M68 100L78 98L72 176L62 172Z'); shine(c, 104, 138, 19); shine(c, 158, 74, 15, GOLD); shine(c, 40, 64, 12, GOLD);
  },
  camel(c) {
    for (const x of [62, 82, 108, 128]) p(c, x === 82 || x === 108 ? '#a8713c' : '#c98c4d', `M${x} 130L${x + 14} 130L${x + 12} 190L${x} 190Z`);
    p(c, '#a8713c', 'M58 76Q72 28 100 28Q128 28 142 76Z');
    oval(c, '#dca25f', 100, 112, 52, 42); p(c, '#c98c4d', 'M118 72Q152 82 152 112Q150 150 112 154Q142 116 118 72Z');
    p(c, '#ff3f7f', 'M50 100Q100 128 150 100L152 114Q100 144 48 114Z'); for (let x = 58; x < 150; x += 14) oval(c, GOLD, x, 124 + 8 * Math.sin((x - 48) / 104 * Math.PI), 4.5);
    p(c, '#dca25f', 'M80 60L120 60L118 122Q100 132 82 122Z');
    mirror(c, 100, () => { p(c, '#c98c4d', 'M72 48Q54 38 52 52Q58 64 74 60Z'); });
    p(c, '#edbd80', 'M66 54Q68 28 100 28Q132 28 134 54Q134 78 126 98Q118 116 100 116Q82 116 74 98Q66 78 66 54Z');
    p(c, '#f8dcb2', 'M76 92Q100 78 124 92Q124 118 100 118Q76 118 76 92Z'); oval(c, '#7b4a24', 91, 95, 3.4, 4.4, .4); oval(c, '#7b4a24', 109, 95, 3.4, 4.4, -.4); line(c, '#7b4a24', 3, 'M88 106Q100 113 112 106');
    mirror(c, 100, () => { oval(c, '#fff', 84, 62, 10, 9); oval(c, '#2a1710', 85, 64, 5); p(c, '#c98c4d', 'M72 62Q84 48 96 62Q84 58 72 62Z'); line(c, '#2a1710', 2.6, 'M72 61L66 57M75 57L70 51M81 54L78 48'); });
    p(c, '#17b5b0', 'M76 34L104 -12L126 32Q100 42 76 34Z'); p(c, '#0e8f8c', 'M104 -12L126 32Q118 36 110 37Z'); oval(c, GOLD, 96, 16, 4.4); oval(c, '#fff', 108, 26, 4); oval(c, '#ff3f7f', 104, -12, 8);
  },
  sign(c) {
    for (const x of [38, 150]) { p(c, '#7a4a2a', `M${x} 60L${x + 12} 60L${x + 12} 192L${x} 192Z`); }
    p(c, '#fff', 'M8 44Q8 34 18 34L182 34Q192 34 192 44L192 138Q192 148 182 148L18 148Q8 148 8 138Z'); 
    c.save(); c.beginPath(); c.rect(8, 34, 184, 18); c.rect(8, 130, 184, 18); c.clip();
    for (let x = -20; x < 220; x += 32) p(c, '#e8262f', `M${x} 34L${x + 16} 34L${x + 2} 52L${x - 14} 52ZM${x} 130L${x + 16} 130L${x + 2} 148L${x - 14} 148Z`); c.restore();
    text(c, 'דיאטה!', 100, 76, 50, '#c5122a'); text(c, 'מיום ראשון', 100, 112, 32, '#4a143c');
  },
  sharing(c) {
    oval(c, 'rgba(255,198,46,.55)', 100, 100, 98); oval(c, '#cfc4d8', 100, 108, 80); oval(c, '#fff', 100, 101, 80); oval(c, '#f1e7f4', 100, 101, 58);
    const fork = (r: number) => { c.save(); c.translate(100, 100); c.rotate(r); p(c, '#6b7790', 'M-5 -8L5 -8L7 74Q0 82 -7 74Z'); p(c, '#6b7790', 'M-16 -62L-10 -62L-10 -34L-3 -34L-3 -62L3 -62L3 -34L10 -34L10 -62L16 -62L16 -26Q14 -6 0 -6Q-14 -6 -16 -26Z'); c.restore(); };
    fork(.75); fork(-.75);
    p(c, '#ff3f7f', 'M4 134L196 134L184 156L196 178L4 178L16 156Z'); text(c, 'שרינג', 100, 157, 44, '#fff');
  },
  shield(c) { oval(c, 'rgba(255,127,174,.55)', 100, 100, 98); c.save(); c.translate(14, 8); c.scale(.86, .86); draw.polish(c); c.restore(); },
  stroller(c) {
    oval(c, 'rgba(255,198,46,.5)', 100, 100, 98);
    oval(c, '#33203a', 58, 176, 16); oval(c, '#33203a', 142, 176, 16); oval(c, '#cfc4d8', 58, 176, 7); oval(c, '#cfc4d8', 142, 176, 7);
    p(c, '#0e8f8c', 'M30 84Q34 14 100 12Q166 14 170 84Z'); p(c, '#17b5b0', 'M42 84Q48 26 100 24Q152 26 158 84Z');
    gaia(c, 100, 82, 1.0);
    p(c, '#17b5b0', 'M26 112Q100 132 174 112L160 160Q100 176 40 160Z'); p(c, '#0e8f8c', 'M130 121Q156 118 174 112L160 160Q146 164 128 166Z');
    p(c, '#fff', 'M100 160C82 146 84 132 92 132C97 132 100 137 100 140C100 137 103 132 108 132C116 132 118 146 100 160Z');
  },
  palm(c) {
    p(c, '#8d5a34', 'M92 200Q100 130 90 66L106 64Q118 130 112 200Z'); p(c, '#6f4426', 'M104 200Q112 130 102 65L106 64Q118 130 112 200Z');
    for (const [r, k] of [[-2.7, .95], [-2.1, 1], [-1.2, .9], [-.4, 1], [.2, .95], [2.95, .85], [-1.65, .8]] as const) { c.save(); c.translate(98, 66); c.rotate(r); c.scale(k, 1); p(c, '#2f9a55', 'M0 -6Q56 -34 96 14Q54 -4 0 8Z'); p(c, '#1f7a45', 'M0 2Q54 -8 96 14Q54 2 0 8Z'); c.restore(); }
    oval(c, '#e08a2a', 92, 74, 7); oval(c, '#e08a2a', 106, 76, 7);
  },
  wheat(c) {
    for (let i = 0; i < 9; i++) {
      const x = 20 + i * 20, t = x + (i - 4) * 7, y = 74 + (i * 37 % 32); line(c, i % 2 ? '#86a83a' : '#a9b83f', 5, `M${100 + (x - 100) * .7} 200Q${x} 150 ${t} ${y + 20}`);
      c.save(); c.translate(t, y); c.rotate((i - 4) * .1); for (let k = 0; k < 4; k++) { oval(c, '#f0c24a', -6, k * 11 - 8, 5, 9, -.5); oval(c, '#d99e2b', 6, k * 11 - 8, 5, 9, .5); } oval(c, '#f7d775', 0, -20, 5, 10); c.restore();
    }
  },
  gifts(c) {
    p(c, '#17b5b0', 'M20 96L128 96L128 196L20 196Z'); p(c, '#0e8f8c', 'M100 96L128 96L128 196L100 196Z'); p(c, GOLD, 'M62 96L82 96L82 196L62 196Z'); line(c, GOLD, 9, 'M72 94Q36 60 50 88Q58 96 72 94Q108 60 94 88Q86 96 72 94');
    p(c, '#ff3f7f', 'M104 134L188 134L188 198L104 198Z'); p(c, '#d6215f', 'M168 134L188 134L188 198L168 198Z'); p(c, '#fff', 'M138 134L152 134L152 198L138 198Z'); line(c, '#fff', 7, 'M145 132Q116 106 128 128Q134 134 145 132Q174 106 162 128Q156 134 145 132');
  },
  bunch(c) {
    line(c, 'rgba(74,20,60,.5)', 2.4, 'M54 60Q80 140 100 200M100 40Q104 130 100 200M148 66Q120 140 100 200');
    balloon(c, 54, 58, 36, '#17b5b0', '', 0, 1.2); balloon(c, 148, 62, 36, '#ffc62e', '', 0, 1.2); balloon(c, 100, 42, 40, '#ff3f7f', '', 0, 1.2);
  },
};

const PAD = 24, BOX = 200 + PAD * 2;
const cache = new Map<SpriteName, HTMLCanvasElement>();
export function clearSprites() { cache.clear(); }
/** Draws a sprite standing at (x, y), `size` px for its 200-unit box. Rendered once, then reused. */
export function sprite(c: Ctx, name: SpriteName, x: number, y: number, size: number) {
  let img = cache.get(name);
  if (!img) {
    img = document.createElement('canvas'); const res = 1.7; img.width = img.height = Math.round(BOX * res);
    const g = img.getContext('2d')!; g.scale(res, res); g.translate(PAD, PAD); draw[name](g); cache.set(name, img);
  }
  const k = size / 200; c.drawImage(img, x - (100 + PAD) * k, y - (200 + PAD) * k, BOX * k, BOX * k);
}
