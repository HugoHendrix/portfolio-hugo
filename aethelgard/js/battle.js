'use strict';
// ===== Combate por turnos com Reversão Temporal =====
function mkHero(k) {
  const s = heroStats(k), S = G.S;
  return { k, n: k === 'k' ? 'Kael' : 'Lyra', hp: Math.min(S.hp[k], s.hp), mp: Math.min(S.mp[k], s.mp), maxhp: s.hp, maxmp: s.mp, atk: s.atk, def: s.def, guard: false, buff: 0, slow: 0, stun: 0, hit: 0 };
}
function mkEnemy(id) {
  const d = ENEMIES[id];
  return { id, n: d.n, hp: d.hp, maxhp: d.hp, atk: d.atk, def: d.def, boss: !!d.boss, stun: 0, shield: 0, vuln: 0, hit: 0, cyc: 0, phase: 1, charge: false, count: 0, cdmg: 0 };
}
function alive(list) { return list.some(x => x.hp > 0); }
function mpCost(sk) { return Math.ceil(sk.mp * (G.S.afin >= 60 ? .7 : 1)); }
function snap(B) { return JSON.stringify({ heroes: B.heroes, enemies: B.enemies, round: B.round, comboCd: B.comboCd }); }

function bmsg(t, frames = 55) {
  return new Promise(res => {
    G.battle.msg = t;
    const w = { t: 0, update() { this.t++; if (this.t >= frames || (this.t > 8 && (inp.ok || inp.no))) { popWidget(w); res(); } }, draw() {} };
    G.widgets.push(w);
  });
}
function epos(B, i) {
  // tudo a 2x, igual aos heróis: chefe é maior porque foi desenhado maior, não porque foi ampliado
  const e = B.enemies[i], sc = 2, c = spr(ENEMIES[e.id].spr);
  let x;
  if (B.enemies[0].boss) x = i === 0 ? 30 : 104 + (i - 1) * 52;
  else x = 44 + i * 58;
  return { x, y: 116 - c.height * sc, sc, w: c.width * sc, h: c.height * sc };
}
function hpos(B, i) { return { x: 252 - i * 22, y: 62 + i * 40 }; }
function posOf(B, t) {
  const hi = B.heroes.indexOf(t);
  if (hi >= 0) { const p = hpos(B, hi); return { x: p.x + 12, y: p.y }; }
  const p = epos(B, B.enemies.indexOf(t)); return { x: p.x + p.w / 2, y: p.y };
}
function floatTxt(B, t, s, c) { const p = posOf(B, t); B.fx.push({ x: p.x, y: p.y, t: 0, s, c: c || '#ffffff' }); }
function hurt(B, t, d) {
  t.hp = Math.max(0, t.hp - d); t.hit = 14;
  if (t.count > 0) t.cdmg += d;
  floatTxt(B, t, String(d), B.heroes.includes(t) ? '#ff9a8a' : '#ffffff'); sfx(150, .08, 'square', .06, -70);
}
async function strike(B, a, t, mult) {
  if (t.shield > 0) { floatTxt(B, t, 'IMUNE', '#9ff6ff'); sfx(900, .1, 'triangle', .05); await wait(22); return 0; }
  let d = Math.max(1, Math.round(a.atk * mult * (.9 + Math.random() * .2) - t.def * (t.buff > 0 ? 1.5 : 1) * .5));
  if (t.vuln > 0) d = Math.round(d * 1.5);
  if (t.guard) d = Math.ceil(d / 2);
  hurt(B, t, d); await wait(18);
  if (t.hp <= 0) await onDown(B, t);
  return d;
}
async function onDown(B, t) {
  if (B.heroes.includes(t)) { await bmsg(t.n + ' caiu!', 40); return; }
  const d = ENEMIES[t.id];
  if (d.phases && t.phase < d.phases.length) {
    const ph = d.phases[t.phase]; t.phase++;
    t.maxhp = t.hp = ph.hp; t.atk = ph.atk; t.def = ph.def; t.cyc = 0; t.count = 0; t.shield = 0; t.vuln = 0;
    B.flash = 30; sfx(90, .6, 'sawtooth', .07, 200);
    await bmsg(ph.msg, 200); return;
  }
  sfx(110, .25, 'sawtooth', .05, -60);
  await bmsg(t.n + ' foi derrotado.', 28);
  if (d.death === 'frag') {
    await bmsg('Fragmentação do Tempo! Os estilhaços drenam o grupo.', 40);
    for (const h of B.heroes) if (h.hp > 0) { hurt(B, h, Math.max(1, Math.round(t.atk * .4))); h.mp = Math.max(0, h.mp - 10); }
    await wait(16);
    for (const h of B.heroes) if (h.hp <= 0 && !h.downSaid) { h.downSaid = 1; await bmsg(h.n + ' caiu!', 40); }
  }
}
function pickHeroTarget(B) { const a = B.heroes.filter(h => h.hp > 0); return a[Math.floor(Math.random() * a.length)]; }
async function eAttack(B, e, t, mult, msg) { await bmsg(msg, 30); await strike(B, e, t, mult); }
async function eAll(B, e, mult, msg) { await bmsg(msg, 40); for (const h of B.heroes) if (h.hp > 0) await strike(B, e, h, mult); }

const AI = {
  async basic(B, e) { const t = pickHeroTarget(B); await eAttack(B, e, t, 1, e.n + ' ataca ' + t.n + '!'); },
  async patrulha(B, e) {
    const t = pickHeroTarget(B);
    if (Math.random() < .25) {
      await eAttack(B, e, t, .7, e.n + ' usa Trava de Marcha!');
      if (t.hp > 0) { t.slow = 2; await bmsg(t.n + ' ficou com Lentidão.', 35); }
    } else await AI.basic(B, e);
  },
  async anomalia(B, e) {
    const t = pickHeroTarget(B);
    if (B.reverted || G.S.mem < 30) await eAttack(B, e, t, 1.6, e.n + ' usa Eco do Passado! As cicatrizes do tempo ardem.');
    else await AI.basic(B, e);
  },
  async vane(B, e) {
    e.cyc++;
    if (e.charge) { e.charge = false; await eAll(B, e, 1.8, 'Vane desce o Martelo de Estase!'); return; }
    if (e.cyc % 4 === 0) {
      e.shield = 2; e.charge = true; sfx(900, .3, 'triangle', .06, -400);
      await bmsg('Vane ergue um Escudo de Estase e arma o martelo. Defenda-se... ou reverta e pegue-o fora de sincronia.', 150); return;
    }
    const t = pickHeroTarget(B); await eAttack(B, e, t, 1, '"A dor é um defeito de fabricação." Vane golpeia ' + t.n + '!');
  },
  async isolde(B, e) {
    e.cyc++;
    const adds = B.enemies.filter(x => x.id === 'ilusao' && x.hp > 0).length;
    if (e.cyc % 4 === 1 && adds < 2) {
      B.enemies = B.enemies.filter(x => x.hp > 0 || x.boss);
      const il = mkEnemy('ilusao'), lost = 100 - G.S.mem;
      il.hp = il.maxhp = Math.round(80 + lost * 1.5); il.atk = Math.round(26 + lost * .2);
      B.enemies.push(il); sfx(500, .4, 'sine', .05, -300);
      await bmsg('Isolde abre uma gaveta do Arquivo: uma memória falha de vocês ganha corpo.' + (lost >= 40 ? ' Há muito o que ela usar.' : ''), 120); return;
    }
    const t = pickHeroTarget(B);
    if (Math.random() < .3) { t.stun = 1; await bmsg('Nostalgia Doentia! ' + t.n + ' fica preso num dia que já passou.', 70); return; }
    await eAttack(B, e, t, 1.1, '"O passado é o único momento puro." Isolde ataca ' + t.n + '!');
  },
  async corvus(B, e) {
    e.cyc++; const t = pickHeroTarget(B);
    if (e.cyc % 3 === 1) { await eAttack(B, e, t, .6, 'Pêndulo Lento! Corvus rouba o compasso de ' + t.n + '.'); if (t.hp > 0) t.slow = 2; }
    else if (e.cyc % 3 === 2) {
      await bmsg('Pêndulo Rápido! Corvus age duas vezes.', 40);
      for (let i = 0; i < 2 && alive(B.heroes); i++) await strike(B, e, pickHeroTarget(B), .85);
    } else await eAttack(B, e, t, 1.7, '"Vocês são fracos. O relógio não é." Sentença do Pêndulo em ' + t.n + '!');
  },
  async diretor(B, e) {
    e.cyc++; const t = pickHeroTarget(B);
    if (e.phase === 1) {
      if (e.cyc % 3 === 0) await eAll(B, e, .8, 'Decomposição! O Diretor mostra a vocês o que o tempo faz.');
      else await eAttack(B, e, t, 1, 'O Diretor ergue a mão, quase com pena, e fere ' + t.n + '.');
    } else if (e.phase === 2) {
      if (e.cyc % 3 === 0) { t.stun = 1; e.hp = Math.min(e.maxhp, e.hp + 90); floatTxt(B, e, '+90', '#7fe07a'); await bmsg('Segundo Perfeito! ' + t.n + ' é alfinetado num instante imóvel. O Diretor se recompõe.', 90); }
      else if (e.cyc % 3 === 1) await eAll(B, e, .85, 'Os espelhos devolvem cada golpe que vocês já levaram.');
      else await eAttack(B, e, t, 1.2, '"Minha filha não sofre mais. Ninguém precisa sofrer." Ele ataca ' + t.n + '!');
    } else {
      if (e.count > 0) {
        e.count--;
        if (e.count > 0) { await bmsg('O Núcleo conta os segundos que restam. Causem dano para interromper! (' + e.cdmg + '/320)', 90); return; }
        if (e.cdmg >= 320) { e.vuln = 2; await bmsg('A Estase Total se estilhaça! O Diretor cambaleia, exposto.', 90); }
        else await eAll(B, e, 2.6, 'ESTASE TOTAL. O mundo inteiro pesa sobre vocês.');
        return;
      }
      if (e.cyc % 4 === 2) { e.count = 2; e.cdmg = 0; sfx(80, .8, 'sawtooth', .07, 300); await bmsg('O Diretor inicia a Estase Total! Causem 320 de dano antes que o segundo se feche.', 150); }
      else if (e.cyc % 2) await eAll(B, e, .9, 'Agulhas de tempo atravessam a sala.');
      else await eAttack(B, e, t, 1.3, '"Fiquem. É só ficar." O Diretor atinge ' + t.n + '.');
    }
  }
};
const ONREV = {
  async vane(B, e) { e.shield = 0; e.charge = false; e.vuln = 3; e.cyc = 0; await bmsg('A reversão pega Vane fora de sincronia: o escudo se desfaz e a armadura fica exposta!', 110); }
};

async function doRevert(B) {
  const S = G.S, i = Math.max(0, B.hist.length - 2), s = JSON.parse(B.hist[i]);
  B.hist.length = i; B.heroes = s.heroes; B.enemies = s.enemies; B.round = s.round - 1; B.comboCd = s.comboCd;
  B.reverted = true; B.rewind = 50; B.active = null; B.cursor = -1; S.reversoes++; addMem(-15);
  sfx(900, .7, 'sawtooth', .06, -800);
  await bmsg('Kael gira a coroa do relógio. O mundo anda para trás.', 80);
  if (S.ch >= 1) await bmsg(S.mem > 70 ? 'Lyra pisca, confusa, por um instante. (Memória −15)' : S.mem >= 30 ? 'Lyra olha para a própria aliança como se fosse de outra pessoa. (Memória −15)' : 'Lyra agradece ao "Sr. Kael" pela ajuda. (Memória −15)', 110);
  if (S.pedido) { S.violacoes++; addAfin(-4); await bmsg('Ela pediu que você não fizesse isso. Você fez. (Afinidade −4)', 120); }
  for (const e of B.enemies) if (e.hp > 0 && ONREV[e.id]) await ONREV[e.id](B, e);
}

async function pickEnemy(B) {
  const list = B.enemies.filter(e => e.hp > 0);
  if (list.length === 1) return list[0];
  const c = await choose(list.map(e => e.n), { x: 124, by: 168, onMove: i => { B.cursor = B.enemies.indexOf(list[i]); } });
  B.cursor = -1;
  return c < 0 ? null : list[c];
}
async function pickAlly(B, deadOk) {
  const list = B.heroes.filter(h => deadOk || h.hp > 0);
  if (list.length === 1) return list[0];
  const c = await choose(list.map(h => h.n + '  ' + h.hp + '/' + h.maxhp), { x: 124, by: 168 });
  return c < 0 ? null : list[c];
}

async function heroTurn(B, h) {
  const S = G.S; h.guard = false;
  if (h.stun > 0) { h.stun--; await bmsg(h.n + ' está preso num segundo imóvel e perde a vez!', 50); return 'acted'; }
  if (h.slow > 0) { h.slow--; if (Math.random() < .5) { await bmsg(h.n + ' está lento demais para agir!', 50); return 'acted'; } }
  B.active = h.k;
  const lyra = B.heroes.find(x => x.k === 'l');
  let st = 0;
  while (true) {
    B.msg = 'Rodada ' + B.round + ' — vez de ' + h.n; B.cursor = -1;
    const ops = [['Atacar', 'atk'], [h.k === 'k' ? 'Técnicas' : 'Alquimia', 'skill']], dis = [false, false];
    if (h.k === 'k' && S.afin >= 60 && lyra && lyra.hp > 0) { ops.push([B.comboCd > 0 ? 'Combinada (' + B.comboCd + ')' : 'Ação Combinada', 'combo']); dis.push(B.comboCd > 0); }
    ops.push(['Itens', 'item'], ['Defender', 'guard']); dis.push(false, false);
    if (h.k === 'k' && S.flags.relogio) { ops.push(['Reverter', 'rev']); dis.push(B.round < 2); }
    if (!B.boss) { ops.push(['Fugir', 'flee']); dis.push(false); }
    const i = await choose(ops.map(o => o[0]), { x: 4, by: H - 4, w: 116, cancel: false, dis, start: st });
    st = i; const a = ops[i][1];
    if (a === 'atk') {
      const t = await pickEnemy(B); if (!t) continue;
      await bmsg(h.k === 'k' ? 'Kael ataca com a chave de precisão!' : 'Lyra arremessa um frasco!', 26);
      await strike(B, h, t, h.k === 'k' ? 1 : .8); return 'acted';
    }
    if (a === 'skill') {
      const list = SKILLS[h.k].filter(s => s.lv <= S.lvl);
      const c = await choose(list.map(s => s.n + '  ' + mpCost(s) + ' MP'), { x: 124, by: 168, dis: list.map(s => h.mp < mpCost(s)), onMove: j => { B.msg = list[j].d; } });
      if (c < 0) continue;
      const sk = list[c]; let t = null;
      if (sk.t === 'one') { t = await pickEnemy(B); if (!t) continue; }
      if (sk.t === 'ally') { t = await pickAlly(B, false); if (!t) continue; }
      h.mp -= mpCost(sk); sfx(520, .15, 'triangle', .05, 400);
      await bmsg(h.n + ' usa ' + sk.n + '!', 30);
      if (sk.t === 'one') { await strike(B, h, t, sk.m); if (sk.stun && t.hp > 0) { if (t.boss) await bmsg(t.n + ' resiste à trava.', 35); else { t.stun = sk.stun; await bmsg(t.n + ' travou!', 30); } } }
      else if (sk.t === 'all') { for (const e of B.enemies.slice()) if (e.hp > 0) await strike(B, h, e, sk.m); }
      else if (sk.t === 'ally') { const v = Math.round(30 + h.atk * 1.8); t.hp = Math.min(t.maxhp, t.hp + v); floatTxt(B, t, '+' + v, '#7fe07a'); await wait(24); }
      else if (sk.t === 'party') { for (const x of B.heroes) x.buff = 3; await bmsg('A pele do grupo ganha um brilho metálico. Defesa aumentada!', 45); }
      return 'acted';
    }
    if (a === 'combo') {
      const c = mpCost({ mp: 5 });
      if (h.mp < c || lyra.mp < c) { await bmsg('MP insuficiente para a Ação Combinada.', 45); continue; }
      const t = await pickEnemy(B); if (!t) continue;
      h.mp -= c; lyra.mp -= c; B.comboCd = 3; sfx(660, .25, 'triangle', .06, 600);
      await bmsg('Ação Combinada! Kael e Lyra se movem como um só.', 45);
      await strike(B, h, t, 1.4);
      if (t.hp > 0) {
        if (S.mem < 40 && Math.random() < .25) await bmsg('Lyra hesita. Por um instante, não sabe quem luta ao lado dela. Errou!', 100);
        else await strike(B, lyra, t, 1.5);
      }
      return 'acted';
    }
    if (a === 'item') {
      const ids = Object.keys(ITEMS).filter(k => cnt(k) > 0 && ['hp', 'mp', 'full', 'oil'].includes(ITEMS[k].use));
      if (!ids.length) { await bmsg('Nenhum item utilizável em batalha.', 40); continue; }
      const c = await choose(ids.map(k => ITEMS[k].n + ' ×' + cnt(k)), { x: 124, by: 168, onMove: j => { B.msg = ITEMS[ids[j]].d; } });
      if (c < 0) continue;
      const id = ids[c], it = ITEMS[id];
      if (it.use === 'oil') {
        take(id); await bmsg(h.n + ' derrama óleo no chão!', 35);
        for (const e of B.enemies) if (e.hp > 0) { if (e.boss) floatTxt(B, e, 'RESISTE', '#9ff6ff'); else e.stun = 1; }
        await wait(20); return 'acted';
      }
      const t = await pickAlly(B, it.use === 'full'); if (!t) continue;
      if (it.use !== 'full' && t.hp <= 0) continue;
      take(id); sfx(700, .12, 'sine', .06, 300);
      if (it.use === 'hp') { t.hp = Math.min(t.maxhp, t.hp + it.v); floatTxt(B, t, '+' + it.v, '#7fe07a'); }
      else if (it.use === 'mp') { t.mp = Math.min(t.maxmp, t.mp + it.v); floatTxt(B, t, '+' + it.v + ' MP', '#8fc8ff'); }
      else { t.hp = t.maxhp; t.mp = t.maxmp; t.downSaid = 0; floatTxt(B, t, 'DE PÉ!', '#7fe07a'); }
      await bmsg(h.n + ' usa ' + it.n + ' em ' + t.n + '.', 35); return 'acted';
    }
    if (a === 'guard') { h.guard = true; await bmsg(h.n + ' se defende.', 26); return 'acted'; }
    if (a === 'rev') {
      B.msg = 'Voltar ao início da rodada anterior. Custa 15 da memória de Lyra.';
      const c = await choose(['Reverter o tempo', 'Não'], { x: 124, by: 168 });
      if (c === 0) return 'revert';
      continue;
    }
    if (a === 'flee') {
      if (Math.random() < .65) { await bmsg('Vocês escapam!', 40); return 'fled'; }
      await bmsg('Não deu para fugir!', 40); return 'acted';
    }
  }
}

async function battle(ids, o = {}) {
  const S = G.S;
  const B = G.battle = {
    enemies: ids.map(mkEnemy), heroes: S.ch >= 1 ? [mkHero('k'), mkHero('l')] : [mkHero('k')],
    round: 0, msg: '', boss: !!o.boss, hist: [], reverted: false, comboCd: 0, fx: [], cursor: -1, active: null, era: S.era, theme: MAPS[S.map].theme, rewind: 0, flash: 24
  };
  sfx(220, .3, 'sawtooth', .06, 500);
  await bmsg(o.intro || (B.enemies.length > 1 ? 'Inimigos bloqueiam o caminho!' : B.enemies[0].n + ' bloqueia o caminho!'), o.intro ? 150 : 45);
  let res = null;
  main: while (!res) {
    B.round++; B.hist.push(snap(B));
    if (S.era === 'futuro' && S.ch >= 1) { addMem(-1); B.fx.push({ x: 250, y: 150, t: 0, s: 'Memória −1', c: '#d0a8ff' }); }
    for (let hi = 0; hi < B.heroes.length; hi++) {
      const h = B.heroes[hi];
      if (h.hp <= 0) continue;
      if (!alive(B.enemies)) break;
      const r = await heroTurn(B, h);
      if (r === 'revert') { await doRevert(B); continue main; }
      if (r === 'fled') { res = 'fled'; break main; }
    }
    B.active = null;
    if (!alive(B.enemies)) { res = 'win'; break; }
    for (const e of B.enemies.slice()) {
      if (e.hp <= 0) continue;
      if (!alive(B.heroes)) break;
      if (e.stun > 0) { e.stun--; await bmsg(e.n + ' está travado.', 30); continue; }
      await AI[ENEMIES[e.id].ai || 'basic'](B, e);
    }
    if (!alive(B.heroes)) {
      if (S.flags.relogio) {
        B.msg = 'O grupo caiu. O relógio ainda pulsa na mão de Kael.';
        const c = await choose(['Reverter o tempo (Memória de Lyra −15)', 'Aceitar a derrota'], { cancel: false });
        if (c === 0) { await doRevert(B); continue main; }
      }
      res = 'lose'; break;
    }
    if (!alive(B.enemies)) { res = 'win'; break; }
    for (const h of B.heroes) { if (h.buff > 0) h.buff--; h.guard = false; }
    for (const e of B.enemies) { if (e.shield > 0) e.shield--; if (e.vuln > 0) e.vuln--; }
    if (B.comboCd > 0) B.comboCd--;
  }
  for (const h of B.heroes) { S.hp[h.k] = Math.max(1, h.hp); S.mp[h.k] = h.mp; }
  if (res === 'win') {
    let xp = 0, g = 0; const drops = {};
    for (const e of B.enemies) {
      const d = ENEMIES[e.id]; xp += d.xp || 0; g += d.g || 0;
      for (const [it, p] of d.drops || []) if (Math.random() < p) drops[it] = (drops[it] || 0) + 1;
    }
    S.battles++; S.kills += B.enemies.length; S.gold += g; S.xp += xp;
    sfx(520, .12, 'triangle', .06); await wait(8); sfx(780, .2, 'triangle', .06);
    await bmsg('Vitória! +' + xp + ' XP, +' + g + ' eg.', 80);
    if (Object.keys(drops).length) { grant(drops); await bmsg('Obteve: ' + lootStr(drops) + '.', 90); }
    while (S.lvl < 20 && S.xp >= xpNeed(S.lvl)) {
      S.xp -= xpNeed(S.lvl); S.lvl++; fullHeal(); sfx(660, .3, 'triangle', .06, 600);
      await bmsg('Nível ' + S.lvl + '! Forças restauradas.', 90);
      for (const k of ['k', 'l']) for (const sk of SKILLS[k]) if (sk.lv === S.lvl && (k === 'k' || S.ch >= 1)) await bmsg((k === 'k' ? 'Kael' : 'Lyra') + ' aprendeu ' + sk.n + '!', 90);
    }
  } else if (res === 'lose') {
    await bmsg('Tudo escurece...', 90);
    await fadeTo(1);
    G.battle = null; S.gold = Math.floor(S.gold * .8); S.era = 'presente'; S.map = 'oficina'; S.x = 15; S.y = 11; placePlayer(); fullHeal(); G.banner = 150; save();
    await fadeTo(0);
    await say(null, 'Vocês acordam na Oficina, sem saber quem os arrastou até ali. Algumas engrenagens se perderam no caminho.');
    return res;
  }
  G.battle = null;
  return res;
}

// ----- fundo de batalha: desenhado uma vez por época + cenário, com degradê pontilhado -----
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const SKY = { passado: ['#d8803c', '#ffd890'], presente: ['#07141c', '#2f5878'], futuro: ['#0a0612', '#4a3070'] };
function ditherBand(c, y0, h, colA, colB) {
  c.fillStyle = colA; c.fillRect(0, y0, W, h); c.fillStyle = colB;
  for (let y = 0; y < h; y++) {
    const t = (y + .5) / h * 16;
    for (let x = 0; x < W; x++) if (t > BAYER[(y & 3) * 4 + (x & 3)] + .5) c.fillRect(x, y0 + y, 1, 1);
  }
}
function battleBg(era, theme) {
  const id = 'bbg|' + era + '|' + theme;
  if (G.cache[id]) return G.cache[id];
  const cv2 = document.createElement('canvas'); cv2.width = W; cv2.height = H;
  const c = cv2.getContext('2d'), p = PAL[era];
  const Q = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  const top = ramp(p.wallB, .55), mid = ramp(p.wallB, 1), low = ramp(p.wallA, 1);
  if (theme === 'city') {
    // céu em degradê e silhueta de casas com algumas janelas acesas
    const mids = mix(SKY[era][0], SKY[era][1], .5);
    ditherBand(c, 0, 50, SKY[era][0], mids); ditherBand(c, 50, 50, mids, SKY[era][1]);
    for (let i = 0; i < 8; i++) {
      const hh = 26 + hash(i, 3) % 26, x = i * 42 - 8, w = 38;
      Q(x, 100 - hh, w, hh, ramp(p.house, .5)); Q(x - 2, 100 - hh - 8, w + 4, 9, ramp(p.roof, .65)); Q(x - 2, 100 - hh - 8, w + 4, 1, ramp(p.roofHi, .8));
      for (let k = 0; k < 3; k++) if (hash(i, k) % 3) Q(x + 5 + k * 11, 100 - hh + 6, 5, 7, hash(i, k + 9) % 2 ? p.glow : ramp(p.wallB, .8));
    }
  } else if (theme === 'cave') {
    // rocha, estalactites e veios de cristal
    ditherBand(c, 0, 50, top, mid); ditherBand(c, 50, 50, mid, low);
    for (let i = 0; i < 14; i++) { const x = hash(i, 21) % W, hh = 10 + hash(i, 22) % 26; for (let k = 0; k < 4; k++) Q(x + k, 0, 8 - k * 2, Math.round(hh * (k + 1) / 4), ramp(p.wallB, .5)); }
    for (let i = 0; i < 9; i++) { const x = hash(i, 31) % W, hh = 8 + hash(i, 32) % 14; Q(x, 100 - hh, 4, hh, ramp(p.accent, .5)); Q(x + 1, 100 - hh - 3, 2, 3, p.glow); Q(x + 4, 100 - hh + 5, 3, hh - 5, ramp(p.accent, .38)); }
  } else {
    // salão com colunas (Oficina e Torre)
    ditherBand(c, 0, 50, top, mid); ditherBand(c, 50, 50, mid, low);
    if (theme === 'interior') for (let i = 0; i < 4; i++) { Q(26 + i * 80, 40, 22, 30, ramp(p.wallB, .7)); Q(28 + i * 80, 42, 18, 26, p.glow); Q(36 + i * 80, 42, 2, 26, ramp(p.wallB, .7)); Q(28 + i * 80, 54, 18, 2, ramp(p.wallB, .7)); }
    for (let i = 0; i < 9; i++) { const x = i * 40 - 6; Q(x, 22, 12, 78, ramp(p.wallA, .85)); Q(x, 22, 3, 78, ramp(p.wallTop, 1)); Q(x + 10, 22, 2, 78, ramp(p.wallB, .8)); Q(x - 2, 18, 16, 5, ramp(p.wallTop, 1.1)); Q(x - 2, 94, 16, 4, ramp(p.wallTop, .8)); }
  }
  Q(0, 98, W, 2, ramp(p.wallTop, .6));
  ditherBand(c, 100, 40, ramp(p.floorB, .55), ramp(p.floorB, .85)); ditherBand(c, 140, 84, ramp(p.floorB, .85), ramp(p.floorA, .9));
  for (let i = 0; i < 7; i++) Q(0, 104 + i * i * 3, W, 1, ramp(p.floorA, .7));
  return G.cache[id] = cv2;
}

function updateBattleFx() {
  const B = G.battle;
  for (const f of B.fx) f.t++;
  B.fx = B.fx.filter(f => f.t < 40);
  for (const x of B.heroes.concat(B.enemies)) if (x.hit > 0) x.hit--;
  if (B.rewind > 0) B.rewind--;
  if (B.flash > 0) B.flash--;
}
function drawBattle() {
  const B = G.battle, p = PAL[B.era], f = G.frame;
  ctx.drawImage(battleBg(B.era, B.theme), 0, 0);
  for (let i = 0; i < 20; i++) if (((f >> 5) + i) % 4) rect(hash(i, 5) % W, 24 + hash(i, 11) % 70, 1, 1, p.dust);
  // inimigos
  B.enemies.forEach((e, i) => {
    if (e.hp <= 0) return;
    const q = epos(B, i), d = ENEMIES[e.id];
    if (e.hit > 0 && (f >> 1) & 1) return;
    const bob = d.spr.startsWith('anom') || d.spr === 'eco' || d.spr === 'fagulha' ? Math.round(Math.sin(f / 14 + i) * 3) - 6 : 0;
    rect(q.x + 4, 114, q.w - 8, 4, 'rgba(0,0,0,.35)');
    drawSpr(spr(d.spr, d.v || 'n'), q.x, q.y + bob, q.sc);
    if (e.shield > 0) { ctx.globalAlpha = .35 + .15 * Math.sin(f / 6); rect(q.x - 4, q.y - 4, q.w + 8, q.h + 8, '#9ff6ff'); ctx.globalAlpha = 1; }
    if (e.vuln > 0) text('EXPOSTO', q.x + q.w / 2, q.y - 12, '#ffd866', 'center');
    if (e.count > 0) text('ESTASE ' + e.count, q.x + q.w / 2, q.y - 12, '#ff7a7a', 'center');
    rect(q.x, 120, q.w, 4, "#05090d"); rect(q.x + 1, 121, Math.max(0, Math.round((q.w - 2) * e.hp / e.maxhp)), 2, e.boss ? '#ff7a7a' : '#ffd866');
    if (B.cursor === i && (f >> 3) & 1) text('▼', q.x + q.w / 2, q.y - 14, '#ffffff', 'center');
  });
  // heróis
  B.heroes.forEach((h, i) => {
    const q = hpos(B, i);
    if (h.hit > 0 && (f >> 1) & 1) return;
    rect(q.x + 4, q.y + 30, 16, 3, 'rgba(0,0,0,.35)');
    if (h.hp <= 0) { ctx.globalAlpha = .4; drawSpr(spr(h.k === 'k' ? 'kael' : 'lyra'), q.x, q.y + 8, 2); ctx.globalAlpha = 1; }
    else drawSpr(spr(h.k === 'k' ? 'kael' : 'lyra', B.active === h.k ? 'n' : 'n'), q.x - (B.active === h.k ? 6 : 0), q.y + (h.guard ? 2 : 0), 2);
  });
  if (B.rewind > 0) { ctx.globalAlpha = .25; for (let y = (f * 3) % 6; y < 160; y += 6) rect(0, y, W, 2, '#9ff6ff'); ctx.globalAlpha = 1; }
  if (B.flash > 0) { ctx.globalAlpha = B.flash / 30; rect(0, 0, W, H, '#ffffff'); ctx.globalAlpha = 1; }
  for (const x of B.fx) text(x.s, x.x, x.y - x.t * .6, x.c, 'center');
  // interface
  panel(4, 3, 312, 30);
  wrap(B.msg || '', 298).slice(0, 2).forEach((ln, i) => text(ln, 11, 5 + i * 12, '#e8f4ff'));
  panel(124, 172, 192, 48);
  B.heroes.forEach((h, i) => {
    const y = 177 + i * 20, act = B.active === h.k;
    text(h.n, 131, y, h.hp <= 0 ? '#7a8a94' : act ? '#ffd866' : '#e8f4ff');
    text('HP ' + h.hp + '/' + h.maxhp, 168, y, h.hp <= h.maxhp * .3 ? '#ff9a8a' : '#cfeef6');
    text('MP ' + h.mp, 252, y, '#8fc8ff');
    rect(168, y + 15, 76, 3, "#05090d"); rect(168, y + 15, Math.round(76 * h.hp / h.maxhp), 3, '#5fe07a');
    let stt = (h.guard ? 'D' : '') + (h.buff > 0 ? '+' : '') + (h.slow > 0 ? 'L' : '') + (h.stun > 0 ? 'X' : '');
    if (stt) text(stt, 296, y, '#ffd866');
  });
}
