'use strict';
// ===== Inicialização e tela de título =====
async function titleFlow() {
  G.scene = 'title'; G.battle = null;
  while (true) {
    const sv = loadSave();
    const ops = sv ? ['Continuar', 'Novo Jogo'] : ['Novo Jogo'];
    const c = await choose(ops, { y: 160, cancel: false });
    if (ops[c] === 'Continuar') { G.S = migrate(sv); break; }
    if (sv) {
      const k = await choose(['Não', 'Sim, apagar o save'], { title: 'Começar do zero?', y: 156 });
      if (k !== 1) continue;
    }
    G.S = newState(); fullHeal(); break;
  }
  await fadeTo(1);
  placePlayer(); G.dir = 'down'; G.banner = 150; G.steps = null; G.scene = 'world';
  await fadeTo(0);
  if (G.S.ch === 0 && !G.S.flags.relogio) {
    await say(null, 'Aethelgard. A metrópole parou no exato segundo de uma explosão alquímica. Você acorda na sua oficina. Os pássaros da janela não.');
    await say(null, 'Setas ou WASD para andar. Z ou Enter para interagir. X ou Esc abre o menu.');
  }
}

buildMaps();
setupStory();
const boot = () => { run(titleFlow); requestAnimationFrame(loop); };
const bootAfterIcons = () => loadIcons().then(boot, boot);
if (document.fonts && document.fonts.load) Promise.race([document.fonts.load('16px "Jersey 10"'), new Promise(r => setTimeout(r, 1500))]).then(bootAfterIcons, bootAfterIcons);
else bootAfterIcons();
