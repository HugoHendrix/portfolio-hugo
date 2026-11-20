'use strict';
// ===== Ícones: folha assets/icons.png (células 16x16, 8 colunas). Sem o PNG, o jogo usa ícones provisórios =====
const ICONS = { img: null, ok: false, COLS: 8 };
// índice de cada item na folha; a arte fica separada dos dados do jogo
const ICON_IDX = {
  chave: 0, catalisador: 1, colete: 2, manto: 3, capacete_latao: 4, elmo_chronos: 5, botas_molas: 6,
  anel_liga: 8, alianca: 9, colar_cristal: 10, pingente: 11,
  pocao: 16, pocaoM: 17, eter: 18, elixir: 19, oleo: 20, tonico: 21, flor: 22,
  sucata: 24, cristal: 25, liga: 26, essencia: 27, supra: 28, poeira: 29
};
const iconOf = id => ICON_IDX[id] == null ? 63 : ICON_IDX[id];
const SLOT_COL = { weapon: '#d96a3a', armor: '#5a7ab0', helm: '#c8963c', boots: '#8a5a2c', ring: '#ffd866', neck: '#9ff6ff' };

function loadIcons() {
  return new Promise(res => {
    const i = new Image();
    i.onload = () => { ICONS.img = i; ICONS.ok = true; res(); };
    i.onerror = () => res();
    i.src = 'assets/icons.png';
  });
}
// n: índice na folha; fallback: cor do ícone provisório; s: escala inteira (1 ou 2)
function drawIcon(n, x, y, fallback, s = 1) {
  x = Math.round(x); y = Math.round(y);
  if (ICONS.ok) { ctx.drawImage(ICONS.img, (n % ICONS.COLS) * 16, Math.floor(n / ICONS.COLS) * 16, 16, 16, x, y, 16 * s, 16 * s); return; }
  rect(x + 2 * s, y + 2 * s, 12 * s, 12 * s, '#141018');
  rect(x + 3 * s, y + 3 * s, 10 * s, 10 * s, fallback);
  rect(x + 4 * s, y + 4 * s, 3 * s, 2 * s, shade(fallback, 1.3));
  rect(x + 3 * s, y + 11 * s, 10 * s, 2 * s, shade(fallback, .7));
}
