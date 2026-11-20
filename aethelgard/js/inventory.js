'use strict';
// ===== Inventário: slots de equipamento, instâncias, API atômica e tela =====
// Definição (GEAR, em data.js) é imutável. Instância = {uid, id, up}, em S.gear (única fonte da verdade).
// S.eq guarda só o uid de quem está equipado em cada slot, por herói.

const HEROES = { k: 'Kael', l: 'Lyra' };
const defOf = id => ITEMS[id] || GEAR[id];
const qty = id => GEAR[id] ? G.S.gear.filter(g => g.id === id).length : cnt(id);

function migrate(S) {
  if (S.gear) return S;
  S.gear = []; S.nextUid = 1; S.eq = { k: {}, l: {} };
  for (const s of SLOTS) { S.eq.k[s.id] = null; S.eq.l[s.id] = null; }
  const base = { kw: ['chave', 'k', 'weapon'], ka: ['colete', 'k', 'armor'], lw: ['catalisador', 'l', 'weapon'], la: ['manto', 'l', 'armor'] };
  for (const key in base) {
    const [id, k, slot] = base[key], uid = S.nextUid++;
    S.gear.push({ uid, id, up: (S.equip && S.equip[key]) || 0 }); S.eq[k][slot] = uid;
  }
  if (S.flags && S.flags.relicKept) { const uid = S.nextUid++; S.gear.push({ uid, id: 'alianca', up: 0 }); S.eq.k.ring = uid; }
  return S;
}

const Inv = {
  BAG_MAX: 24,
  byUid: uid => (uid == null ? null : G.S.gear.find(g => g.uid === uid) || null),
  ownerOf(uid) { for (const k of ['k', 'l']) if (SLOTS.some(s => G.S.eq[k][s.id] === uid)) return k; return null; },
  isEquipped: uid => Inv.ownerOf(uid) !== null,
  bag() { return G.S.gear.filter(g => !Inv.isEquipped(g.uid)); },

  // equipamento vira instância; o resto continua em pilhas (S.inv)
  addItem(id, n = 1) {
    if (!GEAR[id]) { give(id, n); return { ok: true }; }
    for (let i = 0; i < n; i++) {
      if (Inv.bag().length >= Inv.BAG_MAX) return { ok: false, err: 'Mochila cheia.' };
      G.S.gear.push({ uid: G.S.nextUid++, id, up: 0 });
    }
    return { ok: true };
  },
  removeItem(id, n = 1) {
    if (!GEAR[id]) { take(id, n); return { ok: true }; }
    const free = Inv.bag().filter(g => g.id === id);
    if (free.length < n) return { ok: false, err: 'Peça equipada ou inexistente.' };
    for (let i = 0; i < n; i++) G.S.gear.splice(G.S.gear.indexOf(free[i]), 1);
    return { ok: true };
  },
  canEquip(k, uid) {
    const inst = Inv.byUid(uid); if (!inst) return 'Peça inexistente.';
    const d = GEAR[inst.id];
    if (k === 'l' && G.S.ch < 1) return 'Lyra ainda não está no grupo.';
    if (d.who !== '*' && d.who !== k) return 'Só ' + HEROES[d.who] + ' pode usar.';
    const o = Inv.ownerOf(uid);
    if (o && o !== k) return 'Já equipado em ' + HEROES[o] + '.';
    return null;
  },
  equip(k, uid) {
    const err = Inv.canEquip(k, uid); if (err) return { ok: false, err };
    G.S.eq[k][GEAR[Inv.byUid(uid).id].slot] = uid;   // a peça anterior volta à mochila sozinha
    Inv.clampVitals(); return { ok: true };
  },
  unequip(k, slot) {
    if (!G.S.eq[k][slot]) return { ok: false, err: 'Slot vazio.' };
    if (Inv.bag().length >= Inv.BAG_MAX) return { ok: false, err: 'Mochila cheia.' };
    G.S.eq[k][slot] = null; Inv.clampVitals(); return { ok: true };
  },
  moveItem(i, j) {                                    // troca duas peças de posição na mochila
    const b = Inv.bag(); if (!b[i] || !b[j]) return { ok: false, err: 'Posição inválida.' };
    const g = G.S.gear, a = g.indexOf(b[i]), c = g.indexOf(b[j]);
    [g[a], g[c]] = [g[c], g[a]]; return { ok: true };
  },
  clampVitals() {                                     // equipar não cura; desequipar não deixa HP acima do novo máximo
    for (const k of ['k', 'l']) { const s = heroStats(k); G.S.hp[k] = Math.min(G.S.hp[k], s.hp); G.S.mp[k] = Math.min(G.S.mp[k], s.mp); }
  }
};

function instStats(inst) {
  const d = GEAR[inst.id], b = {};
  for (const s in d.st) b[s] = (b[s] || 0) + d.st[s];
  for (const s in d.up) b[s] = (b[s] || 0) + d.up[s] * inst.up;
  return b;
}
function gearBonus(k) {
  const b = { atk: 0, def: 0, hp: 0, mp: 0 };
  for (const s of SLOTS) {
    const inst = Inv.byUid(G.S.eq[k][s.id]); if (!inst) continue;
    const st = instStats(inst); for (const x in st) b[x] += st[x];
  }
  return b;
}
function previewDelta(k, slot, uid) {                 // quanto os stats mudariam, sem aplicar
  const e = G.S.eq[k], old = e[slot], a = heroStats(k);
  e[slot] = uid; const b = heroStats(k); e[slot] = old;
  return { atk: b.atk - a.atk, def: b.def - a.def, hp: b.hp - a.hp, mp: b.mp - a.mp };
}
const statStr = b => Object.keys(b).filter(s => b[s]).map(s => STAT[s] + ' ' + (b[s] > 0 ? '+' : '') + b[s]).join('  ');

// ----- tela -----
// slots à esquerda (3x2), mochila à direita (6x4, rola), tooltip embaixo. Setas movem, Z age, X sai; toque também.
function inventory() {
  return new Promise(res => {
    const S = G.S, heroes = S.ch >= 1 ? ['k', 'l'] : ['k'];
    const BX = 164, BY = 34, BC = 6, BR = 4, P = 24, SX = 12, SY = 44, SPITCH = 26;
    let hi = 0, area = 'slots', si = 0, bi = 0, top = 0, msg = '', lock = false, list = [];
    const hero = () => heroes[hi];
    const refresh = () => {
      list = Inv.bag().map(g => ({ gear: g })).concat(Object.keys(ITEMS).filter(id => cnt(id) > 0).map(id => ({ id, n: cnt(id) })));
      bi = clamp(bi, 0, Math.max(0, list.length - 1));
      top = clamp(top, 0, Math.max(0, Math.ceil(list.length / BC) - BR));
    };
    async function act() {
      if (area === 'slots') {
        if (si < 0) { hi = (hi + 1) % heroes.length; return; }
        const slot = SLOTS[si].id;
        if (!S.eq[hero()][slot]) { msg = 'Vazio. Escolha uma peça.'; area = 'bag'; return; }
        const r = Inv.unequip(hero(), slot); msg = r.ok ? 'Guardado na mochila.' : r.err;
        sfx(r.ok ? 700 : 120, .06, r.ok ? 'square' : 'sawtooth', .04);
      } else {
        const e = list[bi]; if (!e) return;
        if (e.gear) {
          const r = Inv.equip(hero(), e.gear.uid); msg = r.ok ? 'Equipado em ' + HEROES[hero()] + '.' : r.err;
          sfx(r.ok ? 880 : 120, .06, r.ok ? 'square' : 'sawtooth', .04);
        } else if (ITEMS[e.id].use) { lock = true; await useItem(e.id); lock = false; }
        else msg = 'Sem uso por aqui.';
      }
      refresh();
    }
    function hit(t) {                                  // true se tocou na célula que já estava selecionada
      const cx = Math.floor((t.x - BX) / P), cy = Math.floor((t.y - BY) / P);
      if (cx >= 0 && cx < BC && cy >= 0 && cy < BR) {
        const k = (top + cy) * BC + cx; if (k >= list.length) return false;
        if (area === 'bag' && bi === k) return true; area = 'bag'; bi = k; return false;
      }
      const sx = Math.floor((t.x - SX) / SPITCH), sy = Math.floor((t.y - SY) / SPITCH);
      if (sx >= 0 && sx < 3 && sy >= 0 && sy < 2) {
        const k = sy * 3 + sx; if (area === 'slots' && si === k) return true; area = 'slots'; si = k; return false;
      }
      if (t.y < 24 && t.x < 160) hi = (hi + 1) % heroes.length;
      return false;
    }
    const w = {
      update() {
        if (lock) return;
        if (inp.no) { popWidget(w); res(); return; }
        if (area === 'slots') {
          if (inp.left) { if (si === -1) hi = (hi + heroes.length - 1) % heroes.length; else if (si % 3) si--; }
          if (inp.right) {
            if (si === -1) hi = (hi + 1) % heroes.length;
            else if (si % 3 < 2) si++;
            else { area = 'bag'; bi = Math.max(0, Math.min(list.length - 1, (top + (si / 3 | 0)) * BC)); }
          }
          if (inp.up) si = si >= 3 ? si - 3 : -1;
          if (inp.down) si = si === -1 ? 0 : (si < 3 ? si + 3 : si);
        } else {
          const r = bi / BC | 0, c = bi % BC;
          if (inp.left) { if (c) bi--; else { area = 'slots'; si = Math.min(1, Math.max(0, r - top)) * 3 + 2; } }
          if (inp.right && c < BC - 1 && bi + 1 < list.length) bi++;
          if (inp.up && r > 0) bi -= BC;
          if (inp.down && bi + BC < list.length) bi += BC;
          const nr = bi / BC | 0; if (nr < top) top = nr; if (nr >= top + BR) top = nr - BR + 1;
        }
        if (inp.ok || (G.tap && hit(G.tap))) act().catch(e => { lock = false; console.error(e); });
      },
      draw() {
        const hk = hero(), st = heroStats(hk);
        const eqUid = si >= 0 ? S.eq[hk][SLOTS[si].id] : null;
        const cur = area === 'bag' ? list[bi] : (eqUid ? { gear: Inv.byUid(eqUid) } : null);
        panel(4, 4, 312, 216);
        text((heroes.length > 1 ? '◀ ' : '') + HEROES[hk] + (heroes.length > 1 ? ' ▶' : ''), 12, 9, area === 'slots' && si === -1 ? '#ffffff' : '#ffd866');
        if (msg) text(msg, 306, 9, '#9ff6ff', 'right');
        SLOTS.forEach((s, i) => {
          const x = SX + (i % 3) * SPITCH, y = SY + (i / 3 | 0) * SPITCH, on = area === 'slots' && si === i, inst = Inv.byUid(S.eq[hk][s.id]);
          rect(x, y, 22, 22, on ? '#ffffff' : '#3d6a80'); rect(x + 1, y + 1, 20, 20, '#0e1a26');
          if (inst) drawIcon(iconOf(inst.id), x + 3, y + 3, SLOT_COL[s.id]); else text(s.s, x + 5, y + 4, '#3d6a80');
        });
        if (area === 'slots' && si >= 0) text(SLOTS[si].n, SX, SY + 54, '#9fb8c4');
        const pv = cur && cur.gear && area === 'bag' && !Inv.canEquip(hk, cur.gear.uid) ? previewDelta(hk, GEAR[cur.gear.id].slot, cur.gear.uid) : null;
        [['ATQ', 'atk'], ['DEF', 'def'], ['HP', 'hp'], ['MP', 'mp']].forEach(([l, k], i) => {
          const y = 40 + i * 14; text(l, 94, y, '#9fb8c4'); text(String(st[k]), 122, y, '#ffffff');
          if (pv && pv[k]) text((pv[k] > 0 ? '+' : '') + pv[k], 144, y, pv[k] > 0 ? '#7fe07a' : '#ff9a8a');
        });
        for (let r = 0; r < BR; r++) for (let c = 0; c < BC; c++) {
          const k = (top + r) * BC + c, x = BX + c * P, y = BY + r * P, on = area === 'bag' && bi === k, e = list[k];
          rect(x, y, 22, 22, on ? '#ffffff' : '#27485a'); rect(x + 1, y + 1, 20, 20, '#0e1a26');
          if (!e) continue;
          const id = e.gear ? e.gear.id : e.id;
          drawIcon(iconOf(id), x + 3, y + 3, e.gear ? SLOT_COL[GEAR[id].slot] : (ITEMS[id].mat ? '#8a9aa4' : '#e080a0'));
          if (e.n > 1) text(String(e.n), x + 20, y + 8, '#ffffff', 'right');
          if (e.gear && e.gear.up) text('+' + e.gear.up, x + 2, y + 1, '#ffd866');
        }
        if (top > 0) text('▲', BX + 138, BY - 10, '#9ff6ff');
        if ((top + BR) * BC < list.length) text('▼', BX + 138, BY + BR * P - 2, '#9ff6ff');
        panel(8, 150, 304, 66);
        if (cur) {
          const id = cur.gear ? cur.gear.id : cur.id, d = cur.gear ? GEAR[id] : ITEMS[id];
          drawIcon(iconOf(id), 14, 160, cur.gear ? SLOT_COL[d.slot] : (d.mat ? '#8a9aa4' : '#e080a0'), 2);
          text(d.n + (cur.gear && cur.gear.up ? ' +' + cur.gear.up : ''), 52, 154, '#ffd866');
          const head = cur.gear ? statStr(instStats(cur.gear)) + (d.who !== '*' ? '   (' + HEROES[d.who] + ')' : '') + '\n' : '';
          wrap(head + d.d, 252).slice(0, 4).forEach((ln, i) => text(ln, 52, 166 + i * 11, '#cfeef6'));
        } else text(area === 'bag' ? 'A mochila está vazia.' : 'Slot vazio.', 52, 154, '#5f7884');
      }
    };
    refresh(); G.widgets.push(w);
  });
}
