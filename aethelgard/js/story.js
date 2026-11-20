'use strict';
// ===== História: entidades dos mapas, cenas, chefes e finais =====
const E = (map, o) => { MAPS[map].ents.push(o); return o; };
const obj = (map, x, y, sub, act, when) => E(map, { x, y, kind: 'obj', sub, act, when });
const npc = (map, x, y, sprk, act, when, v) => E(map, { x, y, kind: 'npc', spr: sprk, var: v, act, when });
const now = S => S.era === 'presente', past = S => S.era === 'passado', fut = S => S.era === 'futuro';

const STORY = {
  async enter() {
    const S = G.S;
    if (S.map === 'cidade' && S.ch === 1) return hubArrival();
    if (S.map === 'oficina' && S.era === 'passado' && S.ch === 3) return midpoint();
    if (S.map === 'cidade' && S.era === 'presente' && S.ch === 4 && !S.distrito) return ataque();
    if (S.map === 'oficina' && S.era === 'presente' && S.ch === 4 && S.flags.isolde) return crise();
  }
};

// ---------- cenas principais ----------
async function intro() {
  const S = G.S;
  await say(null, 'O Relógio de Bolso está rachado. O ponteiro dos segundos treme sem sair do lugar, igual aos pássaros lá fora, parados no meio do voo.');
  await say('Kael', 'Parou tudo. Tudo, menos eu.');
  await say(null, 'Ao tocar a coroa do relógio, você sente o segundo anterior ainda morno entre os dedos. Dá para voltar a ele.');
  S.flags.relogio = 1;
  await say(null, 'A porta estoura. Um Patrulheiro da Chronos entra, com um pêndulo girando ao contrário atrás do vidro do rosto: "PROTÓTIPO NÃO AUTORIZADO. ENTREGA IMEDIATA."');
  const c = await choose(['Enfrentar a patrulha', 'Derramar óleo no chão e derrubá-la'], { title: 'O que fazer?' });
  if (c === 0) {
    const r = await battle(['patrulheiro'], { intro: 'Z confirma, X volta. A partir da 2ª rodada, Kael pode REVERTER o tempo. Isso tem um preço que você ainda não conhece.' });
    if (r !== 'win') return;
  } else {
    await say(null, 'O autômato patina, gira os braços e desaba contra a estante. Você recolhe o que sobrou dele.');
    give('sucata', 3);
  }
  await say(null, 'Um frasco estoura na soleira. Fumaça verde. Do meio dela sai Lyra: sua esposa, sumida desde a explosão.');
  await say('Lyra', 'Kael! Você está se mexendo. Graças aos céus, você está se mexendo.');
  await say('Lyra', 'O Núcleo do Relógio Central entrou em sobrecarga. Sete rotações, e a estase vira pedra para sempre. Eu conheço o caminho até a Resistência.');
  const d = await choose(['"Vamos. Depois você me conta o resto."', '"Você trabalhava para a Chronos. O que mais eu não sei?"'], { title: 'Kael' });
  if (d === 0) { S.afin = 15; await say('Lyra', '(Ela aperta sua mão, aliviada.) Depois. Eu prometo.'); }
  else { S.afin = 10; await say('Lyra', '...Muita coisa. Mas não aqui. Não agora.'); }
  S.ch = 1; fullHeal(); save();
  await say(null, 'Lyra entrou no grupo. O alçapão no canto da Oficina desce para os Aquedutos. (X abre o menu, com o objetivo atual.)');
}

async function hubArrival() {
  const S = G.S;
  await say(null, 'A Cidade Baixa. Gente travada no ar em posição de corrida, uma xícara caindo há dias sem chegar ao chão. Entre as estátuas, uns poucos ainda se movem.');
  await say('Irmã Beatrice', 'Lyra? Você voltou. E trouxe alguém que anda. Então ainda dá tempo.');
  await say('Lyra', 'A Chronos tem três Tenentes guardando o caminho até o Núcleo. O primeiro, Vane, se instalou na Mina de Cristal, a leste.');
  await say('Mestre Balthazar', 'Tragam sucata e cristal que eu forjo o que precisarem. E olhem o quadro de encomendas: a Resistência paga bem por material.');
  S.ch = 2; fullHeal(); save();
  await say(null, 'A Cidade Baixa é o seu refúgio. Forja, hospital, mercado e encomendas ficam aqui. A porta a noroeste volta para a Oficina.');
}

async function vaneFight() {
  const S = G.S;
  await say('Vane', 'Carne dói. Carne apodrece. Eu ofereço liga metálica: imutável, indolor. E vocês vêm aqui recusar um presente.');
  const r = await battle(['vane'], { boss: 1, intro: 'Vane, o Armeiro da Estase! O escudo dele é invulnerável... a não ser que o tempo o pegue desprevenido.' });
  if (r !== 'win') return;
  S.flags.vane = 1; S.eras.passado = true; S.ch = 3;
  await say('Vane', 'Vai doer... em vocês. Sempre dói. Era só isso que eu queria poupar.');
  await say(null, 'Da armadura partida cai um Núcleo de Fissura. O Relógio de Bolso o engole como uma engrenagem que faltava.');
  await say('Lyra', 'Isso abre fissuras para o Passado. Kael... tem uma coisa que eu preciso te mostrar. Na Oficina. No dia do nosso casamento.');
  fullHeal(); save();
  await say(null, 'Fissuras Temporais agora aparecem na Mina, na Cidade Baixa, nos Aquedutos e na Oficina. No Passado há materiais que não existem mais.');
}

async function midpoint() {
  const S = G.S;
  await say(null, 'A Oficina, dourada. Fitas no teto, duas canecas na bancada. Uma Lyra de vestido simples corre e abraça você com força, rindo.');
  await say('Lyra (do Passado)', 'Você demorou! As alianças ficaram lindas. Peças de relógio velho... só você mesmo.');
  await say(null, 'Ao seu lado, a Lyra do Presente observa a si mesma. Depois aponta para a janela: no alto do Relógio Central, um brilho verde começa a crescer.');
  await say('Lyra', 'Naquela noite a Chronos ia testar o Núcleo em você. Um mecânico de precisão, a cobaia perfeita. Eu sabotei o reator para te tirar de lá.');
  await say('Lyra', 'A explosão que parou o mundo, Kael... fui eu. Para salvar você.');
  const c = await choose(['Acolher: "Você me escolheu. Eu escolho você."', 'Acusar: "Você parou o mundo inteiro por mim?"'], { title: 'Kael' });
  if (c === 0) { addAfin(15); await say('Lyra', '(Ela encosta a testa na sua.) Eu faria de novo. É isso que me assusta.'); }
  else { addAfin(-10); await say('Lyra', 'Parei. E carrego cada estátua daquela cidade. Não precisa me lembrar. Logo eu não vou lembrar de nada mesmo.'); }
  S.verdade = true; S.flags.verdade_revelada = 1; S.ch = 4; save();
  await say(null, 'A Lyra do Passado deixa um baú para "o Kael de amanhã". Você pode voltar aqui sempre que quiser. Ela sempre vai te abraçar.');
  await say('Lyra', 'Tem algo errado no Presente. Estou sentindo. Vamos voltar.');
}

async function ataque() {
  const S = G.S;
  await say(null, 'Sirenes de pêndulo. Patrulheiros de Elite descem sobre a Cidade Baixa em duas colunas: uma rumo à Forja dos Mecânicos, outra rumo ao Hospital Alquímico.');
  await say('Mestre Balthazar', 'Kael! A forja! Sem ela, ninguém aqui tem arma!');
  await say('Irmã Beatrice', 'Os pacientes não podem correr! Estão parados no limiar da morte, e nem morrer em paz eles conseguem!');
  const c = await choose(['Socorrer a Forja dos Mecânicos', 'Socorrer o Hospital Alquímico'], {
    title: 'Só dá tempo de um', cancel: false,
    desc: ['A forja segue barata. Remédios do hospital ficam escassos e caros.', 'O hospital segue abastecido. A forja, danificada, encarece.']
  });
  const r = await battle(['elite', 'elite', 'elite'], { boss: 1, intro: 'Patrulheiros de Elite! "DISTRITO MARCADO PARA PURIFICAÇÃO."' });
  if (r !== 'win') return;
  S.distrito = c === 0 ? 'MECANICOS' : 'ALQUIMICOS'; addAfin(5);
  if (c === 0) await say('Irmã Beatrice', 'Vocês seguraram a forja. O hospital... perdeu quase todo o estoque. Eu entendo. De verdade. Só não me peça para sorrir hoje.');
  else await say('Mestre Balthazar', 'Salvaram os doentes. A forja queimou pela metade. Vou cobrar mais caro pelo carvão, não por mágoa. Bom, um pouco por mágoa.');
  await say('Lyra', 'O ataque veio do Arquivo dos Segundos. Lady Isolde guarda a chave da Torre lá. Mas o Arquivo só existe no Passado: uma porta ao norte da sala nordeste dos Aquedutos.');
  save();
}

async function isoldeFight() {
  const S = G.S;
  await say('Lady Isolde', 'Shhh. Aqui cada segundo está catalogado. O seu casamento está na gaveta 11.204. Querem ver o que sobrou dele?');
  const r = await battle(['isolde'], { boss: 1, intro: 'Lady Isolde, a Arquivista dos Segundos! Ela dá corpo às memórias que Lyra já perdeu.' });
  if (r !== 'win') return;
  S.flags.isolde = 1; S.eras.futuro = true;
  await say('Lady Isolde', 'Vocês vão trocar o único momento puro por... um depois. O depois é só perda, criança.');
  await say(null, 'Isolde se desfaz em fichas de arquivo. Entre elas, a Chave da Torre e uma fissura que aponta para a frente: o Futuro.');
  await say('Lyra', 'Kael, eu... como a gente chegou aqui? Não, espera. Lembrei. Vamos para casa um pouco.');
  fullHeal(); save();
  await say(null, 'O Futuro agora pode ser alcançado pelas Fissuras. Lá estão os Cristais Supranumerários, mas cada rodada de combate custa memória a Lyra.');
}

async function crise() {
  const S = G.S;
  await say(null, 'Na Oficina, Lyra para diante da bancada. Segura a própria aliança contra a luz, como quem avalia uma peça de cliente.');
  await say('Lyra', memTier() === 2 ? 'Peças de relógio velho. Eu lembro... mas a lembrança está ficando fina, Kael. Como papel molhado.' : memTier() === 1 ? 'Uma aliança mecânica? Kael... de quem era este anel antes de a gente se mudar para cá?' : 'É uma peça bonita, Sr. Kael. O senhor deveria vendê-la para comprar peças de reposição.');
  await say(null, 'No fundo da gaveta está a Aliança de Engrenagens da sua mãe: uma relíquia que guarda memória como um relógio guarda corda.');
  const c = await choose(['Dar corda na relíquia por Lyra', 'Guardar a relíquia para a batalha'], {
    title: 'A relíquia de família', cancel: false,
    desc: ['A relíquia se gasta. Memória de Lyra +30, Afinidade +10.', 'Kael a engasta na chave: +6 de ataque, para sempre. Lyra continua esquecendo.']
  });
  if (c === 0) { addMem(30); addAfin(10); await say('Lyra', 'Ah. A chuva no zinco. Seu cheiro de óleo de máquina. Você, de joelhos, com um anel feito de sobra de relógio. Voltou. Obrigada.'); }
  else {
    S.flags.relicKept = 1; Inv.addItem('alianca'); Inv.equip('k', S.gear[S.gear.length - 1].uid);
    await say(null, 'Você coloca a relíquia no dedo. A chave de precisão passa a girar mais firme na sua mão. Lyra observa, educada, sem entender o que acabou de perder.');
  }
  await say('Lyra', 'Kael, me escuta enquanto eu ainda sou eu. Cada vez que você volta o relógio, some um pedaço de mim.');
  await say('Lyra', 'Se eu cair em batalha de novo... não volte o relógio. Promete que vai me deixar ir.');
  await choose(['"Eu prometo."', '(Ficar em silêncio)'], { title: 'Kael', cancel: false });
  await say(null, 'O comando Reverter continua no seu menu. A promessa não trava o botão. Só você pode cumpri-la.');
  S.pedido = true; S.ch = 5; save();
  await say(null, 'Com a Chave da Torre, o portão norte da Cidade Baixa se abre.');
}

async function corvusFight() {
  const S = G.S;
  await say('Corvus', 'Um relojoeiro e uma culpada. Sabem o que eu vejo lá de cima? Formigas pedindo para serem governadas por um ponteiro.');
  const r = await battle(['corvus'], { boss: 1, intro: 'Corvus, o Executor do Pêndulo! Ele rouba e acelera o compasso da batalha.' });
  if (r !== 'win') return;
  S.flags.corvus = 1; S.ch = 6;
  await say('Corvus', 'Hm. O pêndulo... errou. Subam. Ele gosta de visitas. Coleciona.');
  fullHeal(); save();
}

async function diretorFight() {
  const S = G.S;
  await say(null, 'Uma sala de espelhos. No centro, sentado e imóvel, um velho de branco contempla a cidade parada como um colecionador contempla borboletas em alfinetes.');
  await say('Diretor Supremo', 'Minha filha morreu numa terça-feira qualquer. Uma praga. O tempo passou por cima dela como passa por cima de tudo.');
  await say('Diretor Supremo', 'Eu não parei o mundo por crueldade, relojoeiro. Parei por amor. Você, de todos, deveria entender. Olhe para ela.');
  const c = await choose(['Enfrentar o Diretor', 'Ainda não'], { title: 'O Núcleo pulsa atrás dele' });
  if (c !== 0) return;
  const r = await battle(['diretor'], { boss: 1, intro: 'Diretor Supremo Aethelgard V. Três fases. Use tudo o que vocês construíram.' });
  if (r !== 'win') return;
  await ending();
}

async function ending() {
  const S = G.S, t = memTier();
  G.scene = 'black';
  await say(null, 'O Diretor cai de joelhos. O Núcleo fica exposto: um coração de vidro verde, batendo no ritmo de Lyra.');
  await say('Diretor Supremo', 'Ah. Você ainda não sabe. Foi o feitiço dela que acendeu isto. O corpo dela é o hospedeiro da estase.');
  await say('Diretor Supremo', 'Desligue o Núcleo e todo o tempo acumulado cai sobre ela de uma vez. Minutos, relojoeiro. Ela terá minutos.');
  await say('Lyra', t === 2 ? 'Kael. Você prometeu.' : t === 1 ? 'Kael... eu não lembro bem o que te pedi. Mas sei que pedi. Cumpra.' : 'Sr. Kael, seja o que for que o senhor me prometeu... eu acho que era importante para mim.');
  const c = await choose(['Deixar o tempo fluir', 'Manter a estase'], {
    title: 'A última atitude', cancel: false,
    desc: ['O mundo volta a viver. Lyra morre em minutos, nos seus braços.', 'Lyra vive para sempre, e nunca mais perde memória. O mundo vira pedra.']
  });
  if (c === 0) {
    S.final = 'FLUIR';
    await say(null, 'Kael solta a coroa do relógio. O Núcleo se apaga. Lá fora, um pássaro termina o voo que começou sete rotações atrás.');
    await say(null, 'A xícara enfim chega ao chão e se quebra. Alguém ri. Alguém chora. O tempo acumulado encontra Lyra de uma vez só.');
    await say('Lyra', t === 2 ? 'Eu lembro das alianças. Das peças de relógio velho. Lembro de tudo, Kael. Obrigada por me deixar levar isso comigo.' : t === 1 ? 'Tem um anel... eu sei que ele importa. Fica aqui comigo até eu lembrar por quê.' : 'O senhor foi muito gentil comigo, Sr. Kael. Não sei por quê. Mas foi bom não estar sozinha.');
    if (S.violacoes > 0) await say(null, 'Você quebrou a promessa ' + S.violacoes + (S.violacoes === 1 ? ' vez' : ' vezes') + ' depois de fazê-la. Desta vez, cumpriu.');
    await say(null, 'Ela morre em poucos minutos, nos seus braços, enquanto a cidade volta a respirar. Dói exatamente o quanto valeu.');
    await say(null, S.distrito === 'MECANICOS' ? 'Anos depois, a Forja dos Mecânicos arma a cidade, e há quem tema os mecânicos mais do que temia a Chronos.' : 'Anos depois, o Hospital Alquímico cura a cidade, e os jardins de cristal em volta dele pedem cuidado para não virar veneno.');
    await say(null, 'Na Oficina, um relógio de bolso rachado marca as horas. Todas elas.');
    await info('FINAL B — A Chama da Finitude', endStats('A beleza do amor existe exatamente porque o tempo é finito.'));
  } else {
    S.final = 'ESTASE';
    await say(null, 'Kael gira a coroa até o fim. O Núcleo aceita. O segundo se fecha sobre Aethelgard como uma tampa de vidro.');
    await say(null, 'Ninguém mais morre. Ninguém mais termina uma frase. O Diretor sorri, imóvel, com uma lágrima parada no meio do rosto.');
    await say('Lyra', t === 2 ? 'Kael... eu pedi. Eu pedi a voc—' : t === 1 ? 'Eu tinha te pedido uma cois—' : 'Obrigada pela companhia, Sr. Ka—');
    await say(null, t === 0 ? 'Na Oficina, Lyra sorri com cortesia para o desconhecido que segura sua mão. Vai sorrir assim para sempre.' : 'Na Oficina, Lyra olha para você com a boca entreaberta numa palavra que nunca vai acabar. Você nunca vai saber se era o seu nome.');
    await say(null, 'Vocês estão juntos. A memória dela não cai mais um ponto sequer. Era isso que você queria. Não era?');
    await info('FINAL A — A Estase do Apego', endStats('A negação da morte destrói a própria humanidade.'));
  }
  G.scene = 'title'; G.S = null;
  run(titleFlow);
}
function endStats(line) {
  const S = G.S, min = Math.round(S.time / 3600);
  return [line, '', 'Memória de Lyra: ' + S.mem + '/100', 'Afinidade: ' + S.afin + '/100', 'Reversões do tempo: ' + S.reversoes,
    'Promessa quebrada: ' + S.violacoes + (S.violacoes === 1 ? ' vez' : ' vezes'), 'Distrito salvo: ' + (S.distrito === 'MECANICOS' ? 'Mecânicos' : 'Alquímicos'),
    'Batalhas: ' + S.battles + '   Nível: ' + S.lvl, 'Tempo explorando: ' + min + ' min', '',
    'Seu save continua no topo da Torre, antes da escolha. O outro final ainda está lá.', '', 'Obrigado por jogar.'];
}

// ---------- NPCs e interações ----------
async function lyraTalk() {
  const S = G.S, t = memTier();
  const ops = ['Conversar']; if (cnt('flor') > 0) ops.push('Entregar Flor de Latão'); ops.push('Sair');
  const c = await choose(ops, { title: 'Lyra' });
  if (ops[c] === 'Conversar') {
    const lines = [
      ['É uma peça bonita, Sr. Kael. O senhor deveria vendê-la para comprar peças de reposição.', 'O senhor mora aqui há muito tempo? É uma oficina aconchegante.', 'Desculpe, eu conheço o senhor de algum lugar?'],
      ['Uma aliança mecânica? Kael... de quem era este anel antes de a gente se mudar para cá?', 'Eu sei que gosto de você. Só não acho mais o começo da história.', 'Tinha uma música no nosso casamento. Tinha? Canta para mim.'],
      ['Lembro do dia em que você forjou nossas alianças com peças de relógio velho.', 'Quando isso acabar, quero ouvir chuva no telhado de zinco. Com você roncando do lado.', 'Você sempre aperta os olhos quando conserta algo pequeno. Eu me casei com esse aperto de olhos.']
    ][t];
    await say('Lyra', lines[(S.battles + S.ch) % 3]);
    if (!S.flags['talk' + S.ch]) { S.flags['talk' + S.ch] = 1; addAfin(3); await say(null, 'A fogueira de vocês dois. (Afinidade +3)'); }
  } else if (ops[c] === 'Entregar Flor de Latão') {
    take('flor'); addAfin(8);
    await say('Lyra', t === 0 ? 'Para mim? Que gentileza, Sr. Kael. Ninguém nunca... ou será que já?' : 'Você fez isso com as mãos sujas de graxa, não fez? Eu amo. (Afinidade +8)');
    if (S.afin >= 60 && !S.flags.comboMsg) { S.flags.comboMsg = 1; await say(null, 'Sintonia! Com Afinidade 60 ou mais, Kael ganha o comando Ação Combinada e as técnicas custam 30% menos MP.'); }
  }
}
async function beatrice() {
  const S = G.S, scarce = S.distrito === 'MECANICOS';
  const c = await choose(['Comprar remédios', 'Tratar feridas', 'Conversar', 'Sair'], { title: 'Irmã Beatrice' });
  if (c === 0) {
    if (scarce) await say('Irmã Beatrice', 'É o pouco que sobrou depois do ataque.');
    await shop('Hospital Alquímico', scarce ? [{ id: 'pocao', price: 38 }, { id: 'eter', price: 70 }] : [{ id: 'pocao', price: 20 }, { id: 'eter', price: 35 }, { id: 'pocaoM', price: 70 }, { id: 'elixir', price: 150 }]);
  } else if (c === 1) { fullHeal(); sfx(600, .3, 'sine', .06, 400); await say('Irmã Beatrice', 'Pronto. Quem ainda sente dor ainda está vivo. Lembrem disso.'); }
  else if (c === 2) await say('Irmã Beatrice', S.ch < 5 ? 'Meus pacientes estão parados no limiar. Não melhoram, não descansam. Eu rezo para o tempo voltar a correr, mesmo sabendo o que ele leva.' : 'Quando o tempo voltar, muitos deles vão partir no mesmo minuto. E eu vou estar de mão dada com cada um. É para isso que serve um hospital.');
}
async function balthazar() {
  const S = G.S;
  const c = await choose(['Forjar equipamento', 'Conversar', 'Sair'], { title: 'Mestre Balthazar' });
  if (c === 0) await forge();
  else if (c === 1) {
    if (S.flags.balt === 'livre') await say('Mestre Balthazar', 'Ele disse que me amava. Trinta segundos. Valeram mais que os meses em que eu o mantive parado. Para vocês, a forja tem desconto até o fim.');
    else { S.flags.baltTalk = 1; await say('Mestre Balthazar', 'Meu menino está no quarto, ali na porta ao lado. Travei o quarto dele com um artefato, um segundo antes do fim. Ele não sofre. Não acorda. Eu... não consigo entrar lá.'); }
  }
}
async function quartoFilho() {
  const S = G.S;
  if (S.flags.balt === 'livre') { await say(null, 'O quarto está vazio. A cama, feita. Na parede, um desenho de criança: um ferreiro enorme e um menino pequeno.'); return; }
  if (!S.flags.baltTalk) { await say(null, 'Um quarto fechado. Pela fresta, uma luz ciana que não pisca.'); return; }
  await say(null, 'Um menino deitado, a mão a meio caminho de um copo d\'água. Na cabeceira, um artefato temporal zumbe. Ele não sente dor. Também não sente mais nada.');
  const c = await choose(['Desativar o artefato', 'Deixar como está'], { title: 'O quarto parado' });
  if (c !== 0) { await say(null, 'Você fecha a porta devagar. O zumbido continua.'); return; }
  await say(null, 'O zumbido cessa. O menino pisca. Balthazar, na porta, não respira.');
  await say('Menino', 'Pai? Eu tive um sonho comprido. Eu te amo, tá? Não precisa ficar com essa cara.');
  await say(null, 'Trinta segundos. Depois, em paz, ele se vai.');
  await say('Mestre Balthazar', 'Obrigado. Eu estava guardando meu filho como quem guarda uma peça na prateleira. Você devolveu ele para ele mesmo.');
  await say('Lyra', '(Ela aperta o seu braço, e não diz nada. Não precisa.)');
  S.flags.balt = 'livre'; addAfin(5); save();
  await say(null, 'Afinidade +5. A forja de Balthazar passa a custar 30% menos.');
}
async function mercador() {
  const S = G.S;
  if (S.era === 'passado') {
    await say('Feirante', 'Feira do Solstício! Essência fresca, liga boa, e poção pela metade do que vão cobrar daqui a uns anos, pode apostar!');
    await shop('Feira do Passado', [{ id: 'pocao', price: 12 }, { id: 'essencia', price: 28 }, { id: 'liga', price: 24 }, { id: 'eter', price: 26 }, { id: 'anel_liga', price: 180 }, { id: 'colar_cristal', price: 150 }]);
    return;
  }
  const c = await choose(['Comprar', 'Vender materiais', 'Sair'], { title: 'Mercador' });
  if (c === 0) await shop('Mercado da Resistência', [{ id: 'oleo', price: 15 }, { id: 'pocao', price: 24 }, { id: 'sucata', price: 12 }, { id: 'capacete_latao', price: 90 }, { id: 'botas_molas', price: 120 }]);
  else if (c === 1) await sellMats();
}
async function rest() {
  const c = await choose(['Descansar', 'Agora não'], { title: 'A cama' });
  if (c !== 0) return;
  await fadeTo(1); fullHeal(); save(); sfx(400, .5, 'sine', .05, 300); await fadeTo(0);
  await say(null, G.S.ch >= 1 ? 'Vocês descansam. HP e MP restaurados. Jogo salvo.' : 'Você descansa. HP e MP restaurados. Jogo salvo.');
}
async function pastChest() {
  const S = G.S, v = S.flags.pastChestAt;
  if (v != null && S.battles - v < 5) { await say('Lyra (do Passado)', 'Já pegou tudo, seu guloso! Amanhã eu deixo mais.'); return; }
  S.flags.pastChestAt = S.battles; grant({ essencia: 2, pocao: 1 }); sfx(500, .12, 'triangle', .06, 400);
  await say(null, 'No baú: 2× Essência Alquímica Pura e 1× Poção, com um bilhete: "para o Kael de amanhã".');
  await say(null, 'Você tira do dia mais feliz dela o que precisa para manter de pé a mulher que está se esquecendo de você.');
}

function setupStory() {
  // ----- Oficina -----
  obj('oficina', 4, 2, 'bench', async () => { if (G.S.ch === 0) await intro(); else await say(null, 'Sua bancada. O Relógio de Bolso agora vive no bolso do colete, morno.'); });
  obj('oficina', 14, 2, 'alch', async () => { if (G.S.ch < 1) await say(null, 'A bancada de alquimia de Lyra. Frascos vazios desde a explosão.'); else if (!now(G.S)) await say(null, 'Não é a sua bancada. Não neste tempo.'); else await alchemy(); });
  obj('oficina', 16, 11, 'bed', rest, now);
  obj('oficina', 3, 10, 'trap', async () => { if (G.S.ch < 1) await say(null, 'Um alçapão para os Aquedutos. Ainda não há motivo para descer.'); else await goto('aquedutos', 4, 4); });
  npc('oficina', 10, 5, 'lyra', lyraTalk, S => now(S) && S.ch >= 1);
  npc('oficina', 10, 5, 'lyra', async () => { await say('Lyra (do Passado)', 'Você de novo! (Ela te abraça como se fosse a primeira vez. Para ela, é.) Fica para o bolo?'); }, S => past(S) && S.verdade);
  E('oficina', { id: 'past', x: 6, y: 11, kind: 'chest', when: S => past(S) && S.verdade, act: pastChest });
  npc('oficina', 9, 5, 'kael', async () => { await say('Kael (do Futuro)', 'Shhh. Ela está descansando. Hoje ela quase lembrou meu nome. Quase. Amanhã eu volto o relógio só mais uma vez.'); }, S => fut(S) && S.mem < 30, 'ghost');
  npc('oficina', 10, 5, 'manequim', async () => { await say(null, 'Um manequim de madeira, vestido com as roupas de Lyra. Alguém penteou o cabelo dele hoje.'); }, S => fut(S) && S.mem < 30);
  obj('oficina', 10, 5, 'sign', async () => { await say(null, 'Um bilhete na bancada: "Fui eu que escolhi. Não se culpe por cumprir." Duas canecas. Só uma tem poeira.'); }, S => fut(S) && S.mem >= 30);
  E('oficina', { x: 17, y: 6, kind: 'fissure', when: S => S.eras.passado, act: fissure });
  MAPS.oficina.exits.push({ x: 10, y: 13, to: 'cidade', tx: 6, ty: 7, block: S => S.ch < 2 ? 'Patrulhas da Chronos tomaram a rua. Por aqui, não.' : null });

  // ----- Cidade Baixa -----
  obj('cidade', 20, 1, 'gate', async () => { await say(null, 'O portão da Torre Chronos, selado em estase. Falta a chave.'); }, S => S.ch < 5);
  const cid = MAPS.cidade;
  cid.exits.push({ x: 0, y: 14, to: 'aquedutos', tx: 38, ty: 21 }, { x: 39, y: 14, to: 'mina', tx: 1, ty: 14 }, { x: 20, y: 0, to: 'torre', tx: 10, ty: 38 });
  E('cidade', { x: 6, y: 6, kind: 'door', act: () => goto('oficina', 10, 12) });
  E('cidade', { x: 13, y: 6, kind: 'door', act: quartoFilho, when: now });
  E('cidade', { x: 30, y: 6, kind: 'door', act: async () => { await say(null, 'A enfermaria. Leitos em fila, e em cada um alguém parado no meio de um suspiro.'); } });
  npc('cidade', 16, 7, 'balthazar', balthazar, now);
  npc('cidade', 16, 7, 'balthazar', async () => { await say('Balthazar (mais jovem)', 'Meu menino faz seis anos amanhã! Vou forjar um cavalinho de latão para ele. Vai durar para sempre.'); }, past);
  npc('cidade', 28, 7, 'beatrice', beatrice, now);
  npc('cidade', 28, 7, 'beatrice', async () => { await say('Noviça Beatrice', 'Dizem que há uma praga subindo o rio. Mas hoje é dia de festa. Amanhã a gente se preocupa.'); }, past);
  npc('cidade', 14, 19, 'mercador', mercador, S => !fut(S));
  obj('cidade', 22, 12, 'board', questBoard, now);
  E('cidade', { x: 22, y: 17, kind: 'fissure', when: S => S.eras.passado, act: fissure });
  const frozen = [
    [9, 12, 'cid1', 'Um homem travado no ar, no meio de um salto sobre uma poça. A água espirrada nunca caiu.', 'Sai da frente, relojoeiro! Tô atrasado pro casamento de alguém, e nem sei de quem é!'],
    [25, 11, 'cid2', 'Uma mulher com a boca aberta num grito. Ela olha para o Relógio Central.', 'Você viu a Lyra? A noiva sumiu, foi lá para a torre! Coisa de alquimista.'],
    [31, 16, 'cid3', 'Um velho estendendo a mão para uma xícara que cai há dias.', 'Chá? No meu tempo o relógio da torre atrasava. Hoje em dia é pontual demais, não confio.'],
    [15, 23, 'cid2', 'Uma criança correndo. Um pé no chão, o outro para sempre no ar.', 'Moço, moço! Dizem que hoje à noite vai ter luz verde no céu!'],
    [8, 16, 'cid1', 'Um vendedor com uma maçã a meio caminho da balança.', 'Maçã dourada do Solstício! Leva duas, noivo!']
  ];
  for (const [x, y, s, a, b] of frozen) {
    npc('cidade', x, y, s, async () => { await say(null, a); }, now, 'frozen');
    npc('cidade', x, y, s, async () => { await say('Morador', b); }, past);
    npc('cidade', x, y, s, async () => { await say(null, 'Uma estátua de cristal violeta. O rosto ainda é reconhecível.'); }, fut, 'vcrystal');
  }
  obj('cidade', 20, 10, 'sign', async () => {
    const S = G.S;
    if (!S.distrito) await say(null, 'Uma placa sem letras. Este Futuro ainda não se decidiu.');
    else if (S.distrito === 'MECANICOS') await say(null, 'PLACA: "Fortaleza dos Mecânicos. Toque de recolher ao 18º badalo. Desobediência é sucata." Canhões de latão vigiam a praça.');
    else await say(null, 'PLACA, quase coberta de cristal: "Jardim Alquímico. Não respire fundo." A vegetação de cristal tóxico tomou o distrito.');
    if (S.mem < 30) await say(null, 'Rabiscado embaixo, numa letra que é a sua: "ela está só descansando".');
  }, fut);

  // ----- Aquedutos -----
  const aq = MAPS.aquedutos;
  aq.exits.push({ x: 39, y: 21, to: 'cidade', tx: 1, ty: 14 });
  obj('aquedutos', 3, 3, 'ladder', () => goto('oficina', 4, 10));
  obj('aquedutos', 34, 2, 'seal', async () => {
    const S = G.S;
    if (S.flags.isolde) { await say(null, 'O Arquivo dos Segundos. As gavetas estão abertas e vazias.'); return; }
    if (!past(S)) { await say(null, 'Uma porta lacrada sob camadas de cristal. O que há atrás dela não existe neste tempo.'); return; }
    if (S.ch < 4 || !S.distrito) { await say(null, 'ARQUIVO DOS SEGUNDOS. A porta não cede. Ainda não é hora.'); return; }
    await isoldeFight();
  });
  E('aquedutos', { x: 7, y: 7, kind: 'fissure', when: S => S.eras.passado, act: fissure });
  addChest('aquedutos', 36, 4, 'presente', 'aq1', { pocao: 2, g: 30 });
  addChest('aquedutos', 3, 24, 'presente', 'aq2', { eter: 1, g: 40 });
  addChest('aquedutos', 12, 23, 'passado', 'aq3', { liga: 3, essencia: 2 });
  addChest('aquedutos', 36, 24, 'futuro', 'aq4', { supra: 2, elixir: 1 });
  [[11, 19], [22, 3], [31, 18], [5, 4]].forEach(p => addNode('aquedutos', p[0], p[1], 'presente', 'sucata'));
  [[4, 18], [13, 24], [36, 9]].forEach(p => addNode('aquedutos', p[0], p[1], 'passado', 'liga'));
  [[23, 9], [32, 24]].forEach(p => addNode('aquedutos', p[0], p[1], 'passado', 'essencia'));
  [[5, 25], [21, 19]].forEach(p => addNode('aquedutos', p[0], p[1], 'futuro', 'supra'));

  // ----- Mina -----
  MAPS.mina.exits.push({ x: 0, y: 14, to: 'cidade', tx: 38, ty: 14 });
  npc('mina', 35, 18, 'vane', vaneFight, S => !S.flags.vane);
  E('mina', { x: 36, y: 23, kind: 'fissure', when: S => S.eras.passado, act: fissure });
  addChest('mina', 36, 4, 'presente', 'mi1', { elixir: 1, cristal: 2 });
  addChest('mina', 6, 18, 'presente', 'mi2', { pocao: 2, g: 50 });
  addChest('mina', 27, 5, 'passado', 'mi3', { liga: 4, g: 120 });
  addChest('mina', 20, 22, 'futuro', 'mi4', { supra: 3, poeira: 2 });
  [[13, 10], [20, 6], [27, 21], [34, 10], [21, 13]].forEach(p => addNode('mina', p[0], p[1], 'presente', 'cristal'));
  [[6, 10], [24, 21], [36, 8]].forEach(p => addNode('mina', p[0], p[1], 'passado', 'essencia'));
  [[20, 20], [34, 4]].forEach(p => addNode('mina', p[0], p[1], 'passado', 'liga'));
  [[12, 18], [27, 10], [35, 10], [33, 23]].forEach(p => addNode('mina', p[0], p[1], 'futuro', 'supra'));

  // ----- Torre -----
  MAPS.torre.exits.push({ x: 10, y: 39, to: 'cidade', tx: 20, ty: 2 });
  npc('torre', 10, 15, 'corvus', corvusFight, S => !S.flags.corvus);
  npc('torre', 10, 4, 'diretor', diretorFight, S => now(S) && S.ch >= 6);
  E('torre', { x: 15, y: 30, kind: 'fissure', when: S => S.eras.passado, act: fissure });
  addChest('torre', 4, 38, 'presente', 'to1', { elixir: 1, pocaoM: 2 });
  addChest('torre', 16, 17, 'presente', 'to2', { eter: 3 });
  addChest('torre', 4, 12, 'presente', 'to3', { elixir: 2 });
  [[3, 24], [16, 24]].forEach(p => addNode('torre', p[0], p[1], 'presente', 'cristal'));
  [[4, 17], [16, 20]].forEach(p => addNode('torre', p[0], p[1], 'passado', 'liga'));
  [[4, 30], [15, 38], [3, 20]].forEach(p => addNode('torre', p[0], p[1], 'futuro', 'supra'));
}

// verificação de alcance (depuração): lista entidades e saídas inacessíveis
G.reach = (id, sx, sy) => {
  const m = MAPS[id], seen = new Set([sx + ',' + sy]), q = [[sx, sy]], bad = [];
  const ok = (x, y) => { const t = m.g[y] && m.g[y][x]; return t != null && (!SOLID[t] || t === 9); };
  while (q.length) { const [x, y] = q.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (x + dx) + ',' + (y + dy); if (!seen.has(k) && ok(x + dx, y + dy)) { seen.add(k); q.push([x + dx, y + dy]); } } }
  const near = (x, y) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => seen.has((x + dx) + ',' + (y + dy)));
  for (const e of m.ents) if (!near(e.x, e.y)) bad.push((e.kind || '') + '@' + e.x + ',' + e.y);
  for (const e of m.exits) if (!seen.has(e.x + ',' + e.y)) bad.push('exit@' + e.x + ',' + e.y);
  return bad;
};
