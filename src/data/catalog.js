// Catálogo completo da Forja do Lutador.
// Cada item tem: id, nome, ícone, cor e modificadores de atributos.
// O modificador "visual" é usado pelo compositor modular de personagens.

export const RACAS = [
  { id: 'humano', nome: 'Humano', icone: '🧑', cor: '#d9a066', icone2: '🧑', mods: { hp: 1.0, atk: 1.0, def: 1.0, vel: 1.0 }, visual: { pele: '#f0c39a', cabelo: '#6b4226', olhos: '#3b6ea5', orelhas: 'redondas' }, frase: 'Humano: o clássico que nunca sai de moda. Nem de casa.' },
  { id: 'elfo', nome: 'Elfo', icone: '🧝', cor: '#8ee6a5', mods: { hp: 0.95, atk: 1.05, def: 0.95, vel: 1.12 }, visual: { pele: '#f3d8b8', cabelo: '#e8d27a', olhos: '#4fd18b', orelhas: 'pontudas', cabeloLongo: true, corpo: 'esguio' }, frase: 'Elfo: orelhas pontudas e mira milimétrica. Boa sorte, alvo.' },
  { id: 'elfoNegro', nome: 'Elfo Negro', icone: '🌑', cor: '#9b82ff', mods: { hp: 0.95, atk: 1.12, def: 0.92, vel: 1.12 }, visual: { pele: '#4a3b5c', cabelo: '#f1f1f7', olhos: '#ff5d73', orelhas: 'pontudas', cabeloLongo: true, aura: '#8b5cf6' }, frase: 'Elfo Negro: veio da escuridão só para estragar seu dia.' },
  { id: 'anao', nome: 'Anão', icone: '🧔', cor: '#d98f4a', mods: { hp: 1.18, atk: 1.08, def: 1.16, vel: 0.82 }, visual: { pele: '#e0a878', cabelo: '#b5542a', olhos: '#3b2a1a', orelhas: 'redondas', barba: true, corpo: 'parrudo' }, frase: 'Anão: baixinho, teimoso e com mais massa que bigorna.' },
  { id: 'orc', nome: 'Orc', icone: '👹', cor: '#7fbf52', mods: { hp: 1.12, atk: 1.16, def: 1.05, vel: 0.94 }, visual: { pele: '#6fa84a', cabelo: '#2b2b1f', olhos: '#ffcc33', orelhas: 'pontudas', chifres: 'pequenos', presas: true, corpo: 'parrudo' }, frase: 'Orc: resolve tudo no grito. E no machado.' },
  { id: 'ogro', nome: 'Ogro', icone: '🧌', cor: '#a3ad5f', mods: { hp: 1.3, atk: 1.2, def: 1.1, vel: 0.76 }, visual: { pele: '#9aa35a', cabelo: '#403a25', olhos: '#ffe066', orelhas: 'redondas', presas: true, corpo: 'bruto' }, frase: 'Ogro: dois neurônios, um coração gigante, zero paciência.' },
  { id: 'goblin', nome: 'Goblin', icone: '👺', cor: '#a5e052', mods: { hp: 0.8, atk: 1.02, def: 0.8, vel: 1.28 }, visual: { pele: '#8fc24f', cabelo: '#4a5a1f', olhos: '#ffe14d', orelhas: 'compridas', corpo: 'esguio' }, frase: 'Goblin: pequeno no tamanho, gigante na malandragem.' },
  { id: 'demonio', nome: 'Demônio', icone: '😈', cor: '#ff4d3a', mods: { hp: 1.0, atk: 1.22, def: 0.96, vel: 1.06 }, visual: { pele: '#b8323a', cabelo: '#2a1014', olhos: '#ffd23f', orelhas: 'pontudas', chifres: 'curvos', asas: 'morcego', cauda: true, aura: '#ff4d3a' }, frase: 'Demônio: contrato assinado, paciência zero. Vem com chifres de brinde.' },
  { id: 'anjo', nome: 'Anjo', icone: '😇', cor: '#ffe9a8', mods: { hp: 1.1, atk: 1.08, def: 1.08, vel: 1.02 }, visual: { pele: '#ffe6cf', cabelo: '#fff3b0', olhos: '#7dd3fc', orelhas: 'redondas', halo: true, asas: 'penas', aura: '#ffe9a8' }, frase: 'Anjo: veio trazer paz. Mas trouxe o escudo também.' },
  { id: 'vampiro', nome: 'Vampiro', icone: '🧛', cor: '#e23b5a', mods: { hp: 1.0, atk: 1.14, def: 0.98, vel: 1.12 }, visual: { pele: '#d8d4e6', cabelo: '#1e1b2e', olhos: '#ff3355', orelhas: 'pontudas', presas: true, capa: true, aura: '#ff3355' }, frase: 'Vampiro: não aparece em espelho, mas aparece no ranking.' },
  { id: 'lobisomem', nome: 'Lobisomem', icone: '🐺', cor: '#c79a5b', mods: { hp: 1.14, atk: 1.18, def: 1.0, vel: 1.1 }, visual: { pele: '#7a5c3e', cabelo: '#4a3423', olhos: '#ffcc33', orelhas: 'lobo', cauda: true, pelo: true }, frase: 'Lobisomem: late, morde e ainda cobra a ração.' },
  { id: 'draconiano', nome: 'Draconiano', icone: '🐉', cor: '#ff8a3a', mods: { hp: 1.15, atk: 1.2, def: 1.1, vel: 0.98 }, visual: { pele: '#d9523e', cabelo: '#5a1f14', olhos: '#ffd23f', chifres: 'grandes', asas: 'dragao', cauda: true, escamas: true, aura: '#ff8a3a' }, frase: 'Draconiano: híbrido de dragão com problema sério de temperamento.' },
  { id: 'fada', nome: 'Fada', icone: '🧚', cor: '#ff9ecb', mods: { hp: 0.82, atk: 1.0, def: 0.85, vel: 1.3 }, visual: { pele: '#ffd9e8', cabelo: '#ff9ecb', olhos: '#c084fc', orelhas: 'pontudas', asas: 'fada', aura: '#ff9ecb', corpo: 'esguio' }, frase: 'Fada: parece fofinha, mas o pó de fada dela arde.' },
  { id: 'tritao', nome: 'Tritão', icone: '🧜', cor: '#4fd3e8', mods: { hp: 1.05, atk: 1.06, def: 1.05, vel: 1.1 }, visual: { pele: '#4fb3c9', cabelo: '#1e6f8a', olhos: '#a5f3fc', orelhas: 'barbatanas', escamas: true, aura: '#4fd3e8' }, frase: 'Tritão: trouxe o tridente e a maré de azar.' },
  { id: 'kitsune', nome: 'Kitsune', icone: '🦊', cor: '#ffb26b', mods: { hp: 0.95, atk: 1.12, def: 0.95, vel: 1.16 }, visual: { pele: '#ffe0c2', cabelo: '#f5f0e6', olhos: '#ff5d73', orelhas: 'raposa', cauda: 'multi', aura: '#ffb26b' }, frase: 'Kitsune: nove caudas, mil truques, zero vergonha.' },
  { id: 'gigante', nome: 'Gigante', icone: '🪨', cor: '#c9a37a', mods: { hp: 1.35, atk: 1.24, def: 1.2, vel: 0.72 }, visual: { pele: '#d9a878', cabelo: '#5c3b22', olhos: '#ffe066', orelhas: 'redondas', corpo: 'bruto' }, frase: 'Gigante: onde passa, o chão pede desculpas.' },
  { id: 'zumbi', nome: 'Zumbi', icone: '🧟', cor: '#8fbf6a', mods: { hp: 1.2, atk: 1.0, def: 0.98, vel: 0.78 }, visual: { pele: '#7fae6a', cabelo: '#3b3b2b', olhos: '#d9f99d', orelhas: 'redondas', corpo: 'esfarrapado' }, frase: 'Zumbi: já morreu uma vez, então não tem medo de nada.' },
  { id: 'esqueleto', nome: 'Esqueleto', icone: '💀', cor: '#e8e4d8', mods: { hp: 0.85, atk: 1.1, def: 0.9, vel: 1.12 }, visual: { pele: '#e8e4d8', cabelo: '#000000', olhos: '#a5f3fc', orelhas: 'nenhuma', corpo: 'osso' }, frase: 'Esqueleto: pouca carne, mas muita atitude.' },
  { id: 'golem', nome: 'Golem', icone: '🗿', cor: '#9aa0ad', mods: { hp: 1.35, atk: 1.08, def: 1.4, vel: 0.66 }, visual: { pele: '#7d7f88', cabelo: '#4a4c55', olhos: '#60a5fa', orelhas: 'nenhuma', corpo: 'pedra', aura: '#60a5fa' }, frase: 'Golem: feito de pedra, com coração de pedra também.' },
  { id: 'slime', nome: 'Slime', icone: '💧', cor: '#6ee7b7', mods: { hp: 1.28, atk: 0.86, def: 0.85, vel: 0.9 }, visual: { pele: '#6ee7b7', cabelo: '#34d399', olhos: '#0f172a', orelhas: 'nenhuma', corpo: 'slime' }, frase: 'Slime: 90 por cento de gelatina, 100 por cento de coragem.' },
  { id: 'serDasSombras', nome: 'Ser das Sombras', icone: '🌫️', cor: '#8b5cf6', mods: { hp: 0.95, atk: 1.2, def: 0.92, vel: 1.14 }, visual: { pele: '#1f1b2e', cabelo: '#0d0a16', olhos: '#c084fc', orelhas: 'pontudas', corpo: 'sombra', aura: '#7c3aed' }, frase: 'Ser das Sombras: você não vê. Só sente o frio na nuca.' },
  { id: 'ciclope', nome: 'Ciclope', icone: '👁️', cor: '#c79a6b', mods: { hp: 1.22, atk: 1.16, def: 1.08, vel: 0.86 }, visual: { pele: '#b98a64', cabelo: '#3b2a1a', olhos: '#ffd23f', orelhas: 'redondas', corpo: 'bruto', ciclope: true }, frase: 'Ciclope: um olho só, mas enxerga o seu ponto fraco.' },
  { id: 'bruxa', nome: 'Bruxa', icone: '🧙‍♀️', cor: '#b785ff', mods: { hp: 0.92, atk: 1.16, def: 0.9, vel: 1.04 }, visual: { pele: '#d7c4b0', cabelo: '#2c1a3a', olhos: '#a3e635', orelhas: 'redondas', chapeu: true, aura: '#a855f7' }, frase: 'Bruxa: a receita leva caldo de sapo e um pouco de ressentimento.' },
  { id: 'ninja', nome: 'Ninja', icone: '🥷', cor: '#64748b', mods: { hp: 0.92, atk: 1.12, def: 0.92, vel: 1.3 }, visual: { pele: '#d9a878', cabelo: '#1e293b', olhos: '#e2e8f0', orelhas: 'redondas', mascara: true }, frase: 'Ninja: você só percebe que ele estava aqui depois do golpe.' }
];

// Raça exclusiva da campeã padrão (não entra no sorteio).
export const RACA_VALQUIRIA = {
  id: 'valquiria', nome: 'Valquíria do Crepúsculo', icone: '⚔️', cor: '#b45cff',
  mods: { hp: 1.2, atk: 1.25, def: 1.15, vel: 1.2 },
  visual: {
    pele: '#f0d6cf', cabelo: '#e6e9f5', olhos: '#b45cff', orelhas: 'redondas',
    cabeloLongo: true, elmoAsas: true, corpo: 'atletico', aura: '#b45cff', valquiria: true
  },
  frase: 'A Valquíria do Crepúsculo não defende o trono. Ela é o trono.'
};

export const TAMANHOS = [
  { id: 'minusculo', nome: 'Minúsculo', icone: '🐜', cor: '#cbd5e1', px: 90, mods: { hp: 0.72, atk: 0.85, def: 0.8, vel: 1.3 }, frase: 'Minúsculo: do tamanho de um susto, e igualmente perigoso.' },
  { id: 'pequeno', nome: 'Pequeno', icone: '🐭', cor: '#cbd5e1', px: 114, mods: { hp: 0.82, atk: 0.9, def: 0.86, vel: 1.2 }, frase: 'Pequeno: cabe no bolso e ainda dá trabalho.' },
  { id: 'baixo', nome: 'Baixo', icone: '🐰', cor: '#cbd5e1', px: 138, mods: { hp: 0.92, atk: 0.96, def: 0.95, vel: 1.1 }, frase: 'Baixo: a vista é curta, mas o golpe é alto.' },
  { id: 'medio', nome: 'Médio', icone: '🧍', cor: '#cbd5e1', px: 160, mods: { hp: 1.0, atk: 1.0, def: 1.0, vel: 1.0 }, frase: 'Médio: tamanho padrão de fábrica. Nunca decepciona.' },
  { id: 'alto', nome: 'Alto', icone: '🧍‍♂️', cor: '#cbd5e1', px: 186, mods: { hp: 1.1, atk: 1.08, def: 1.05, vel: 0.95 }, frase: 'Alto: dá para ver a arena inteira. E o medo no olhar do rival.' },
  { id: 'gigante', nome: 'Gigante', icone: '🗿', cor: '#cbd5e1', px: 228, mods: { hp: 1.3, atk: 1.2, def: 1.15, vel: 0.82 }, frase: 'Gigante: cuidado com o teto. E com as canelas.' },
  { id: 'colossal', nome: 'Colossal', icone: '🌋', cor: '#cbd5e1', px: 266, mods: { hp: 1.55, atk: 1.35, def: 1.3, vel: 0.68 }, frase: 'Colossal: a plateia tá em cima da arquibancada por um motivo.' }
];

export const ESTILOS = [
  { id: 'guerreiro', nome: 'Guerreiro', icone: '⚔️', cor: '#e8b25c', mods: { hp: 1.04, atk: 1.08, def: 1.05, vel: 1.0 }, frase: 'Guerreiro: resolve tudo no aço e no bom e velho grito de guerra.' },
  { id: 'mago', nome: 'Mago de batalha', icone: '🔮', cor: '#9b82ff', mods: { hp: 0.92, atk: 1.18, def: 0.9, vel: 1.0 }, frase: 'Mago de batalha: lê o grimório e depois lê o adversário no chão.' },
  { id: 'arqueiro', nome: 'Arqueiro', icone: '🏹', cor: '#8ee6a5', mods: { hp: 0.96, atk: 1.02, def: 0.92, vel: 1.15 }, frase: 'Arqueiro: mira no olho, atira no joelho.' },
  { id: 'assassino', nome: 'Assassino', icone: '🗡️', cor: '#c084fc', mods: { hp: 0.88, atk: 1.15, def: 0.85, vel: 1.18 }, frase: 'Assassino: você ouve o passo, mas já é tarde.' },
  { id: 'tanque', nome: 'Tanque', icone: '🛡️', cor: '#9aa3ad', mods: { hp: 1.2, atk: 0.92, def: 1.3, vel: 0.85 }, frase: 'Tanque: pode bater. Ele aguenta e ainda pergunta se você cansou.' },
  { id: 'berserker', nome: 'Berserker', icone: '🪓', cor: '#ff5d3a', mods: { hp: 1.08, atk: 1.25, def: 0.8, vel: 1.05 }, frase: 'Berserker: defesa é um conceito que ele nunca estudou.' },
  { id: 'guardiao', nome: 'Guardião', icone: '🏰', cor: '#60a5fa', mods: { hp: 1.12, atk: 0.95, def: 1.22, vel: 0.95 }, frase: 'Guardião: ninguém passa. Literalmente ninguém.' },
  { id: 'paladino', nome: 'Paladino', icone: '✨', cor: '#ffe08a', mods: { hp: 1.08, atk: 1.05, def: 1.12, vel: 0.92 }, frase: 'Paladino: luz, justiça e uma marretada bem dada.' },
  { id: 'necromante', nome: 'Necromante', icone: '☠️', cor: '#7dd3a8', mods: { hp: 1.05, atk: 1.12, def: 0.92, vel: 0.95 }, frase: 'Necromante: faz amizade fácil. Os amigos nunca reclamam.' },
  { id: 'duelista', nome: 'Duelista', icone: '🤺', cor: '#f0abfc', mods: { hp: 0.98, atk: 1.1, def: 0.95, vel: 1.14 }, frase: 'Duelista: elegância, esgrima e uma leve maldade.' },
  { id: 'cacador', nome: 'Caçador', icone: '🎯', cor: '#fbbf24', mods: { hp: 1.0, atk: 1.1, def: 0.95, vel: 1.1 }, frase: 'Caçador: rastreia o alvo, monta a armadilha e espera.' },
  { id: 'trapaceiro', nome: 'Trapaceiro', icone: '🃏', cor: '#f472b6', mods: { hp: 0.95, atk: 1.0, def: 0.88, vel: 1.2 }, frase: 'Trapaceiro: as regras são mais como sugestões.' },
  { id: 'marcial', nome: 'Lutador marcial', icone: '🥋', cor: '#fb923c', mods: { hp: 1.0, atk: 1.12, def: 1.05, vel: 1.08 }, frase: 'Lutador marcial: sem arma, sem desculpa. Só o punho e o treino.' }
];

export const PODERES = [
  { id: 'sem', nome: 'Sem poder, mas habilidoso', icone: '💪', cor: '#cbd5e1', mods: { hp: 1.05, atk: 1.04 }, frase: 'Sem poder mágico. Só habilidade bruta e teimosia.' },
  { id: 'fogo', nome: 'Fogo', icone: '🔥', cor: '#ff7a2e', mods: { hp: 1.0, atk: 1.1 }, frase: 'Poder de Fogo: tudo que toca vira churrasco.' },
  { id: 'raio', nome: 'Raio', icone: '⚡', cor: '#fde047', mods: { hp: 1.0, atk: 1.08, vel: 1.05 }, frase: 'Poder de Raio: rápido como um piscar de olhos e duas vezes mais barulhento.' },
  { id: 'gelo', nome: 'Gelo', icone: '❄️', cor: '#7dd3fc', mods: { hp: 1.02, atk: 1.02, def: 1.08 }, frase: 'Poder de Gelo: frio no coração e no aperto de mão.' },
  { id: 'sombras', nome: 'Sombras', icone: '🌑', cor: '#8b5cf6', mods: { hp: 0.95, atk: 1.12, vel: 1.04 }, frase: 'Poder de Sombras: onde tem sombra, tem problema.' },
  { id: 'luz', nome: 'Luz', icone: '🌟', cor: '#ffe9a8', mods: { hp: 1.06, atk: 1.03, def: 1.05 }, frase: 'Poder de Luz: brilha tanto que o adversário pede óculos.' },
  { id: 'gravidade', nome: 'Gravidade', icone: '🌀', cor: '#a78bfa', mods: { hp: 1.05, atk: 1.04, def: 1.1 }, frase: 'Poder de Gravidade: o chão puxa, e o seu orgulho também.' },
  { id: 'vento', nome: 'Vento', icone: '🌪️', cor: '#99f6e4', mods: { hp: 1.0, atk: 1.02, vel: 1.12 }, frase: 'Poder de Vento: passa voando e leva a sua pose junto.' },
  { id: 'cristal', nome: 'Cristal', icone: '💎', cor: '#67e8f9', mods: { hp: 1.05, atk: 1.04, def: 1.15 }, frase: 'Poder de Cristal: duro na queda e brilha na vitória.' },
  { id: 'crepusculo', nome: 'Crepúsculo', icone: '🌘', cor: '#b45cff', mods: { hp: 1.03, atk: 1.12, def: 1.05, vel: 1.04 }, frase: 'Poder do Crepúsculo: nem dia, nem noite. Só o seu fim.' }
];

export const ARMAS = [
  { id: 'espadaLonga', nome: 'Espada longa', icone: '🗡️', cor: '#d7dee8', tipo: 'espada', mods: { atk: 1.1 }, frase: 'Espada longa: o clássico que nunca falha.' },
  { id: 'espadaDupla', nome: 'Espada dupla', icone: '⚔️', cor: '#f0c27a', tipo: 'espadaDupla', mods: { atk: 1.12, vel: 1.05 }, frase: 'Espada dupla: dois gumes, zero dúvidas.' },
  { id: 'katana', nome: 'Katana', icone: '🗡️', cor: '#e5e7eb', tipo: 'katana', mods: { atk: 1.1, vel: 1.08 }, frase: 'Katana: um corte seco e um silêncio respeitoso.' },
  { id: 'machado', nome: 'Machado', icone: '🪓', cor: '#cbd5e1', tipo: 'machado', mods: { atk: 1.16, vel: 0.95 }, frase: 'Machado: lenha, porta e adversário. Tudo no mesmo corte.' },
  { id: 'machadoDuplo', nome: 'Machado duplo', icone: '🪓', cor: '#ff5d3a', tipo: 'machadoDuplo', mods: { atk: 1.22, vel: 0.9 }, frase: 'Machado duplo: agora com o dobro de reclamações.' },
  { id: 'adagas', nome: 'Adagas', icone: '🔪', cor: '#a5f3fc', tipo: 'adagas', mods: { atk: 1.05, vel: 1.18 }, frase: 'Adagas: pequenas, rápidas e extremamente mal-educadas.' },
  { id: 'foice', nome: 'Foice', icone: '⚰️', cor: '#c084fc', tipo: 'foice', mods: { atk: 1.15, vel: 0.97 }, frase: 'Foice: colhe alma como quem colhe trigo.' },
  { id: 'arco', nome: 'Arco', icone: '🏹', cor: '#d9a066', tipo: 'arco', mods: { atk: 1.06, vel: 1.1 }, frase: 'Arco: fala baixo, mas acerta de longe.' },
  { id: 'besta', nome: 'Besta', icone: '🎯', cor: '#cbd5e1', tipo: 'besta', mods: { atk: 1.12, vel: 0.92 }, frase: 'Besta: mira devagar, acerta na hora certa.' },
  { id: 'lanca', nome: 'Lança', icone: '🔱', cor: '#e2e8f0', tipo: 'lanca', mods: { atk: 1.1, def: 1.06 }, frase: 'Lança: mantém o problema a uma distância segura.' },
  { id: 'tridente', nome: 'Tridente', icone: '🔱', cor: '#67e8f9', tipo: 'tridente', mods: { atk: 1.12, def: 1.04 }, frase: 'Tridente: três pontas, três motivos para correr.' },
  { id: 'martelo', nome: 'Martelo de guerra', icone: '🔨', cor: '#cbd5e1', tipo: 'martelo', mods: { atk: 1.2, def: 1.05, vel: 0.88 }, frase: 'Martelo de guerra: o argumento mais convincente do catálogo.' },
  { id: 'chicote', nome: 'Chicote', icone: '🪢', cor: '#d9a066', tipo: 'chicote', mods: { atk: 1.04, vel: 1.12 }, frase: 'Chicote: estala longe e dói perto.' },
  { id: 'cajado', nome: 'Cajado mágico', icone: '🪄', cor: '#c084fc', tipo: 'cajado', mods: { atk: 1.14, def: 1.05 }, frase: 'Cajado mágico: aponta, brilha, acerta.' },
  { id: 'grimorio', nome: 'Grimório', icone: '📖', cor: '#f0abfc', tipo: 'grimorio', mods: { atk: 1.16, hp: 0.95 }, frase: 'Grimório: páginas antigas, feitiços novos em folha.' },
  { id: 'correntes', nome: 'Correntes', icone: '⛓️', cor: '#9aa3ad', tipo: 'correntes', mods: { atk: 1.08, def: 1.08 }, frase: 'Correntes: prendem o inimigo e a conversa.' },
  { id: 'garras', nome: 'Garras', icone: '🐾', cor: '#e2e8f0', tipo: 'garras', mods: { atk: 1.12, vel: 1.1 }, frase: 'Garras: afeto nenhum, arranhão garantido.' },
  { id: 'escudo', nome: 'Escudo', icone: '🛡️', cor: '#d9a066', tipo: 'escudo', mods: { hp: 1.05, atk: 0.95, def: 1.22 }, frase: 'Escudo: bate primeiro, pergunta depois.' },
  { id: 'amaldicoada', nome: 'Arma amaldiçoada', icone: '🗡️', cor: '#ff3355', tipo: 'amaldicoada', mods: { atk: 1.24, hp: 0.92 }, frase: 'Arma amaldiçoada: ela sussurra pra atacar. Você obedece.' },
  { id: 'leques', nome: 'Leques de guerra', icone: '🪭', cor: '#f9a8d4', tipo: 'leques', mods: { atk: 1.06, vel: 1.12 }, frase: 'Leques de guerra: elegância letal, com um leve sopro de drama.' },
  { id: 'sinos', nome: 'Sinos de bronze', icone: '🔔', cor: '#fbbf24', tipo: 'sinos', mods: { atk: 1.1, def: 1.06 }, frase: 'Sinos de bronze: dlim dlim, e o adversário vai dormir.' },
  { id: 'punhos', nome: 'Punhos livres', icone: '👊', cor: '#fb923c', tipo: 'punhos', mods: { hp: 1.04, atk: 1.08, vel: 1.08 }, frase: 'Punhos livres: arma mais confiável é a que nasce com você.' }
];

export const ARMADURAS = [
  { id: 'semArmadura', nome: 'Sem armadura', icone: '👕', cor: '#b08a66', mods: { def: 0.85, vel: 1.08 }, frase: 'Sem armadura: confiança pura. Ou economia.' },
  { id: 'couro', nome: 'Couro', icone: '🥾', cor: '#b98048', mods: { def: 1.05, vel: 1.03 }, frase: 'Couro: leve, flexível e com cheiro de aventura.' },
  { id: 'ferro', nome: 'Ferro', icone: '🛡️', cor: '#9aa3ad', mods: { def: 1.18, vel: 0.97 }, frase: 'Ferro: o básico que segura o tranco.' },
  { id: 'aco', nome: 'Aço Sombrio', icone: '🖤', cor: '#6b7394', mods: { def: 1.28, vel: 0.94, hp: 1.04 }, frase: 'Aço Sombrio: escuro, elegante e difícil de arranhar.' },
  { id: 'cristal', nome: 'Cristal', icone: '💎', cor: '#67e8f9', mods: { def: 1.32, vel: 0.96 }, frase: 'Armadura de Cristal: brilha em azul ciano e na cara do oponente.' },
  { id: 'dourada', nome: 'Dourada', icone: '👑', cor: '#ffe08a', mods: { def: 1.26, hp: 1.06, atk: 1.04 }, frase: 'Armadura Dourada: caro, chamativo e absolutamente justo.' },
  { id: 'obsidiana', nome: 'Obsidiana', icone: '⬛', cor: '#5b5380', mods: { def: 1.34, hp: 1.04, vel: 0.92 }, frase: 'Obsidiana: fogo e pedra no mesmo colete.' },
  { id: 'runas', nome: 'Runas Violeta', icone: '🔮', cor: '#c084fc', mods: { def: 1.28, atk: 1.08 }, frase: 'Runas Violeta: cada fissura é uma promessa de caos.' },
  { id: 'mitica', nome: 'Mítica', icone: '🌟', cor: '#fff6cf', mods: { def: 1.42, hp: 1.1, atk: 1.08, vel: 0.98 }, frase: 'Armadura Mítica: lendária, brilhante e ridiculamente cara de manter.' }
];

export const GOLPES = [
  { id: 'fenix', nome: 'Invocação colossal', icone: '🔥', cor: '#ff7a2e', tipo: 'dano', mult: 2.0, frase: 'Invocação colossal: uma Fênix gigante atravessa a arena. A plateia agradece o espetáculo.' },
  { id: 'cura', nome: 'Cura total', icone: '💚', cor: '#4ade80', tipo: 'cura', mult: 0.8, frase: 'Cura total: espirais verdes e uma runa curinga. Que roubo.' },
  { id: 'relampago', nome: 'Golpe relâmpago', icone: '⚡', cor: '#fde047', tipo: 'dano', mult: 1.9, frase: 'Golpe relâmpago: um pilar de luz do céu e um cheiro de cabelo queimado.' },
  { id: 'laminas', nome: 'Chuva de lâminas', icone: '🗡️', cor: '#cbd5e1', tipo: 'dano', mult: 2.2, frase: 'Chuva de lâminas: previsão do tempo: espadas o dia inteiro.' },
  { id: 'dreno', nome: 'Dreno de vida', icone: '🩸', cor: '#a855f7', tipo: 'dano', mult: 1.4, drain: true, frase: 'Dreno de vida: ele rouba sua energia. Literalmente.' },
  { id: 'tempo', nome: 'Parar o tempo', icone: '⏳', cor: '#7dd3fc', tipo: 'dano', mult: 1.5, frase: 'Parar o tempo: cinco segundos a mais para uma surra bem aplicada.' },
  { id: 'explosao', nome: 'Explosão elemental', icone: '💥', cor: '#fb923c', tipo: 'dano', mult: 2.0, frase: 'Explosão elemental: uma onda gigante na cor do poder. Ninguém sai ileso.' },
  { id: 'furia', nome: 'Fúria', icone: '😡', cor: '#ef4444', tipo: 'buff', mult: 1.3, frase: 'Fúria: aura vermelha e ataques acelerados. Corra, se puder.' },
  { id: 'fortaleza', nome: 'Fortaleza', icone: '🛡️', cor: '#fbbf24', tipo: 'defesa', mult: 0.6, frase: 'Fortaleza: barreira hexagonal dourada. Bater nela só machuca o punho.' },
  { id: 'eclipse', nome: 'Eclipse das Almas', icone: '🌘', cor: '#b45cff', tipo: 'dano', mult: 2.6, frase: 'Eclipse das Almas: cortes cruzados violetas e uma explosão que a arena toda sente.' }
];

// Arma e armadura exclusivas da Valquíria do Crepúsculo.
export const ARMA_LAMENTO = { id: 'lamentoAurora', nome: 'Lamento e Aurora Morta', icone: '🗡️', cor: '#b45cff', tipo: 'espadasCurvas', mods: { atk: 1.1, vel: 1.1 } };
export const ARMADURA_VALQUIRIA = { id: 'valquiria', nome: 'Armadura do Crepúsculo', icone: '🛡️', cor: '#b45cff', mods: { def: 1.2, vel: 1.05 } };

// Paletas visuais das armaduras (usadas pelo compositor).
export const ARMADURAS_VISUAL = {
  semArmadura: { base: '#8a6a4f', light: '#b08a66', dark: '#5e4636', glow: '#ffd27a' },
  couro: { base: '#8a5a2f', light: '#b98048', dark: '#5a3a1c', glow: '#ffcf7a' },
  ferro: { base: '#9aa3ad', light: '#d3dae1', dark: '#5c646e', glow: '#e8f4ff' },
  aco: { base: '#5d6472', light: '#aab3c5', dark: '#343a46', glow: '#9ecbff' },
  cristal: { base: '#3fb6d9', light: '#c9f6ff', dark: '#1c6b8a', glow: '#7df3ff' },
  dourada: { base: '#d9a521', light: '#ffe9a0', dark: '#8a5f0f', glow: '#fff2b0' },
  obsidiana: { base: '#2a2635', light: '#6b6390', dark: '#121019', glow: '#b06bff' },
  runas: { base: '#3c2f63', light: '#9a86d6', dark: '#1e1638', glow: '#c084fc' },
  mitica: { base: '#e3c05a', light: '#fff6cf', dark: '#8a6b20', glow: '#7df3ff' },
  valquiria: { base: '#3a3546', light: '#e3e6f2', dark: '#1a1724', glow: '#b45cff' }
};

// Categorias na ordem exata da Forja do Lutador.
export const CATEGORIAS = [
  { id: 'raca', nome: 'RAÇA', lista: RACAS },
  { id: 'tamanho', nome: 'TAMANHO', lista: TAMANHOS },
  { id: 'estilo', nome: 'ESTILO DE LUTA', lista: ESTILOS },
  { id: 'poder', nome: 'PODER', lista: PODERES },
  { id: 'arma', nome: 'ARMA', lista: ARMAS },
  { id: 'armadura', nome: 'ARMADURA', lista: ARMADURAS },
  { id: 'golpe', nome: 'GOLPE FINAL', lista: GOLPES }
];

export function acharItem(lista, id) {
  return lista.find((it) => it.id === id) || lista[0];
}
