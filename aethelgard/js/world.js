'use strict';
// ===== Mundo: estado, mapas, exploração, coleta, lojas, forja, alquimia, menu =====

// ----- estado -----
function newState() {
  const S = {
    ch: 0, era: 'presente', map: 'oficina', x: 10, y: 8, lvl: 1, xp: 0, gold: 30,
    hp: { k: 0, l: 0 }, mp: { k: 0, l: 0 }, inv: { pocao: 2 },
    afin: 10, mem: 100, distrito: null, verdade: false, pedido: false, final: null, flags: {},
    battles: 0, kills: 0, huntBase: 0, nodes: {}, eras: { passado: false, futuro: false },
    reversoes: 0, violacoes: 0, time: 0
  };
  return migrate(S); // cria S.gear (peças iniciais), S.eq e S.nextUid
}
// stats base por nível + bônus do que está equipado (gearBonus, em inventory.js). battle.js lê isto via mkHero.
function heroStats(k) {
  const S = G.S, L = S.lvl, g = gearBonus(k);
  if (k === 'k') return { hp: Math.round(70 + 12 * L + .5 * L * L) + g.hp, mp: 10 + 3 * L + g.mp, atk: Math.round(12 + 2.6 * L) + g.atk, def: Math.round(4 + 1.2 * L) + g.def };
  return { hp: Math.round(55 + 9 * L + .4 * L * L) + g.hp, mp: 18 + 5 * L + g.mp, atk: Math.round(13 + 2.8 * L) + g.atk, def: Math.round(3 + L) + g.def };
}
function fullHeal() { for (const k of ['k', 'l']) { const s = heroStats(k); G.S.hp[k] = s.hp; G.S.mp[k] = s.mp; } }
function xpNeed(L) { return Math.round(14 * Math.pow(L, 1.7)); }
function cnt(id) { return G.S.inv[id] || 0; }
function give(id, n = 1) { G.S.inv[id] = Math.min(99, cnt(id) + n); }
function take(id, n = 1) { G.S.inv[id] = Math.max(0, cnt(id) - n); }
function has(cost) { for (const k in cost) { if (k === 'g' ? G.S.gold < cost.g : cnt(k) < cost[k]) return false; } return true; }
function pay(cost) { for (const k in cost) { if (k === 'g') G.S.gold -= cost.g; else take(k, cost[k]); } }
function costStr(cost) { return Object.keys(cost).map(k => k === 'g' ? cost.g + ' eg' : cost[k] + '× ' + ITEMS[k].n + ' (' + cnt(k) + ')').join(', '); }
function lootStr(loot) { return Object.keys(loot).map(k => k === 'g' ? loot.g + ' eg' : loot[k] + '× ' + defOf(k).n).join(', '); }
function grant(loot) {
  for (const k in loot) {
    if (k === 'g') { G.S.gold += loot.g; continue; }
    const r = Inv.addItem(k, loot[k]);
    if (!r.ok) G.S.gold += 25 * loot[k]; // mochila cheia: a peça é vendida na hora
  }
}
function addMem(n) { G.S.mem = clamp(G.S.mem + n, 0, 100); }
function addAfin(n) { G.S.afin = clamp(G.S.afin + n, 0, 100); }
function memTier() { const m = G.S.mem; return m > 70 ? 2 : m >= 30 ? 1 : 0; }

// ----- mapas -----
const MAPS = {};
const SOLID = { 1: 1, 2: 1, 5: 1, 6: 1, 7: 1, 8: 1, 9: 1 };
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
function mkMap(id, w, h, theme, name) {
  const g = [];
  for (let y = 0; y < h; y++) g.push(new Array(w).fill(1));
  return MAPS[id] = { id, w, h, g, theme, name, ents: [], exits: [], enc: {} };
}
function R(m, x1, y1, x2, y2, t) { for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) m.g[y][x] = t; }
function bld(m, x1, y1, x2, y2) { R(m, x1, y1, x2, y2 - 2, 7); R(m, x1, y2 - 1, x2, y2, 6); }

function buildMaps() {
  let m = mkMap('oficina', 20, 14, 'interior', 'Oficina de Kael');
  R(m, 1, 2, 18, 12, 0); m.g[13][10] = 4;
  m.g[2][8] = 5; m.g[2][9] = 5; m.g[12][1] = 5; m.g[12][18] = 5;

  m = mkMap('cidade', 40, 28, 'city', 'Cidade Baixa');
  R(m, 1, 2, 38, 26, 0); R(m, 1, 14, 38, 14, 4); R(m, 20, 2, 20, 26, 4);
  bld(m, 3, 3, 9, 6); m.g[6][6] = 8;
  bld(m, 12, 3, 18, 6); m.g[6][13] = 8;
  bld(m, 24, 3, 32, 6); m.g[6][30] = 8;
  bld(m, 4, 19, 10, 22); bld(m, 26, 19, 34, 22);
  R(m, 17, 16, 18, 17, 2);
  [[2, 9], [37, 9], [2, 24], [37, 24], [12, 10], [30, 10], [11, 24], [24, 24], [12, 18], [16, 18]].forEach(p => m.g[p[1]][p[0]] = 5);
  m.g[14][0] = 4; m.g[14][39] = 4; m.g[0][20] = 4; m.g[1][20] = 4;
  m.enc = { futuro: { max: 2, pool: ['descontrolado', 'raiz', 'eco'] } };

  m = mkMap('aquedutos', 40, 28, 'cave', 'Aquedutos Subterrâneos');
  R(m, 2, 3, 8, 8, 0); R(m, 8, 6, 16, 6, 0); R(m, 16, 3, 24, 10, 0);
  R(m, 20, 3, 20, 10, 2); m.g[6][20] = 3;
  R(m, 18, 10, 18, 18, 0); R(m, 10, 18, 22, 24, 0);
  R(m, 16, 18, 16, 24, 2); m.g[21][16] = 3;
  R(m, 3, 21, 10, 21, 0); R(m, 2, 17, 6, 25, 0);
  R(m, 22, 21, 30, 21, 0); R(m, 30, 17, 37, 25, 0);
  R(m, 24, 6, 31, 6, 0); R(m, 31, 3, 37, 10, 0);
  R(m, 34, 10, 34, 17, 0); R(m, 37, 21, 39, 21, 4);
  m.enc = { presente: { max: 2, pool: ['patrulheiro', 'cidadao'] }, passado: { max: 3, pool: ['rato', 'fagulha'] }, futuro: { max: 2, pool: ['descontrolado', 'raiz', 'eco'] } };

  m = mkMap('mina', 40, 28, 'cave', 'Mina de Cristal Eterizado');
  R(m, 0, 14, 5, 14, 4); R(m, 5, 9, 14, 19, 0); R(m, 14, 14, 19, 14, 0);
  R(m, 16, 10, 17, 18, 2); m.g[14][16] = 9; m.g[14][17] = 9;
  R(m, 19, 5, 28, 22, 0);
  R(m, 28, 7, 33, 7, 0); R(m, 33, 3, 37, 11, 0);
  R(m, 28, 20, 32, 20, 0); m.g[19][30] = 2; m.g[21][30] = 2; m.g[20][30] = 9;
  R(m, 32, 16, 37, 24, 0);
  [[22, 9], [25, 13], [22, 17], [26, 19], [8, 11], [11, 17]].forEach(p => m.g[p[1]][p[0]] = 5);
  m.enc = { presente: { max: 3, pool: ['mineiro', 'anomalia'] }, passado: { max: 2, pool: ['guarda', 'fagulha'] }, futuro: { max: 3, pool: ['descontrolado', 'raiz', 'eco'] } };

  m = mkMap('torre', 20, 40, 'tower', 'Torre Chronos');
  R(m, 4, 30, 15, 38, 0); m.g[39][10] = 4;
  R(m, 10, 24, 10, 30, 0); R(m, 3, 17, 16, 24, 0);
  R(m, 10, 12, 10, 17, 0); R(m, 4, 3, 15, 12, 0);
  [[6, 32], [13, 32], [6, 36], [13, 36], [5, 19], [14, 19], [5, 22], [14, 22], [6, 5], [13, 5], [6, 10], [13, 10]].forEach(p => m.g[p[1]][p[0]] = 5);
  m.enc = { presente: { max: 2, pool: ['sentinela', 'anomalia2'] }, futuro: { max: 3, pool: ['descontrolado', 'raiz', 'eco'] } };
}

function tile(m, x, y) {
  if (x < 0 || y < 0 || x >= m.w || y >= m.h) return 1;
  const t = m.g[y][x];
  if (t === 9 && G.S && G.S.flags['br_' + m.id + '_' + x + '_' + y]) return 3;
  return t;
}
function visible(e) { return !e.when || e.when(G.S); }
function entsAt(m, x, y) { return m.ents.filter(e => e.x === x && e.y === y && visible(e)); }
function passable(m, x, y) {
  if (SOLID[tile(m, x, y)]) return false;
  return !entsAt(m, x, y).some(e => e.solid !== false);
}

// ----- render de tiles (pré-renderizado por mapa + época) -----
function mapCanvas(m, era) {
  const id = 'map|' + m.id + '|' + era;
  if (G.cache[id]) return G.cache[id];
  const c = document.createElement('canvas'); c.width = m.w * 16; c.height = m.h * 16;
  const x = c.getContext('2d'), p = PAL[era];
  for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) drawTile(x, m, i, j, p);
  return G.cache[id] = c;
}
function clearMapCache(id) { for (const e in PAL) delete G.cache['map|' + id + '|' + e]; }
function drawTile(c, m, x, y, p) {
  const t = tile(m, x, y), X = x * 16, Y = y * 16, h = hash(x, y), th = m.theme;
  const f = th === 'cave' ? .72 : th === 'tower' ? .85 : 1;
  const shade = ramp; // nos tiles, escurecer e clarear já desviam o matiz
  let fa = shade(p.floorA, f), fb = shade(p.floorB, f);
  if (th === 'interior') { fa = p.wood; fb = shade(p.wood, .8); }
  const Q = (a, b, w, hh, col) => { c.fillStyle = col; c.fillRect(X + a, Y + b, w, hh); };
  const blocks = q => q === 1 || q === 6 || q === 7 || q === 8;
  const castShadow = () => {
    // paredes e casas projetam sombra no chão, para baixo e para a direita
    if (blocks(tile(m, x, y - 1))) { c.fillStyle = 'rgba(8,10,30,.30)'; c.fillRect(X, Y, 16, 3); c.fillStyle = 'rgba(8,10,30,.14)'; c.fillRect(X, Y + 3, 16, 2); }
    if (blocks(tile(m, x - 1, y))) { c.fillStyle = 'rgba(8,10,30,.22)'; c.fillRect(X, Y, 2, 16); }
  };
  const floor = alt => { floorBase(alt); castShadow(); };
  const floorBase = alt => {
    Q(0, 0, 16, 16, alt ? fb : fa); const k = alt ? fa : fb;
    if (th === 'interior') { Q(0, 7, 16, 1, k); Q(0, 15, 16, 1, k); Q(h % 12 + 2, 0, 1, 7, k); Q((h >> 4) % 12 + 2, 8, 1, 7, k); }
    else if (th === 'city' || th === 'tower') { Q(0, 0, 16, 1, k); Q(0, 8, 16, 1, k); Q(h & 1 ? 4 : 10, 1, 1, 7, k); Q(h & 2 ? 12 : 6, 9, 1, 7, k); }
    else { if (h % 3 === 0) Q(h % 11 + 2, (h >> 3) % 11 + 2, 3, 2, k); if (h % 5 === 0) Q((h >> 5) % 12 + 1, (h >> 7) % 12 + 1, 2, 1, shade(fa, 1.2)); }
  };
  const water = () => { Q(0, 0, 16, 16, p.water); Q(h % 9 + 1, (h >> 3) % 5 + 2, 5, 1, p.waterHi); Q((h >> 5) % 9 + 1, (h >> 8) % 5 + 9, 4, 1, p.waterHi); };
  switch (t) {
    case 0: floor(false); break;
    case 4: floor(true); break;
    case 1: {
      if (tile(m, x, y + 1) === 1) { Q(0, 0, 16, 16, shade(p.wallB, f)); if (h % 4 === 0) Q(h % 10 + 2, (h >> 4) % 10 + 2, 3, 2, shade(p.wallA, f * .8)); }
      else { Q(0, 0, 16, 16, shade(p.wallA, f)); Q(0, 0, 16, 4, shade(p.wallTop, f)); Q(0, 9, 16, 1, shade(p.wallB, f)); Q(h & 1 ? 5 : 11, 4, 1, 5, shade(p.wallB, f)); Q(h & 2 ? 3 : 9, 10, 1, 6, shade(p.wallB, f)); Q(0, 15, 16, 1, shade(p.wallB, f * .7)); }
      break;
    }
    case 2: water(); break;
    case 3: water(); Q(0, 2, 16, 12, p.wood); Q(0, 5, 16, 1, shade(p.wood, .7)); Q(0, 9, 16, 1, shade(p.wood, .7)); Q(0, 2, 16, 1, shade(p.wood, 1.3)); Q(0, 13, 16, 1, shade(p.wood, .6)); break;
    case 9: water(); Q(0, 3, 4, 10, p.wood); Q(13, 4, 3, 9, p.wood); Q(6, 7, 2, 2, shade(p.wood, .8)); Q(10, 10, 2, 1, shade(p.wood, .8)); break;
    case 5:
      floor(false);
      if (th === 'city') { Q(4, 13, 9, 2, shade(fa, .7)); Q(7, 9, 3, 6, p.trunk); Q(3, 1, 10, 9, p.leaf); Q(2, 3, 12, 5, p.leaf); Q(5, 2, 3, 2, shade(p.leaf, 1.25)); Q(9, 7, 3, 2, shade(p.leaf, .75)); }
      else if (th === 'cave') { Q(4, 13, 9, 2, shade(fa, .6)); Q(5, 7, 6, 8, shade(p.accent, .55)); Q(6, 3, 4, 5, shade(p.accent, .75)); Q(7, 1, 2, 3, p.glow); Q(10, 9, 3, 5, shade(p.accent, .45)); }
      else if (th === 'interior') { Q(1, 3, 14, 12, shade(p.trunk, .9)); Q(2, 4, 12, 4, p.wallTop); Q(2, 9, 12, 5, p.wallA); Q(4, 5, 2, 2, p.glow); Q(9, 10, 3, 3, p.glow); }
      else { Q(4, 0, 8, 16, shade(p.wallTop, 1.1)); Q(3, 0, 10, 3, shade(p.wallTop, 1.4)); Q(3, 13, 10, 3, shade(p.wallTop, .7)); Q(6, 3, 1, 10, shade(p.wallTop, .8)); }
      break;
    case 6: Q(0, 0, 16, 16, p.house); Q(0, 15, 16, 1, shade(p.house, .6)); if (h % 3 !== 0) { Q(5, 4, 6, 7, p.wallB); Q(6, 5, 4, 5, p.glow); Q(6, 5, 4, 1, shade(p.glow, 1.2)); Q(8, 5, 1, 5, p.wallB); } break;
    case 7: Q(0, 0, 16, 16, p.roof); Q(0, 3, 16, 1, p.roofHi); Q(0, 7, 16, 1, p.roofHi); Q(0, 11, 16, 1, p.roofHi); Q(0, 15, 16, 1, shade(p.roof, .6)); Q(h & 1 ? 4 : 9, 4, 1, 3, shade(p.roof, .7)); Q(h & 2 ? 12 : 6, 8, 1, 3, shade(p.roof, .7)); break;
    case 8: Q(0, 0, 16, 16, p.house); Q(3, 2, 10, 14, p.wallB); Q(4, 3, 8, 13, p.trunk); Q(10, 9, 1, 2, p.glow); break;
  }
}

// ----- desenho de entidades -----
function drawEnt(e, sx, sy) {
  const p = PAL[G.S.era], f = G.frame;
  switch (e.kind) {
    case 'npc': {
      const v = e.var || 'n';
      const c = spr(e.spr, v), ox = sx + 8 - c.width / 2; // centraliza no tile: chefes são maiores que 12x16
      if (v === 'frozen') { rect(sx + 4, sy + 13, 8, 2, 'rgba(0,0,0,.35)'); drawSpr(c, ox, sy + 10 - c.height); }
      else { if (c.width > 12) rect(ox + 6, sy + 13, c.width - 12, 3, 'rgba(0,0,0,.35)'); drawSpr(c, ox, sy + 14 - c.height); }
      break;
    }
    case 'chest': {
      const open = G.S.flags['c_' + e.id];
      rect(sx + 2, sy + 5, 12, 10, '#141018'); rect(sx + 3, sy + 6, 10, 8, open ? '#5a4020' : '#a8702c'); rect(sx + 3, sy + 9, 10, 1, '#141018');
      if (!open) rect(sx + 7, sy + 8, 2, 3, '#ffd866');
      break;
    }
    case 'node': {
      const ready = nodeReady(e);
      const col = { sucata: '#c8963c', cristal: '#9ff6ff', liga: '#e0b040', essencia: '#7fe07a', supra: '#c8a0ff' }[e.item];
      if (!ready) { rect(sx + 5, sy + 11, 6, 3, shade(col, .35)); break; }
      if (e.item === 'sucata' || e.item === 'liga') { rect(sx + 3, sy + 9, 10, 5, shade(col, .6)); rect(sx + 5, sy + 6, 6, 4, col); rect(sx + 7, sy + 7, 2, 2, '#141018'); rect(sx + 11, sy + 11, 2, 2, col); }
      else if (e.item === 'essencia') { rect(sx + 7, sy + 8, 2, 7, '#3a7a3a'); rect(sx + 4, sy + 4, 8, 5, col); rect(sx + 6, sy + 2, 4, 3, shade(col, 1.2)); }
      else { rect(sx + 4, sy + 8, 4, 7, shade(col, .7)); rect(sx + 7, sy + 3, 4, 12, col); rect(sx + 8, sy + 1, 2, 3, '#ffffff'); rect(sx + 11, sy + 9, 2, 6, shade(col, .8)); }
      if ((f >> 4) % 4 === 0) rect(sx + 12, sy + 3, 1, 1, '#ffffff');
      break;
    }
    case 'fissure': {
      for (let i = 0; i < 6; i++) {
        const w = 2 + Math.round(3 * Math.abs(Math.sin((f + i * 20) / 18)));
        rect(sx + 8 - w, sy - 6 + i * 4, w * 2, 3, i % 2 ? p.accent : '#ffffff');
      }
      rect(sx + 7, sy - 8, 2, 26, '#141018');
      break;
    }
    case 'obj': {
      const s = e.sub;
      if (s === 'bench') { rect(sx, sy + 4, 16, 11, '#141018'); rect(sx + 1, sy + 5, 14, 4, p.wallTop); rect(sx + 1, sy + 9, 14, 5, p.wallA); rect(sx + 6, sy + 2, 4, 4, '#d9a441'); rect(sx + 7, sy + 3, 2, 2, '#fff8d0'); }
      else if (s === 'alch') { rect(sx, sy + 4, 16, 11, '#141018'); rect(sx + 1, sy + 5, 14, 4, p.wallTop); rect(sx + 1, sy + 9, 14, 5, p.wallA); rect(sx + 3, sy, 3, 6, '#7fe07a'); rect(sx + 8, sy + 2, 2, 4, '#e080ff'); rect(sx + 11, sy + 1, 3, 5, '#5fe0f0'); }
      else if (s === 'bed') { rect(sx, sy + 2, 16, 13, '#141018'); rect(sx + 1, sy + 3, 14, 11, '#b04848'); rect(sx + 1, sy + 3, 14, 4, '#e8e0d0'); }
      else if (s === 'trap') { rect(sx + 2, sy + 3, 12, 11, '#141018'); rect(sx + 3, sy + 4, 10, 9, '#3a2a1a'); rect(sx + 3, sy + 8, 10, 1, '#141018'); rect(sx + 11, sy + 6, 1, 2, '#d9a441'); }
      else if (s === 'ladder') { rect(sx + 3, sy, 2, 16, '#8a5a2c'); rect(sx + 11, sy, 2, 16, '#8a5a2c'); for (let i = 0; i < 4; i++) rect(sx + 3, sy + 2 + i * 4, 10, 1, '#c8963c'); }
      else if (s === 'board') { rect(sx + 2, sy + 12, 2, 4, p.trunk); rect(sx + 12, sy + 12, 2, 4, p.trunk); rect(sx, sy + 1, 16, 12, '#141018'); rect(sx + 1, sy + 2, 14, 10, '#8a5a2c'); rect(sx + 3, sy + 4, 4, 5, '#f0e8d0'); rect(sx + 9, sy + 3, 4, 4, '#f0e8d0'); }
      else if (s === 'gate') { rect(sx, sy - 4, 16, 20, '#141018'); for (let i = 0; i < 4; i++) rect(sx + 1 + i * 4, sy - 3, 2, 18, p.accent); rect(sx, sy + 4, 16, 2, shade(p.accent, .6)); }
      else if (s === 'seal') { rect(sx + 2, sy, 12, 16, '#141018'); rect(sx + 3, sy + 1, 10, 15, G.S.era === 'passado' ? '#6a3a8a' : p.accent); rect(sx + 7, sy + 6, 2, 4, '#f0d060'); }
      else if (s === 'sign') { rect(sx + 7, sy + 8, 2, 8, p.trunk); rect(sx + 1, sy + 1, 14, 9, '#141018'); rect(sx + 2, sy + 2, 12, 7, p.wood); rect(sx + 4, sy + 4, 8, 1, '#141018'); rect(sx + 4, sy + 6, 6, 1, '#141018'); }
      break;
    }
  }
}

// ----- desenho do mundo -----
function drawWorld() {
  const S = G.S, m = MAPS[S.map], p = PAL[S.era];
  const camX = Math.round(clamp(G.px + 8 - W / 2, 0, Math.max(0, m.w * 16 - W)));
  const camY = Math.round(clamp(G.py + 8 - H / 2, 0, Math.max(0, m.h * 16 - H)));
  rect(0, 0, W, H, p.bg);
  ctx.drawImage(mapCanvas(m, S.era), -camX, -camY);
  const list = m.ents.filter(visible).map(e => ({ y: e.y * 16, e }));
  list.push({ y: G.py + 1, pl: 1 });
  list.sort((a, b) => a.y - b.y);
  for (const it of list) {
    if (it.pl) {
      const bob = G.mv && (G.mv.t >> 2) & 1 ? 1 : 0;
      rect(G.px - camX + 4, G.py - camY + 13, 8, 2, 'rgba(0,0,0,.3)');
      drawSpr(spr('kael', G.dir === 'up' ? 'up' : 'n'), G.px - camX + 2, G.py - camY - 3 - bob);
    } else {
      const sx = it.e.x * 16 - camX, sy = it.e.y * 16 - camY;
      if (sx > -20 && sx < W + 4 && sy > -24 && sy < H + 8) drawEnt(it.e, sx, sy);
    }
  }
  // partículas de época: pétalas (passado), poeira suspensa (presente), cinza (futuro)
  ctx.globalAlpha = .6;
  for (let i = 0; i < 34; i++) {
    let x = hash(i, 7) % W, y = hash(i, 13) % H;
    if (S.era === 'passado') { x = (x + G.frame * .3) % W; y = (y + G.frame * .45) % H; }
    else if (S.era === 'futuro') { y = ((y - G.frame * .2) % H + H) % H; x = (x + Math.sin((G.frame + i * 40) / 50) * 6 + W) % W; }
    else if (((G.frame >> 5) + i) % 5 === 0) continue;
    rect(x, y, i % 3 === 0 ? 2 : 1, 1, p.dust);
  }
  ctx.globalAlpha = 1;
  if (G.banner > 0) {
    G.banner--;
    const s = m.name + ' — ' + ERA_NAME[S.era], w = Math.ceil(measure(s)) + 16;
    ctx.globalAlpha = clamp(G.banner / 30, 0, 1);
    panel(6, 6, w, 18); text(s, 14, 8, p.accent); ctx.globalAlpha = 1;
  }
}

// ----- movimento e interação -----
function placePlayer() { G.px = G.S.x * 16; G.py = G.S.y * 16; G.mv = null; }
function updateWorld() {
  const S = G.S, m = MAPS[S.map]; S.time++;
  if (G.mv) {
    G.mv.t++; const k = G.mv.t / 8;
    G.px = (G.mv.fx + (S.x - G.mv.fx) * k) * 16; G.py = (G.mv.fy + (S.y - G.mv.fy) * k) * 16;
    if (G.mv.t >= 8) { const prev = G.mv; placePlayer(); onStep(prev); }
    return;
  }
  if (inp.no) { run(menu); return; }
  if (inp.ok) { interact(); return; }
  let d = null;
  if (keys.up) d = 'up'; else if (keys.down) d = 'down'; else if (keys.left) d = 'left'; else if (keys.right) d = 'right';
  if (!d) return;
  G.dir = d; const [dx, dy] = DIRS[d];
  if (passable(m, S.x + dx, S.y + dy)) { G.mv = { fx: S.x, fy: S.y, t: 0 }; S.x += dx; S.y += dy; }
}
function onStep(prev) {
  const S = G.S, m = MAPS[S.map];
  const ex = m.exits.find(e => e.x === S.x && e.y === S.y);
  if (ex) {
    const blk = ex.block && ex.block(S);
    if (blk) { run(async () => { await say(null, blk); S.x = prev.fx; S.y = prev.fy; placePlayer(); }); return; }
    run(() => goto(ex.to, ex.tx, ex.ty)); return;
  }
  const enc = m.enc[S.era];
  if (enc && S.ch >= 1) {
    if (G.steps == null) G.steps = 12 + Math.floor(Math.random() * 14);
    if (--G.steps <= 0) {
      G.steps = 12 + Math.floor(Math.random() * 14);
      const r = Math.random(), n = Math.min(enc.max, r < .4 ? 1 : r < .85 ? 2 : 3), ids = [];
      for (let i = 0; i < n; i++) ids.push(enc.pool[Math.floor(Math.random() * enc.pool.length)]);
      run(() => battle(ids));
    }
  }
}
function interact() {
  const S = G.S, m = MAPS[S.map], [dx, dy] = DIRS[G.dir || 'down'], tx = S.x + dx, ty = S.y + dy;
  const e = entsAt(m, tx, ty).find(e => e.act);
  if (e) { run(() => e.act(e)); return; }
  if (tile(m, tx, ty) === 9) run(() => fixBridge(m, tx, ty));
}
async function fixBridge(m, x, y) {
  await say(null, 'A ponte desabou. Os destroços estão parados no ar, a meio caminho da queda.');
  const c = await choose(['Reverter a ponte', 'Deixar como está'], { title: 'Relógio de Bolso' });
  if (c !== 0) return;
  const st = [[x, y]];
  while (st.length) {
    const [a, b] = st.pop();
    if (m.g[b] && m.g[b][a] === 9 && !G.S.flags['br_' + m.id + '_' + a + '_' + b]) {
      G.S.flags['br_' + m.id + '_' + a + '_' + b] = 1; st.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]);
    }
  }
  clearMapCache(m.id); sfx(200, .5, 'sawtooth', .05, 700);
  await say(null, 'Você gira a coroa. As tábuas sobem, se encaixam, e a ponte volta a ser o que era um minuto antes de cair. Objetos não têm memória a perder.');
}
async function goto(map, x, y) {
  const S = G.S;
  await fadeTo(1);
  S.map = map; S.x = x; S.y = y; placePlayer(); G.banner = 150; G.steps = 12 + Math.floor(Math.random() * 14);
  save();
  await fadeTo(0);
  await STORY.enter();
}

// ----- coleta -----
function nodeReady(e) { const v = G.S.nodes[e.id]; return v == null || G.S.battles - v >= 3; }
async function harvest(e) {
  if (!nodeReady(e)) { await say(null, 'Já foi coletado. Volta a brotar depois de algumas batalhas.'); return; }
  const n = 1 + Math.floor(Math.random() * 2) + (Math.random() < .2 ? 1 : 0);
  G.S.nodes[e.id] = G.S.battles; give(e.item, n); sfx(700, .08, 'triangle', .06, 300);
  await say(null, 'Coletou ' + n + '× ' + ITEMS[e.item].n + '.');
}
async function openChest(e) {
  if (G.S.flags['c_' + e.id]) { await say(null, 'Vazio.'); return; }
  G.S.flags['c_' + e.id] = 1; grant(e.loot); sfx(500, .12, 'triangle', .06, 400);
  await say(null, 'Baú aberto! Obteve: ' + lootStr(e.loot) + '.');
}
function addNode(map, x, y, era, item) { MAPS[map].ents.push({ id: 'n_' + map + '_' + x + '_' + y + '_' + era, x, y, kind: 'node', item, when: S => S.era === era, act: harvest }); }
function addChest(map, x, y, era, id, loot) { MAPS[map].ents.push({ id, x, y, kind: 'chest', loot, when: S => S.era === era, act: openChest }); }

// ----- fissuras -----
async function fissure() {
  const S = G.S;
  const eras = ['passado', 'presente', 'futuro'].filter(e => e !== S.era && (e === 'presente' || S.eras[e]));
  if (!eras.length) { await say(null, 'A fissura pulsa, mas ainda não leva a lugar nenhum.'); return; }
  const c = await choose(eras.map(e => 'Atravessar para o ' + ERA_NAME[e]).concat(['Ficar']), {
    title: 'Fissura Temporal',
    desc: i => eras[i] === 'futuro' ? 'O Futuro corrói Lyra: cada rodada de combate lá custa 1 de memória.' : eras[i] === 'passado' ? 'O dia do casamento. Ligas antigas e essências puras.' : eras[i] ? 'A estase congelada.' : ''
  });
  if (c < 0 || c >= eras.length) return;
  if (eras[c] === 'futuro' && !S.flags.futuroVisto) {
    await say('Lyra', 'Kael... quando eu piso lá, alguma coisa escorrega de dentro de mim. Vamos rápido, e só pelo que precisarmos.');
    S.flags.futuroVisto = 1;
  }
  sfx(300, .6, 'sine', .06, 900);
  await fadeTo(1); S.era = eras[c]; G.banner = 150; G.steps = 14; save(); await fadeTo(0);
  await STORY.enter();
}

// ----- lojas, forja, alquimia, encomendas -----
async function shop(title, list) {
  let st = 0;
  while (true) {
    const i = await choose(list.map(it => defOf(it.id).n + '  ' + it.price + ' eg'), {
      title: title + ' — ' + G.S.gold + ' eg', x: 8, y: 8, start: st,
      desc: j => { const d = defOf(list[j].id); return (GEAR[list[j].id] ? statStr(instStats({ id: list[j].id, up: 0 })) + (d.who !== '*' ? ' (' + HEROES[d.who] + ')' : '') + '. ' : '') + d.d + ' (Você tem ' + qty(list[j].id) + ')'; }
    });
    if (i < 0) return; st = i;
    if (G.S.gold < list[i].price) { await say(null, 'Engrenagens insuficientes.'); continue; }
    const r = Inv.addItem(list[i].id, 1);
    if (!r.ok) { await say(null, r.err); continue; }
    G.S.gold -= list[i].price; sfx(900, .06, 'triangle', .05);
  }
}
async function sellMats() {
  let st = 0;
  while (true) {
    const mats = Object.keys(ITEMS).filter(k => ITEMS[k].mat && cnt(k) > 0);
    if (!mats.length) { await say(null, 'Você não tem materiais para vender.'); return; }
    const i = await choose(mats.map(k => ITEMS[k].n + ' ×' + cnt(k) + '  ' + ITEMS[k].sell + ' eg'), { title: 'Vender — ' + G.S.gold + ' eg', x: 8, y: 8, start: Math.min(st, mats.length - 1), desc: () => 'Vende uma unidade por vez.' });
    if (i < 0) return; st = i;
    take(mats[i], 1); G.S.gold += ITEMS[mats[i]].sell; sfx(900, .06, 'triangle', .05);
  }
}
function forgeCost(lv) {
  const c = Object.assign({}, FORGE[lv]), S = G.S;
  if (S.flags.balt === 'livre') c.g = Math.round(c.g * .7);
  if (S.distrito === 'ALQUIMICOS') c.g = Math.round(c.g * 1.4);
  return c;
}
async function forge() {
  let st = 0;
  while (true) {
    const S = G.S, list = S.gear.filter(g => Object.keys(GEAR[g.id].up).length); // só peças forjáveis; equipadas ou na mochila
    const i = await choose(list.map(g => GEAR[g.id].n + ' +' + g.up + (Inv.ownerOf(g.uid) ? ' [' + HEROES[Inv.ownerOf(g.uid)] + ']' : '')), {
      title: 'Forja de Balthazar — ' + S.gold + ' eg', x: 8, y: 8, start: Math.min(st, list.length - 1), rows: 7,
      desc: j => {
        const g = list[j], up = GEAR[g.id].up, bonus = Object.keys(up).map(s => '+' + up[s] + ' ' + STAT[s]).join(', ') + ' por nível.';
        return g.up >= 6 ? 'Nível máximo.' : bonus + ' Próximo nível: ' + costStr(forgeCost(g.up + 1));
      }
    });
    if (i < 0) return; st = i;
    const g = list[i];
    if (g.up >= 6) { await say('Balthazar', 'Melhor que isso, só se o tempo me devolver uns anos.'); continue; }
    const c = forgeCost(g.up + 1);
    if (!has(c)) { await say('Balthazar', 'Falta material. Preciso de: ' + costStr(c) + '.'); continue; }
    pay(c); g.up++; sfx(160, .1, 'square', .07); await wait(10); sfx(160, .1, 'square', .07); await wait(10); sfx(320, .2, 'triangle', .07, 300);
    await say(null, GEAR[g.id].n + ' agora é +' + g.up + '.');
  }
}
async function alchemy() {
  let st = 0;
  while (true) {
    const i = await choose(RECIPES.map(r => ITEMS[r.id].n + ' ×' + cnt(r.id)), {
      title: 'Bancada de Alquimia', x: 8, y: 8, start: st,
      desc: j => ITEMS[RECIPES[j].id].d + ' Requer: ' + costStr(RECIPES[j].cost)
    });
    if (i < 0) return; st = i;
    const r = RECIPES[i];
    if (!has(r.cost)) { await say('Lyra', 'Ainda não temos os ingredientes para isso.'); continue; }
    pay(r.cost); give(r.id, 1); sfx(600, .15, 'sine', .06, 500);
  }
}
const QUESTS = [
  { n: 'Sucata para os telhados', cost: { sucata: 5 }, rew: { g: 60, pocao: 2 }, d: 'Entregue 5× Sucata de Latão.' },
  { n: 'Vidro para as lamparinas', cost: { cristal: 4 }, rew: { g: 180, eter: 2 }, d: 'Entregue 4× Cristal Eterizado.' },
  { n: 'Peças que não se fabricam mais', cost: { liga: 4 }, rew: { g: 150, pocaoM: 1 }, afin: 3, d: 'Entregue 4× Liga Mecânica Antiga.' },
  { n: 'Remédio de outro tempo', cost: { essencia: 4 }, rew: { g: 160, eter: 2 }, afin: 3, d: 'Entregue 4× Essência Alquímica Pura.' },
  { n: 'Prova de que há um depois', cost: { supra: 3 }, rew: { g: 420, elixir: 1 }, d: 'Entregue 3× Cristal Supranumerário.' },
  { n: 'Limpar as rotas', hunt: 10, rew: { g: 150, pocao: 1 }, afin: 2, d: 'Derrote 10 inimigos desde a última entrega.' }
];
async function questBoard() {
  let st = 0;
  while (true) {
    const S = G.S;
    const i = await choose(QUESTS.map(q => q.n), {
      title: 'Encomendas da Resistência', x: 8, y: 8, start: st,
      desc: j => { const q = QUESTS[j]; return q.d + (q.hunt ? ' (' + Math.min(q.hunt, S.kills - S.huntBase) + '/' + q.hunt + ')' : ' (' + costStr(q.cost) + ')') + ' Paga: ' + lootStr(q.rew) + '.'; }
    });
    if (i < 0) return; st = i;
    const q = QUESTS[i];
    const ok = q.hunt ? S.kills - S.huntBase >= q.hunt : has(q.cost);
    if (!ok) { await say(null, 'Você ainda não cumpriu essa encomenda. Elas podem ser repetidas quantas vezes quiser.'); continue; }
    if (q.hunt) S.huntBase = S.kills; else pay(q.cost);
    grant(q.rew); if (q.afin && S.ch >= 1) addAfin(q.afin); sfx(700, .2, 'triangle', .06, 500);
    await say(null, 'Encomenda entregue! Recebeu: ' + lootStr(q.rew) + '.' + (q.afin && S.ch >= 1 ? ' Lyra sorri ao ver você ajudar. (Afinidade +' + q.afin + ')' : ''));
  }
}

// ----- menu -----
function objective() {
  const S = G.S;
  switch (S.ch) {
    case 0: return 'Inspecione o Relógio de Bolso na bancada da Oficina (canto superior esquerdo).';
    case 1: return 'Desça pelo alçapão da Oficina e atravesse os Aquedutos até a saída leste, rumo à Cidade Baixa.';
    case 2: return 'Mina de Cristal (leste da Cidade Baixa): derrote o Tenente Vane no fundo da mina. Antes, colete, forje e suba de nível.';
    case 3: return 'Atravesse uma Fissura para o Passado e visite a Oficina.';
    case 4: return !S.distrito ? 'Volte ao Presente. A Cidade Baixa precisa de vocês.' : !S.flags.isolde ? 'No Passado, vá aos Aquedutos e encontre o Arquivo dos Segundos (sala nordeste). Derrote Lady Isolde.' : 'Volte à Oficina, no Presente.';
    case 5: return 'Torre Chronos (portão norte da Cidade Baixa): suba e derrote Corvus. O Futuro guarda os melhores materiais.';
    default: return 'Topo da Torre Chronos, no Presente: o Diretor Supremo espera.';
  }
}
async function useItem(id) {
  const S = G.S, it = ITEMS[id];
  if (it.use === 'mem') {
    if (S.ch < 1) return;
    if (S.mem >= 100) { await say(null, 'A memória de Lyra está inteira.'); return; }
    take(id); addMem(it.v); await say('Lyra', memTier() === 2 ? 'Ah... a oficina, a chuva no telhado de zinco. Voltou.' : 'Tem um rosto voltando. Acho que é o seu.'); return;
  }
  if (it.use === 'oil' || !it.use) { await say(null, it.d); return; }
  const who = S.ch >= 1 ? ['k', 'l'] : ['k'];
  const names = { k: 'Kael', l: 'Lyra' };
  const c = await choose(who.map(k => names[k] + '  HP ' + S.hp[k] + '/' + heroStats(k).hp + '  MP ' + S.mp[k] + '/' + heroStats(k).mp), { title: 'Usar em quem?' });
  if (c < 0) return;
  const k = who[c], st = heroStats(k);
  if (it.use === 'hp') S.hp[k] = Math.min(st.hp, S.hp[k] + it.v);
  else if (it.use === 'mp') S.mp[k] = Math.min(st.mp, S.mp[k] + it.v);
  else { S.hp[k] = st.hp; S.mp[k] = st.mp; }
  take(id); sfx(700, .12, 'sine', .06, 300);
}
async function menu() {
  let st = 0;
  while (true) {
    const S = G.S;
    const c = await choose(['Estado', 'Equipamento', 'Salvar', 'Som: ' + (G.muted ? 'desligado' : 'ligado')], { title: 'Rotação ' + Math.min(7, S.ch + 1) + ' de 7', x: 8, y: 8, start: st });
    if (c < 0) return; st = c;
    if (c === 0) {
      const k = heroStats('k'), l = heroStats('l'), rows = [
        'Nível ' + S.lvl + '   XP ' + S.xp + '/' + xpNeed(S.lvl) + '   ' + S.gold + ' eg',
        { l: 'Kael  HP', v: S.hp.k, m: k.hp, c: '#5fe07a' }, { l: 'Kael  MP', v: S.mp.k, m: k.mp, c: '#5fa8f0' }
      ];
      if (S.ch >= 1) rows.push({ l: 'Lyra  HP', v: S.hp.l, m: l.hp, c: '#5fe07a' }, { l: 'Lyra  MP', v: S.mp.l, m: l.mp, c: '#5fa8f0' },
        { l: 'Afinidade', v: S.afin, m: 100, c: '#f07a9a' }, { l: 'Memória de Lyra', v: S.mem, m: 100, c: '#d0a8ff' });
      rows.push('Kael: ataque ' + k.atk + ', defesa ' + k.def + (S.ch >= 1 ? '   Lyra: poder ' + l.atk + ', defesa ' + l.def : ''));
      rows.push('Reversões: ' + S.reversoes + '   Batalhas: ' + S.battles + (S.afin >= 60 ? '   Ação Combinada ativa' : ''));
      rows.push('', 'Objetivo: ' + objective());
      await info('Estado', rows);
    } else if (c === 1) {
      await inventory();
    } else if (c === 2) { await say(null, save() ? 'Jogo salvo.' : 'Não foi possível salvar neste navegador.'); }
    else G.muted = !G.muted;
  }
}

// ----- tela de título -----
function drawTitle() {
  rect(0, 0, W, H, '#07141c');
  for (let i = 0; i < 50; i++) if (((G.frame >> 5) + i) % 6) rect(hash(i, 3) % W, hash(i, 9) % H, 1, 1, '#3d6a80');
  // relógio mais baixo e menor, para respirar entre o subtítulo e o menu
  const cx = 160, cy = 106;
  pxCircle(cx, cy, 40, '#3d6a80'); pxCircle(cx, cy, 39, '#3d6a80'); pxCircle(cx, cy, 35, '#9ff6ff');
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; rect(cx + Math.cos(a) * 30 - 1, cy + Math.sin(a) * 30 - 1, 2, 2, '#9ff6ff'); }
  pxLine(cx, cy, cx, cy - 25, '#ffd866'); pxLine(cx + 1, cy, cx + 1, cy - 25, '#ffd866');
  pxLine(cx, cy, cx + 15, cy + 7, '#ffd866'); pxLine(cx, cy + 1, cx + 15, cy + 8, '#ffd866');
  const j = (G.frame >> 3) & 1; pxLine(cx, cy, cx - 24 + j, cy - 13, '#ff7a7a');
  rect(cx - 1, cy - 1, 3, 3, '#ffffff');
  text('AETHELGARD', 160, 6, '#9ff6ff', 'center', 32);
  text('o segundo que não passa', 160, 36, '#5f93a4', 'center');
}
