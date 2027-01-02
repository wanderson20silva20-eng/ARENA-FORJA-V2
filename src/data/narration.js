// Banco de frases curtas e bem-humoradas em pt-BR para o narrador.
// Categorias: abertura, fila, forja (genéricas), VS, luta, especial, vitória.
// As frases de vitória são dinâmicas: usam o @username e a raça do campeão atual.

const BANCO = {
  abertura: [
    'É isso aí, pessoal! A Forja do Lutador está aberta. Quem será o próximo a encarar o campeão?',
    'Bem-vindos aos Campos de Batalha! A bigorna tá quente e a fila tá andando.',
    'Olha a fila! Digite FILA ou LUTAR que o martelo já cuida do resto.'
  ],
  fila: [
    'Entrou na fila! Relaxa que a espera é de uns três minutos. Ou de três eras.',
    'Mais um corajoso na fila! O campeão já tá fazendo alongamento.',
    'Anota aí: quem entra na fila hoje, luta hoje. Provavelmente.'
  ],
  forja: [
    'O martelo não perdoa. Vamos ver o que sai dessa bigorna!',
    'Capricha no martelo, que esse desafiante promete.',
    'A forja tá acesa! E o destino também.'
  ],
  vs: [
    'No canto azul, o campeão atual! No canto vermelho, o desafiante!',
    'Tá valendo o trono! Quem leva?',
    'Olhos na arena, porque agora começa a luta!'
  ],
  luta: [
    'Que golpe!',
    'Ele sentiu esse!',
    'A plateia foi ao delírio!',
    'Isso vai deixar marca!',
    'Olha a defesa!',
    'Uuuuuuh, pegou de raspão!',
    'Tá quente esse duelo!'
  ],
  especial: [
    'A barra encheu! Lá vem o golpe final!',
    'Prepara o coração, porque o especial vem aí!',
    'Isso não vai ser bonito de ver. Vai ser lindo.'
  ]
};

// Frases de vitória quando o campeão atual continua no trono.
// {u} = @username do vencedor, {raca} = raça do vencedor.
const VITORIA_CAMPEAO = [
  '@{u} venceu de novo! A raça {raca} é osso duro de roer.',
  '@{u} segue no trono! Quem vai encarar {raca} agora?',
  'Mais uma vitória de @{u}! O trono continua muito bem ocupado.'
];

// Frases de vitória quando o desafiante derruba o campeão.
// {u} = @username do vencedor, {p} = @username do derrotado.
const VITORIA_DESAFIANTE = [
  '@{u} derrubou @{p} e tomou o trono! Nova lenda na arena!',
  'Olha isso! @{u} venceu @{p} e agora é o novo campeão!',
  'O trono tem gente nova: @{u} venceu @{p} e assumiu o pedestal azul!'
];

export function sortearFrase(lista) {
  return lista[Math.floor(Math.random() * lista.length)];
}

export function frase(categoria) {
  const lista = BANCO[categoria] || BANCO.luta;
  return sortearFrase(lista);
}

// Fala gravada: par { texto, arquivo } com o id do clipe em assets/voz/ (fila_1..3, especial_1..3).
export function fraseComArquivo(categoria) {
  const lista = BANCO[categoria] || BANCO.luta;
  const i = Math.floor(Math.random() * lista.length);
  return { texto: lista[i], arquivo: `${categoria}_${i + 1}` };
}

export function arquivoVS() {
  return `vs_${Math.floor(Math.random() * BANCO.vs.length) + 1}`;
}

// Clipes de vitória não têm nome nem raça: o nome aparece na tela (letreiro e placar).
export function arquivoVitoria(eraCampeao) {
  const lista = eraCampeao ? VITORIA_CAMPEAO : VITORIA_DESAFIANTE;
  const base = eraCampeao ? 'vitoria_campeao' : 'vitoria_desafiante';
  return `${base}_${Math.floor(Math.random() * lista.length) + 1}`;
}

export function nomePele(fighter) {
  if (!fighter) return 'desconhecida';
  if (fighter.raca1 && fighter.raca2) return `${fighter.raca1.nome} + ${fighter.raca2.nome}`;
  if (fighter.raca1) return fighter.raca1.nome;
  return fighter.nome || 'desconhecida';
}

// Frase de vitória 100% dinâmica com o nome real do campeão atual.
export function fraseVitoria(vencedor, perdedor, eraCampeao) {
  const u = vencedor && vencedor.username ? vencedor.username : 'campeao';
  const p = perdedor && perdedor.username ? perdedor.username : 'desafiante';
  const modelo = eraCampeao
    ? sortearFrase(VITORIA_CAMPEAO)
    : sortearFrase(VITORIA_DESAFIANTE);
  return modelo
    .replace(/\{u\}/g, u)
    .replace(/\{p\}/g, p)
    .replace(/\{raca\}/g, nomePele(vencedor));
}
