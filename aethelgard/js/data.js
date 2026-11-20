'use strict';
// ===== Dados: paletas por época, sprites, itens, inimigos, técnicas, receitas =====
const ERA_NAME = { passado: 'Passado', presente: 'Presente', futuro: 'Futuro' };
const PAL = {
  passado: { bg: '#2a1a0c', floorA: '#c9a05a', floorB: '#b0843f', wallA: '#7a4a2a', wallB: '#4c2c1a', wallTop: '#a8703c', water: '#3f8fb0', waterHi: '#9fd8e8', wood: '#8a5a2c', roof: '#b5452c', roofHi: '#d96a3a', house: '#e2c08a', leaf: '#7fa63a', trunk: '#6b4423', accent: '#ffd866', glow: '#7fe0d0', dust: '#ffe9a8' },
  presente: { bg: '#07141c', floorA: '#4f7f8c', floorB: '#3f6c7a', wallA: '#27485a', wallB: '#16303c', wallTop: '#3d6a80', water: '#2f7f9c', waterHi: '#bff4ff', wood: '#4a6470', roof: '#2f5878', roofHi: '#4a7fa0', house: '#7fa4b0', leaf: '#5fb0b0', trunk: '#3a5560', accent: '#9ff6ff', glow: '#ffc060', dust: '#d8fbff' },
  futuro: { bg: '#0a0612', floorA: '#4a3f5c', floorB: '#3a304a', wallA: '#2a2038', wallB: '#181224', wallTop: '#5a4a78', water: '#3a2a5c', waterHi: '#a080e0', wood: '#3c3244', roof: '#3a2c50', roofHi: '#5c4880', house: '#5a5068', leaf: '#b090f0', trunk: '#2c2434', accent: '#d0a8ff', glow: '#9af078', dust: '#8a7aa8' }
};

const SPR = {
  human: [
    '....oooo....', '...ohhhho...', '..ohhhhhho..', '..ohssssho..', '..osesseso..', '..osssssso..', '...osssso...', '..occaacco..',
    '.occcaaccco.', '.ocdccccdco.', '.osdccccdso.', '..odccccdo..', '..occddcco..', '..occoocco..', '..obboobbo..', '..ooo..ooo..'
  ],
  humanL: [
    '....oooo....', '...ohhhho...', '..ohhhhhho..', '.ohhsssshho.', '.ohsessesho.', '.ohssssssho.','.ohhsssshho.', '.ohccaaccho.',
    '.occcaaccco.', '.ocdccccdco.', '.osdccccdso.', '..odccccdo..', '..occcccco..','.occcddccco.', '..obboobbo..', '..ooo..ooo..'
  ],
  auto: [
    '...oooooo...', '..ommmmmmo..', '..omggggmo..', '..omgwwgmo..', '..omggggmo..', '..ommmmmmo..', '...oommoo...', '.oommmmmmoo.',
    'ommdmmmmdmmo', 'omodmggmdomo', 'omodmmmmdomo', '.o.ommmmo.o.', '...omddmo...', '...omoomo...', '..ommoommo..', '..oooooooo..'
  ],
  anom: [
    '...p.pp.p...', '..pppppppp..', '.ppqqppqqpp.', '..pqwqqwqp..', 'pppqqqqqqppp', '.ppqqddqqpp.', 'pppqqqqqqppp', '..ppqqqqpp..',
    '.pp.pppp.pp.', '....p..p....', '...p....p...', '............'
  ],
  rat: [
    '............', '..oo....oo..', '.ommo..ommo.', '.ommmoommmo.', 'ommwmmmmwmmo', 'ommmmddmmmmo', '.ommmmmmmmo.', '..oo.oo.oo..'
  ]
};

const SP = {
  kael: { t: 'human', p: { h: '#6b4a2c', c: '#3f6fa8', d: '#2c4f7c', a: '#d9a441' } },
  lyra: { t: 'humanL', p: { h: '#b03a48', c: '#3f8f6a', d: '#2c6a4c', a: '#f0e070' } },
  balthazar: { t: 'human', p: { h: '#9a9a9a', c: '#7a3a2a', d: '#54261c', a: '#3a3a3a' } },
  beatrice: { t: 'humanL', p: { h: '#e8e0d0', c: '#e8e8f0', d: '#b0b0c8', a: '#c04040' } },
  mercador: { t: 'human', p: { h: '#2c2c2c', c: '#8a4a9a', d: '#623270', a: '#e0c040' } },
  cid1: { t: 'human', p: { h: '#c8a040', c: '#a05a3a', d: '#74402a', a: '#e8e0c0' } },
  cid2: { t: 'humanL', p: { h: '#3a2a20', c: '#5a7ab0', d: '#3f5880', a: '#e8e0c0' } },
  cid3: { t: 'human', p: { h: '#5a5a5a', c: '#6a8a4a', d: '#4a6434', a: '#c0c0c0' } },
  manequim: { t: 'human', p: { h: '#b03a48', s: '#b08a58', e: '#b08a58', c: '#3f8f6a', d: '#2c6a4c', a: '#f0e070' } },
  patrulheiro: { t: 'auto', p: { m: '#c8963c', g: '#5fe0f0', d: '#7a5a20' } },
  // Elite: crista e ombreiras
  elite: { t: 'auto', p: { m: '#d8d0b0', g: '#5fe0f0', d: '#8a8468' }, parts: [['r', 6, 0, 4, 3, 'o'], ['r', 7, 1, 2, 2, 'g'], ['r', 0, 9, 3, 4, 'o'], ['r', 1, 10, 2, 2, 'm'], ['r', 13, 9, 3, 4, 'o'], ['r', 13, 10, 2, 2, 'm']] },
  // Guarda: lança de cerimônia
  guarda: { t: 'auto', p: { m: '#e0b040', g: '#fff0a0', d: '#9a7420' }, parts: [['r', 14, 0, 2, 17, 'o'], ['r', 14, 3, 1, 14, 'd'], ['r', 14, 0, 1, 3, 'g'], ['r', 13, 1, 1, 1, 'g']] },
  // Sentinela: chifres e ombreiras acesas
  sentinela: { t: 'auto', p: { m: '#5a6474', g: '#ff5a5a', d: '#343c48' }, parts: [['r', 3, 0, 2, 4, 'o'], ['r', 4, 1, 1, 3, 'd'], ['r', 11, 0, 2, 4, 'o'], ['r', 11, 1, 1, 3, 'd'], ['r', 0, 9, 3, 4, 'o'], ['r', 1, 10, 2, 2, 'g'], ['r', 13, 9, 3, 4, 'o'], ['r', 13, 10, 2, 2, 'g']] },
  // Descontrolado: sem um braço, cabeça rachada, faíscas
  descontrolado: { t: 'auto', p: { m: '#8a5a4a', g: '#c080ff', d: '#4a2c28' }, parts: [['r', 11, 10, 5, 5, '.'], ['r', 11, 10, 2, 2, 'o'], ['r', 13, 11, 1, 1, 'g'], ['r', 14, 13, 1, 1, 'g'], ['r', 12, 14, 1, 1, 'g'], ['r', 10, 3, 2, 2, '.'], ['r', 9, 4, 1, 1, 'g']] },
  // Vane: martelo de duas mãos à direita e placa de escudo no braço esquerdo
  vane: {
    t: 'auto', p: { m: '#8898a8', g: '#ff8a3a', d: '#4a5868' },
    big: [['r', 27, 9, 3, 14, 'o'], ['r', 28, 9, 1, 14, 'd'], ['r', 23, 0, 9, 9, 'o'], ['r', 24, 1, 7, 7, 'm'], ['r', 25, 3, 5, 3, 'g'], ['r', 26, 4, 3, 1, 'w'],
      ['r', 0, 16, 8, 15, 'o'], ['r', 1, 17, 6, 13, 'm'], ['r', 2, 19, 4, 9, 'd'], ['r', 3, 21, 2, 5, 'g']]
  },
  cidadao: { t: 'human', p: { h: '#6b4a2c', c: '#a05a3a', d: '#74402a', a: '#e8e0c0' } },
  // Mineiro: capacete com lanterna e picareta
  mineiro: { t: 'human', p: { h: '#2c2c2c', c: '#7a6a4a', d: '#54482f', a: '#e0c040' }, parts: [['r', 4, 2, 8, 3, 'o'], ['r', 5, 3, 6, 1, 'a'], ['r', 7, 1, 2, 2, 'w'], ['r', 14, 5, 1, 12, 'b'], ['r', 12, 4, 4, 1, 'a'], ['r', 12, 5, 1, 1, 'a']] },
  // Raiz: espinhos de cristal na cabeça e nos ombros
  raiz: { t: 'human', p: { h: '#8a60d0', c: '#6a4aa0', d: '#4a3078', a: '#e0c8ff' }, parts: [['r', 3, 0, 1, 4, 'a'], ['r', 2, 2, 1, 4, 'c'], ['r', 12, 0, 1, 5, 'a'], ['r', 13, 3, 1, 3, 'c'], ['r', 0, 9, 2, 1, 'a'], ['r', 1, 8, 1, 4, 'c'], ['r', 14, 9, 2, 1, 'a'], ['r', 14, 8, 1, 5, 'c'], ['r', 7, 1, 2, 2, 'a']] },
  ilusao: { t: 'humanL', p: { h: '#b03a48', c: '#3f8f6a', d: '#2c6a4c', a: '#f0e070' } },
  // Isolde: manto até o chão, tiara e gavetas do Arquivo flutuando em volta
  isolde: {
    t: 'humanL', p: { h: '#e8e0f0', c: '#6a3a8a', d: '#46245e', a: '#f0d060' },
    big: [['r', 5, 27, 22, 9, 'o'], ['r', 6, 27, 20, 8, 'c'], ['r', 6, 34, 20, 1, 'a'], ['r', 11, 28, 1, 6, 'd'], ['r', 16, 28, 1, 6, 'd'], ['r', 21, 28, 1, 6, 'd'],
      ['r', 13, 4, 6, 1, 'a'], ['r', 15, 3, 2, 1, 'a'],
      ['r', 0, 7, 6, 5, 'o'], ['r', 1, 8, 4, 3, 'a'], ['r', 2, 9, 2, 1, 'd'],
      ['r', 26, 2, 6, 5, 'o'], ['r', 27, 3, 4, 3, 'a'], ['r', 28, 4, 2, 1, 'd'],
      ['r', 27, 17, 5, 5, 'o'], ['r', 28, 18, 3, 3, 'a'], ['r', 29, 19, 1, 1, 'd']]
  },
  // Corvus: cartola e um pêndulo pendurado no lugar do braço direito
  corvus: {
    t: 'human', p: { h: '#181820', c: '#2a2a36', d: '#16161e', a: '#c02a3a', s: '#d8c8c0' },
    big: [['r', 10, 0, 12, 6, 'o'], ['r', 11, 1, 10, 4, 'c'], ['r', 11, 3, 10, 1, 'a'], ['r', 7, 5, 18, 2, 'o'], ['r', 8, 5, 16, 1, 'c'],
      ['r', 24, 20, 4, 6, '.'], ['r', 25, 19, 3, 12, 'o'], ['r', 26, 19, 1, 12, 'a'], ['r', 23, 29, 7, 7, 'o'], ['r', 24, 30, 5, 5, 'a'], ['r', 25, 31, 2, 2, 'w']]
  },
  // Diretor: manto branco de barra dourada e uma auréola de mostrador atrás da cabeça
  diretor: {
    t: 'human', p: { h: '#f0f0f0', c: '#f4f0e0', d: '#c8c0a0', a: '#ffd040', s: '#e8d8c8' },
    big: [['r', 7, 27, 18, 9, 'o'], ['r', 8, 27, 16, 8, 'c'], ['r', 8, 34, 16, 1, 'a'], ['r', 15, 28, 2, 6, 'd'],
      ['ring', 15.5, 12, 11, 'a'], ['ring', 15.5, 12, 10, 'a'],
      ['b', 15, 0, 2, 2, 'a'], ['b', 3, 11, 2, 2, 'a'], ['b', 27, 11, 2, 2, 'a'], ['b', 7, 3, 2, 2, 'a'], ['b', 23, 3, 2, 2, 'a']]
  },
  anomalia: { t: 'anom', p: { p: '#5a3a8a', q: '#2a1a4a', d: '#e080ff' } },
  // Anomalia Maior: chifres, espinhos e um terceiro olho
  anomalia2: { t: 'anom', p: { p: '#8a2a5a', q: '#3a1028', d: '#ff80a0' }, parts: [['r', 7, 0, 2, 3, 'p'], ['r', 3, 1, 1, 3, 'p'], ['r', 12, 1, 1, 3, 'p'], ['r', 0, 7, 2, 1, 'p'], ['r', 14, 7, 2, 1, 'p'], ['r', 0, 10, 2, 1, 'p'], ['r', 14, 10, 2, 1, 'p'], ['r', 7, 5, 2, 1, 'd']] },
  // Eco: auréola pálida
  eco: { t: 'anom', p: { p: '#b0a8d8', q: '#5a5488', d: '#ffffff' }, parts: [['r', 4, 0, 8, 1, 'd'], ['r', 3, 1, 1, 1, 'd'], ['r', 12, 1, 1, 1, 'd'], ['r', 5, 13, 1, 2, 'p'], ['r', 10, 13, 1, 2, 'p']] },
  // Fagulha: chama no topo
  fagulha: { t: 'anom', p: { p: '#f0a030', q: '#b04a18', d: '#fff0a0' }, parts: [['r', 7, 0, 2, 2, 'd'], ['r', 6, 1, 4, 2, 'p'], ['r', 5, 2, 1, 1, 'p'], ['r', 10, 2, 1, 1, 'p'], ['r', 8, 0, 1, 1, 'w']] },
  rato: { t: 'rat', p: { m: '#9a7a4a', d: '#5a4020' } }
};

const ITEMS = {
  pocao: { n: 'Poção', d: 'Restaura 80 HP de um aliado.', use: 'hp', v: 80 },
  pocaoM: { n: 'Poção Maior', d: 'Restaura 220 HP de um aliado.', use: 'hp', v: 220 },
  eter: { n: 'Éter', d: 'Restaura 40 MP de um aliado.', use: 'mp', v: 40 },
  elixir: { n: 'Elixir Alquímico', d: 'Reergue um aliado caído e restaura todo o HP e MP.', use: 'full' },
  oleo: { n: 'Óleo de Engrenagem', d: 'Em batalha: trava inimigos comuns por 1 rodada.', use: 'oil' },
  tonico: { n: 'Tônico de Lembrança', d: 'Fora de batalha: Lyra recupera 8 de memória.', use: 'mem', v: 8 },
  flor: { n: 'Flor de Latão', d: 'Um presente feito à mão. Entregue a Lyra na Oficina.' },
  sucata: { n: 'Sucata de Latão', mat: 1, sell: 4, d: 'Restos de autômatos. Presente.' },
  cristal: { n: 'Cristal Eterizado', mat: 1, sell: 14, d: 'Tempo solidificado. Mina, no Presente.' },
  liga: { n: 'Liga Mecânica Antiga', mat: 1, sell: 10, d: 'Metal de antes da estase. Só existe no Passado.' },
  essencia: { n: 'Essência Alquímica Pura', mat: 1, sell: 12, d: 'Destilada no Passado, quando as feiras ainda abriam.' },
  supra: { n: 'Cristal Supranumerário', mat: 1, sell: 40, d: 'Cresce onde o tempo já acabou. Só no Futuro.' },
  poeira: { n: 'Poeira do Tempo', mat: 1, sell: 20, d: 'O que sobra de uma Anomalia.' }
};

const RECIPES = [
  { id: 'oleo', cost: { sucata: 2 } },
  { id: 'eter', cost: { cristal: 1, essencia: 1 } },
  { id: 'pocaoM', cost: { essencia: 2, cristal: 1 } },
  { id: 'flor', cost: { liga: 2, essencia: 1 } },
  { id: 'tonico', cost: { essencia: 3, poeira: 1 } },
  { id: 'elixir', cost: { essencia: 2, supra: 1 } }
];

// custo para chegar ao nível (índice) de cada equipamento
const FORGE = [null,
  { g: 40, sucata: 3 },
  { g: 90, sucata: 4, cristal: 2 },
  { g: 180, liga: 4, cristal: 3 },
  { g: 320, liga: 5, essencia: 2, poeira: 2 },
  { g: 600, supra: 5, liga: 4 },
  { g: 1000, supra: 8, poeira: 4 }
];
const EQUIP = [
  { k: 'kw', n: 'Chave de Precisão (Kael)', d: '+4 de ataque por nível.' },
  { k: 'ka', n: 'Colete de Molas (Kael)', d: '+3 de defesa e +12 HP por nível.' },
  { k: 'lw', n: 'Catalisador (Lyra)', d: '+4 de poder alquímico por nível.' },
  { k: 'la', n: 'Manto Tratado (Lyra)', d: '+3 de defesa e +12 HP por nível.' }
];

// ----- equipamento: definições (as instâncias vivem em S.gear) -----
const SLOTS = [
  { id: 'weapon', n: 'Arma', s: 'Ar' }, { id: 'armor', n: 'Armadura', s: 'Ad' }, { id: 'helm', n: 'Capacete', s: 'Cp' },
  { id: 'boots', n: 'Botas', s: 'Bt' }, { id: 'ring', n: 'Anel', s: 'An' }, { id: 'neck', n: 'Colar', s: 'Cl' }
];
const STAT = { atk: 'ATQ', def: 'DEF', hp: 'HP', mp: 'MP' };
// who: 'k' | 'l' | '*'   st: bônus fixo   up: bônus por nível de forja (só peças com up são forjáveis)
// Dano = atq × mult − def × 0,5: por isso a defesa vem em passos de +4 a +10.
const GEAR = {
  chave: { n: 'Chave de Precisão', slot: 'weapon', who: 'k', st: {}, up: { atk: 4 }, d: 'Afinada ao milímetro.' },
  catalisador: { n: 'Catalisador', slot: 'weapon', who: 'l', st: {}, up: { atk: 4 }, d: 'Concentra a chama alquímica.' },
  colete: { n: 'Colete de Molas', slot: 'armor', who: 'k', st: {}, up: { def: 3, hp: 12 }, d: 'Absorve o impacto.' },
  manto: { n: 'Manto Tratado', slot: 'armor', who: 'l', st: {}, up: { def: 3, hp: 12 }, d: 'Tecido banhado em solvente.' },
  capacete_latao: { n: 'Capacete de Latão', slot: 'helm', who: '*', st: { def: 4 }, up: { def: 1 }, d: 'Sucata de patrulheiro, bem polida.' },
  elmo_chronos: { n: 'Elmo da Chronos', slot: 'helm', who: '*', st: { def: 8, mp: 6 }, up: { def: 1 }, d: 'Ainda tiquetaqueia, baixinho.' },
  botas_molas: { n: 'Botas de Mola', slot: 'boots', who: '*', st: { def: 2, hp: 14 }, up: { hp: 4 }, d: 'Amortecem cada passo.' },
  anel_liga: { n: 'Anel de Liga Antiga', slot: 'ring', who: '*', st: { atk: 4 }, up: { atk: 1 }, d: 'Metal de antes da estase.' },
  alianca: { n: 'Aliança de Engrenagens', slot: 'ring', who: 'k', st: { atk: 6 }, up: {}, d: 'Da sua mãe. Guarda memória como relógio guarda corda.' },
  colar_cristal: { n: 'Colar de Cristal', slot: 'neck', who: '*', st: { mp: 12 }, up: { mp: 3 }, d: 'Tempo solidificado.' },
  pingente: { n: 'Pingente de Essência', slot: 'neck', who: 'l', st: { mp: 20, atk: 2 }, up: { mp: 4 }, d: 'Destilado no Passado.' }
};

const SKILLS = {
  k: [
    { n: 'Golpe de Precisão', mp: 4, lv: 1, t: 'one', m: 1.6, d: 'Golpe forte em um alvo.' },
    { n: 'Trava de Engrenagem', mp: 6, lv: 3, t: 'one', m: .8, stun: 1, d: 'Dano leve e trava o alvo por 1 rodada. Chefes resistem.' },
    { n: 'Sobrecarga', mp: 9, lv: 5, t: 'all', m: 1.1, d: 'Atinge todos os inimigos.' },
    { n: 'Ruptura de Mola', mp: 14, lv: 9, t: 'one', m: 2.4, d: 'Golpe devastador em um alvo.' }
  ],
  l: [
    { n: 'Chama Alquímica', mp: 5, lv: 1, t: 'one', m: 1.7, d: 'Fogo destilado em um alvo.' },
    { n: 'Bálsamo', mp: 6, lv: 2, t: 'ally', heal: 1, d: 'Cura um aliado.' },
    { n: 'Névoa Corrosiva', mp: 10, lv: 5, t: 'all', m: 1.15, d: 'Atinge todos os inimigos.' },
    { n: 'Transmutar Escudo', mp: 8, lv: 7, t: 'party', buff: 1, d: 'Aumenta a defesa do grupo por 3 rodadas.' },
    { n: 'Solve et Coagula', mp: 16, lv: 10, t: 'one', m: 2.5, d: 'Desfaz e refaz a matéria de um alvo.' }
  ]
};

const ENEMIES = {
  patrulheiro: { n: 'Patrulheiro da Chronos', spr: 'patrulheiro', hp: 34, atk: 11, def: 4, xp: 8, g: 6, drops: [['sucata', .6], ['capacete_latao', .04]], ai: 'patrulha' },
  cidadao: { n: 'Cidadão Cristalizado', spr: 'cidadao', v: 'crystal', hp: 28, atk: 12, def: 2, xp: 9, g: 4, drops: [['cristal', .3], ['sucata', .3]], death: 'frag' },
  mineiro: { n: 'Mineiro Cristalizado', spr: 'mineiro', v: 'crystal', hp: 60, atk: 20, def: 6, xp: 20, g: 10, drops: [['cristal', .45], ['colar_cristal', .05]], death: 'frag' },
  anomalia: { n: 'Anomalia do Tempo', spr: 'anomalia', hp: 55, atk: 22, def: 4, xp: 22, g: 12, drops: [['poeira', .4]], ai: 'anomalia' },
  rato: { n: 'Rato de Engrenagem', spr: 'rato', hp: 70, atk: 26, def: 6, xp: 26, g: 10, drops: [['liga', .45], ['anel_liga', .05]] },
  fagulha: { n: 'Fagulha Alquímica', spr: 'fagulha', hp: 60, atk: 30, def: 4, xp: 30, g: 12, drops: [['essencia', .5], ['pingente', .05]] },
  guarda: { n: 'Guarda de Latão', spr: 'guarda', hp: 110, atk: 32, def: 12, xp: 40, g: 22, drops: [['liga', .6], ['botas_molas', .05]], ai: 'patrulha' },
  elite: { n: 'Patrulheiro de Elite', spr: 'elite', hp: 120, atk: 34, def: 12, xp: 45, g: 30, drops: [['sucata', .8], ['cristal', .4], ['capacete_latao', .08]], ai: 'patrulha' },
  sentinela: { n: 'Sentinela da Torre', spr: 'sentinela', hp: 160, atk: 42, def: 16, xp: 70, g: 40, drops: [['sucata', .6], ['cristal', .4], ['elmo_chronos', .08]], ai: 'patrulha' },
  anomalia2: { n: 'Anomalia Maior', spr: 'anomalia2', hp: 130, atk: 46, def: 8, xp: 75, g: 40, drops: [['poeira', .55]], ai: 'anomalia' },
  descontrolado: { n: 'Autômato Descontrolado', spr: 'descontrolado', hp: 190, atk: 48, def: 14, xp: 100, g: 50, drops: [['supra', .4], ['liga', .3], ['anel_liga', .06]] },
  raiz: { n: 'Raiz de Cristal', spr: 'raiz', v: 'vcrystal', hp: 170, atk: 40, def: 22, xp: 90, g: 30, drops: [['supra', .55], ['colar_cristal', .08]], death: 'frag' },
  eco: { n: 'Eco do Que Virá', spr: 'eco', hp: 140, atk: 52, def: 8, xp: 110, g: 45, drops: [['poeira', .6], ['supra', .25], ['pingente', .08]], ai: 'anomalia' },
  ilusao: { n: 'Memória Falha', spr: 'ilusao', v: 'ghost', hp: 80, atk: 26, def: 6, xp: 0, g: 0 },
  vane: { n: 'Vane, o Armeiro da Estase', spr: 'vane', boss: 1, hp: 620, atk: 26, def: 10, xp: 150, g: 200, ai: 'vane' },
  isolde: { n: 'Lady Isolde, a Arquivista', spr: 'isolde', boss: 1, hp: 1150, atk: 36, def: 12, xp: 400, g: 400, ai: 'isolde' },
  corvus: { n: 'Corvus, o Executor', spr: 'corvus', boss: 1, hp: 1800, atk: 46, def: 16, xp: 800, g: 600, ai: 'corvus' },
  diretor: {
    n: 'Diretor Supremo Aethelgard V', spr: 'diretor', boss: 1, hp: 1200, atk: 50, def: 16, xp: 0, g: 0, ai: 'diretor',
    phases: [null, { hp: 1400, atk: 54, def: 18, msg: '"O tempo não é vida. É apenas o motor da decomposição." Os espelhos da sala se voltam para vocês.' },
      { hp: 1600, atk: 58, def: 20, msg: 'O Diretor encosta a mão no Núcleo. O ar endurece como vidro.' }]
  }
};
