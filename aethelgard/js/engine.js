'use strict';
// ===== Motor: tela 320x224, entrada, widgets assíncronos, som e save =====
const W = 320, H = 224, SAVE_KEY = 'aethelgard-save-v1';
// O jogo desenha num buffer lógico 320x224; o canvas visível só amplia esse buffer
// por um fator inteiro, medido em pixels físicos (devicePixelRatio).
const cv = document.getElementById('game');
const vctx = cv.getContext('2d');
const buf = document.createElement('canvas');
buf.width = W; buf.height = H;
const ctx = buf.getContext('2d');
function fit() {
  const dpr = window.devicePixelRatio || 1;
  const reserved = matchMedia('(pointer: coarse)').matches ? 200 : 34;
  const availW = Math.floor(innerWidth * dpr), availH = Math.floor((innerHeight - reserved) * dpr);
  const scale = Math.max(1, Math.floor(Math.min(availW / W, availH / H)));
  cv.width = W * scale; cv.height = H * scale;
  cv.style.width = cv.width / dpr + 'px'; cv.style.height = cv.height / dpr + 'px';
  cv.style.left = Math.max(0, Math.floor((availW - cv.width) / 2)) / dpr + 'px';
  cv.style.top = Math.max(0, Math.floor((availH - cv.height) / 2)) / dpr + 'px';
}
addEventListener('resize', fit); fit();
// toque no canvas, já convertido para coordenadas do buffer 320x224 (consumido por quem estiver no topo)
cv.addEventListener('pointerdown', e => {
  const r = cv.getBoundingClientRect();
  G.tap = { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
});

const G = { widgets: [], busy: 0, frame: 0, battle: null, S: null, scene: 'title', cache: {}, muted: false, fade: 0 };
const keys = {}, pressed = [], inp = {};
const KEYMAP = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right', KeyZ: 'ok', Enter: 'ok', Space: 'ok', KeyX: 'no', Escape: 'no', Backspace: 'no'
};
function keyDown(k, rep) { if (!rep || k === 'up' || k === 'down') pressed.push(k); keys[k] = true; }
function keyUp(k) { keys[k] = false; }
addEventListener('keydown', e => {
  if (e.code === 'KeyM') { G.muted = !G.muted; return; }
  const k = KEYMAP[e.code]; if (!k) return;
  e.preventDefault(); keyDown(k, e.repeat);
});
addEventListener('keyup', e => { const k = KEYMAP[e.code]; if (k) keyUp(k); });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
document.querySelectorAll('#pad button').forEach(b => {
  const k = b.dataset.k;
  b.addEventListener('pointerdown', e => { e.preventDefault(); keyDown(k, false); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.addEventListener(ev, () => keyUp(k)));
});

// ----- som -----
let ac = null;
function sfx(f = 440, d = .08, type = 'square', v = .05, slide = 0) {
  if (G.muted) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.linearRampToValueAtTime(Math.max(30, f + slide), t + d);
    g.gain.setValueAtTime(v, t); g.gain.linearRampToValueAtTime(0, t + d);
    o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + d + .02);
  } catch (e) { /* sem áudio */ }
}

// ----- cores -----
function hexRgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function rgbHex(r, g, b) { return '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join(''); }
function shade(h, f) { const [r, g, b] = hexRgb(h); return rgbHex(r * f, g * f, b * f); }
// rampa com desvio de matiz: sombra puxa para o azul, luz puxa para o amarelo
function ramp(h, f) {
  const [r, g, b] = hexRgb(h), k = f < 1 ? 1 - f : 0, l = f > 1 ? f - 1 : 0;
  return rgbHex(r * f - 20 * k + 30 * l, g * f - 5 * k + 22 * l, b * f + 28 * k - 10 * l);
}
function mix(a, b, t) { const A = hexRgb(a), B = hexRgb(b); return rgbHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); }
function hash(x, y) { let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return (n ^ (n >>> 16)) >>> 0; }
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

// ----- desenho -----
function rect(x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }

// ----- fonte em bitmap: cada letra é desenhada uma vez, sem meio-tom, e reaproveitada -----
// Jersey 10 a 16px cai exata na grade de pixels (VT323 a 16px deformava as letras).
const GAME_FONT = '16px "Jersey 10"';
const ARROWS = {
  '◀': [[3, 4, 1, 7], [2, 5, 1, 5], [1, 6, 1, 3], [0, 7, 1, 1]],
  '▶': [[0, 4, 1, 7], [1, 5, 1, 5], [2, 6, 1, 3], [3, 7, 1, 1]],
  '▼': [[0, 6, 7, 1], [1, 7, 5, 1], [2, 8, 3, 1], [3, 9, 1, 1]],
  '▲': [[3, 5, 1, 1], [2, 6, 3, 1], [1, 7, 5, 1], [0, 8, 7, 1]]
};
let GLYPHS = {}, ADVS = {}, fontSpec = null;
const mctx = document.createElement('canvas').getContext('2d');
function pickFont() {
  const ok = document.fonts && document.fonts.check && document.fonts.check(GAME_FONT);
  fontSpec = ok ? { f: GAME_FONT, dy: 3 } : { f: '10px monospace', dy: 5 };
}
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { GLYPHS = {}; ADVS = {}; fontSpec = null; });
function adv(ch) {
  if (ADVS[ch] != null) return ADVS[ch];
  if (ARROWS[ch]) return ADVS[ch] = 8;
  if (!fontSpec) pickFont();
  mctx.font = fontSpec.f;
  return ADVS[ch] = Math.max(1, Math.ceil(mctx.measureText(ch).width - .05)) + (ch === "1" ? 1 : 0); // o "1" da fonte cola no dígito seguinte
}
function glyph(ch, color) {
  const id = color + ch;
  if (GLYPHS[id]) return GLYPHS[id];
  if (!fontSpec) pickFont();
  const c = document.createElement('canvas'); c.width = adv(ch) + 3; c.height = 20;
  const x = c.getContext('2d');
  x.font = fontSpec.f; x.textBaseline = 'top'; x.fillStyle = color; x.fillText(ch, 0, fontSpec.dy);
  const img = x.getImageData(0, 0, c.width, c.height), d = img.data;
  for (let i = 3; i < d.length; i += 4) d[i] = d[i] >= 128 ? 255 : 0;
  x.putImageData(img, 0, 0);
  return GLYPHS[id] = c;
}
function text(str, x, y, c = '#e8f4ff', align = 'left', size = 16) {
  str = String(str);
  const k = Math.max(1, Math.round(size / 16)), w = measure(str) * k;
  x = Math.round(align === 'center' ? x - w / 2 : align === 'right' ? x - w : x); y = Math.round(y);
  let gx = x;
  for (let i = 0; i < str.length; i++) {
    const ch = str[i], cur = gx; gx += adv(ch) * k;
    if (ch === ' ') continue;
    if (ARROWS[ch]) { ctx.fillStyle = c; for (const [a, b, ww, hh] of ARROWS[ch]) ctx.fillRect(cur + a * k, y + b * k, ww * k, hh * k); continue; }
    const g = glyph(ch, c);
    ctx.drawImage(g, cur, y - 2 * k, g.width * k, g.height * k);
  }
}
function pxCircle(cx, cy, r, c) {
  let x = r, y = 0, e = 1 - r; ctx.fillStyle = c;
  while (x >= y) {
    for (const [a, b] of [[x, y], [y, x], [-x, y], [-y, x], [x, -y], [y, -x], [-x, -y], [-y, -x]]) ctx.fillRect(cx + a, cy + b, 1, 1);
    y++; if (e < 0) e += 2 * y + 1; else { x--; e += 2 * (y - x) + 1; }
  }
}
function pxLine(x0, y0, x1, y1, c) {
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let e = dx + dy; ctx.fillStyle = c;
  for (;;) {
    ctx.fillRect(x0, y0, 1, 1);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * e;
    if (e2 >= dy) { e += dy; x0 += sx; }
    if (e2 <= dx) { e += dx; y0 += sy; }
  }
}
function panel(x, y, w, h) {
  rect(x, y, w, h, '#05090d'); rect(x + 1, y + 1, w - 2, h - 2, '#cfeef6'); rect(x + 2, y + 2, w - 4, h - 4, '#0e1a26');
}
function measure(s) { let w = 0; for (const ch of String(s)) w += adv(ch); return w; }
function wrap(str, maxW) {
  const out = [];
  for (const para of String(str).split('\n')) {
    let line = '';
    for (const word of para.split(' ')) {
      const t = line ? line + ' ' + word : word;
      if (measure(t) > maxW && line) { out.push(line); line = word; } else line = t;
    }
    out.push(line);
  }
  return out;
}

// ----- sprites (matriz de caracteres -> canvas em cache) -----
const BASEP = { o: '#141018', s: '#f0c090', e: '#20283a', b: '#4a3020', w: '#ffffff' };
// Scale2x (EPX): dobra o modelo arredondando as diagonais, sem inventar cores
function scale2x(rows) {
  const g = (x, y) => (rows[y] && rows[y][x]) || '.', out = [];
  for (let y = 0; y < rows.length; y++) {
    let a = '', b = '';
    for (let x = 0; x < rows[0].length; x++) {
      const P = g(x, y), A = g(x, y - 1), B = g(x + 1, y), C = g(x - 1, y), D = g(x, y + 1);
      a += (C === A && C !== D && A !== B ? A : P) + (A === B && A !== C && B !== D ? B : P);
      b += (D === C && D !== B && C !== A ? C : P) + (B === D && B !== A && D !== C ? D : P);
    }
    out.push(a, b);
  }
  return out;
}
// Chefes: modelo dobrado (24x32) numa área de 32x36, mais as peças que só aquele chefe tem.
// Peças: ['r',x,y,w,h,cor] retângulo; ['b',...] idem, só onde está vazio (fica atrás); ['ring',cx,cy,raio,cor].
function sprRows(key) {
  const d = SP[key];
  if (!d.big && !d.parts) return SPR[d.t];
  if (d._rows) return d._rows;
  // chefes: modelo dobrado com margem de 4; comuns com peças: modelo normal com margem de 2 (3 em cima)
  const s = d.big ? scale2x(SPR[d.t]) : SPR[d.t], px = d.big ? 4 : 2, py = d.big ? 4 : 3;
  const GW = s[0].length + px * 2, GH = s.length + py, g = [];
  for (let y = 0; y < GH; y++) g.push(new Array(GW).fill('.'));
  s.forEach((row, y) => { for (let x = 0; x < row.length; x++) g[y + py][x + px] = row[x]; });
  const put = (x, y, ch, behind) => { if (g[y] && x >= 0 && x < GW && (!behind || g[y][x] === '.')) g[y][x] = ch; };
  for (const op of d.big || d.parts) {
    if (op[0] === 'ring') { for (let a = 0; a < 96; a++) put(Math.round(op[1] + Math.cos(a * Math.PI / 48) * op[3]), Math.round(op[2] + Math.sin(a * Math.PI / 48) * op[3]), op[4], true); continue; }
    for (let y = op[2]; y < op[2] + op[4]; y++) for (let x = op[1]; x < op[1] + op[3]; x++) put(x, y, op[5], op[0] === 'b');
  }
  return d._rows = g.map(r => r.join(''));
}
function spr(key, v = 'n') {
  const id = 'spr|' + key + '|' + v;
  if (G.cache[id]) return G.cache[id];
  const d = SP[key], rows = sprRows(key), wd = rows[0].length, c = document.createElement('canvas');
  c.width = wd; c.height = rows.length;
  const x = c.getContext('2d');
  const at = (i, j) => (rows[j] && rows[j][i]) || '.';
  const edge = q => q === '.' || q === 'o';
  const base = q => d.p[q] || BASEP[q] || '#ff00ff';
  for (let j = 0; j < rows.length; j++) for (let i = 0; i < wd; i++) {
    let ch = rows[j][i];
    if (!ch || ch === '.') continue;
    if (v === 'up' && (ch === 's' || ch === 'e') && j < 7) ch = 'h';
    let col = base(ch);
    if (ch === 'o') {
      // contorno colorido: versão escura da cor vizinha, em vez de preto puro
      const n = [at(i, j + 1), at(i + 1, j), at(i - 1, j), at(i, j - 1)].find(q => !edge(q));
      if (n) col = ramp(base(n), .32);
    } else if (ch !== 'e' && ch !== 'w') {
      // luz vinda de cima e da esquerda
      const lit = edge(at(i - 1, j)) || edge(at(i, j - 1)), dark = edge(at(i + 1, j)) || edge(at(i, j + 1));
      if (lit && !dark) col = ramp(col, 1.18); else if (dark && !lit) col = ramp(col, .74);
    }
    if (v === 'frozen') col = mix(col, '#9fe8f8', .55);
    if (v === 'ghost') col = mix(col, '#e8d8ff', .65);
    if (v === "crystal" && i >= wd / 2 && ch !== "o") col = (hash(i, j) & 1) ? '#9ff6ff' : '#5fc8e0';
    if (v === 'vcrystal' && ch !== 'o') col = (hash(i, j) & 1) ? '#c8a0ff' : '#8a60d0';
    x.fillStyle = col; x.fillRect(i, j, 1, 1);
  }
  return G.cache[id] = c;
}
function drawSpr(c, x, y, s = 1) { ctx.drawImage(c, Math.round(x), Math.round(y), c.width * s, c.height * s); }

// ----- widgets assíncronos -----
function popWidget(w) { const i = G.widgets.indexOf(w); if (i >= 0) G.widgets.splice(i, 1); }

function wait(frames) {
  return new Promise(res => {
    const w = { t: 0, update() { if (++this.t >= frames) { popWidget(w); res(); } }, draw() {} };
    G.widgets.push(w);
  });
}

function say(who, str) {
  return new Promise(res => {
    const lines = wrap(str, 296), pages = [];
    for (let i = 0; i < lines.length; i += 3) pages.push(lines.slice(i, i + 3));
    const w = {
      pi: 0, ch: 0,
      total() { return pages[this.pi].join('').length; },
      update() {
        if (this.ch < this.total()) { this.ch += 1.5; if (G.frame % 4 === 0) sfx(who ? 520 : 380, .02, 'square', .015); }
        if (inp.ok || inp.no) {
          if (this.ch < this.total()) this.ch = this.total();
          else if (this.pi < pages.length - 1) { this.pi++; this.ch = 0; }
          else { popWidget(w); res(); }
        }
      },
      draw() {
        const y = H - 56;
        panel(4, y, 312, 52);
        if (who) { const nw = Math.ceil(measure(who)) + 14; panel(10, y - 13, nw, 16); text(who, 17, y - 11, '#ffd866'); }
        let left = Math.floor(this.ch);
        pages[this.pi].forEach((ln, i) => {
          if (left <= 0) return;
          text(ln.slice(0, left), 12, y + 6 + i * 13, who ? '#e8f4ff' : '#bfe0ea'); left -= ln.length;
        });
        if (this.ch >= this.total() && (G.frame >> 4) & 1) text('▼', 302, y + 36, '#9ff6ff');
      }
    };
    G.widgets.push(w);
  });
}

// opções: lista de strings. o: {title,x,y,by,w,cancel,start,desc,onMove,dis,rows}
function choose(opts, o = {}) {
  return new Promise(res => {
    let w = o.w || 0;
    if (!w) {
      for (const s of opts) w = Math.max(w, measure(s));
      if (o.title) w = Math.max(w, measure(o.title) - 12);
      w = Math.ceil(w) + 28;
    }
    // opções longas quebram em várias linhas em vez de estourar a tela
    w = Math.min(w, W - 8);
    const ol = opts.map(s => wrap(s, w - 22)), rh = Math.max(...ol.map(a => a.length)) * 12;
    const rows = Math.min(opts.length, o.rows || 8, Math.max(1, Math.floor(150 / rh))), th = o.title ? 15 : 0, h = rows * rh + 10 + th;
    const x = o.x != null ? o.x : Math.round((W - w) / 2);
    const y = o.by != null ? o.by - h : (o.y != null ? o.y : Math.max(4, Math.round((H - 60 - h) / 2)));
    const cancel = o.cancel !== false;
    const wd = {
      i: clamp(o.start || 0, 0, opts.length - 1), top: 0,
      update() {
        const prev = this.i;
        if (inp.up) this.i = (this.i + opts.length - 1) % opts.length;
        if (inp.down) this.i = (this.i + 1) % opts.length;
        if (this.i !== prev) { sfx(660, .03, 'square', .03); if (o.onMove) o.onMove(this.i); }
        if (this.i < this.top) this.top = this.i;
        if (this.i >= this.top + rows) this.top = this.i - rows + 1;
        if (inp.ok) {
          if (o.dis && o.dis[this.i]) { sfx(120, .1, 'sawtooth', .04); return; }
          sfx(880, .05, 'square', .04); popWidget(wd); res(this.i);
        } else if (inp.no && cancel) { sfx(300, .05, 'square', .03); popWidget(wd); res(-1); }
      },
      draw() {
        panel(x, y, w, h);
        if (o.title) { text(o.title, x + 8, y + 4, '#ffd866'); rect(x + 4, y + 17, w - 8, 1, '#3d6a80'); }
        for (let r = 0; r < rows; r++) {
          const k = this.top + r, yy = y + 5 + th + r * rh, sel = k === this.i;
          if (sel) { rect(x + 4, yy + 1, w - 8, rh - 1, '#1f3d52'); text('▶', x + 6, yy, '#9ff6ff'); }
          ol[k].forEach((ln, li) => text(ln, x + 18, yy + li * 12, o.dis && o.dis[k] ? '#5f7884' : (sel ? '#ffffff' : '#bfe0ea')));
        }
        if (this.top > 0) text('▲', x + w - 14, y + 3 + th, '#9ff6ff');
        if (this.top + rows < opts.length) text('▼', x + w - 14, y + h - 14, '#9ff6ff');
        if (o.desc) {
          const d = typeof o.desc === 'function' ? o.desc(this.i) : o.desc[this.i];
          if (d) { panel(4, H - 46, 312, 42); wrap(d, 298).slice(0, 3).forEach((ln, i) => text(ln, 11, H - 42 + i * 12, '#bfe0ea')); }
        }
      }
    };
    if (o.onMove) o.onMove(wd.i);
    G.widgets.push(wd);
  });
}

// painel de informações: rows = strings ou {l,v,m,c} (barra)
function info(title, rows) {
  return new Promise(res => {
    const flat = [];
    for (const r of rows) {
      if (typeof r === 'string') wrap(r, 284).forEach(l => flat.push(l)); else flat.push(r);
    }
    const w = {
      t: 0,
      update() { if (++this.t > 8 && (inp.ok || inp.no)) { popWidget(w); res(); } },
      draw() {
        panel(8, 6, 304, 212); text(title, 18, 11, '#ffd866'); rect(14, 26, 292, 1, '#3d6a80');
        flat.slice(0, 15).forEach((r, i) => {
          const y = 30 + i * 12;
          if (typeof r === 'string') text(r, 18, y, '#cfeef6');
          else {
            text(r.l, 18, y, '#cfeef6');
            rect(150, y + 3, 102, 8, '#05090d'); rect(151, y + 4, Math.round(100 * clamp(r.v / r.m, 0, 1)), 6, r.c);
            text(r.v + '/' + r.m, 258, y, '#cfeef6');
          }
        });
      }
    };
    G.widgets.push(w);
  });
}

async function fadeTo(v) { const a = G.fade; for (let i = 1; i <= 8; i++) { G.fade = a + (v - a) * i / 8; await wait(1); } }
function run(fn) { G.busy++; return Promise.resolve().then(fn).catch(e => console.error(e)).finally(() => { G.busy--; }); }

// ----- save -----
function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(G.S)); return true; } catch (e) { return false; } }
function loadSave() { try { return JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { return null; } }

// ----- laço principal -----
function update() {
  G.frame++;
  for (const k in inp) inp[k] = false;
  while (pressed.length) inp[pressed.shift()] = true;
  if (G.battle) updateBattleFx();
  if (G.widgets.length) G.widgets[G.widgets.length - 1].update();
  else if (G.scene === 'world' && !G.battle && !G.busy) updateWorld();
  G.tap = null;
}
function draw() {
  ctx.imageSmoothingEnabled = false;
  if (G.scene === 'title') drawTitle();
  else if (G.scene === 'black') rect(0, 0, W, H, '#000000');
  else if (G.battle) drawBattle();
  else drawWorld();
  for (const w of G.widgets) w.draw();
  if (G.fade > 0) { ctx.globalAlpha = clamp(G.fade, 0, 1); rect(0, 0, W, H, '#000000'); ctx.globalAlpha = 1; }
  vctx.imageSmoothingEnabled = false; // redimensionar o canvas zera esta flag
  vctx.drawImage(buf, 0, 0, cv.width, cv.height);
}
let lastT = 0, acc = 0;
function loop(t) {
  acc += Math.min(100, t - lastT); lastT = t;
  while (acc >= 16.6) { update(); acc -= 16.6; }
  draw(); requestAnimationFrame(loop);
}
G.step = n => { for (let i = 0; i < (n || 1); i++) update(); draw(); };
