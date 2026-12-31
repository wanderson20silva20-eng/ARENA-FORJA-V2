// Banco de frases curtas e bem-humoradas em pt-BR para o narrador.
// Categorias: abertura, fila, forja (genéricas), VS, luta, especial, vitória.

const BANCO = {
  abertura: [
    'É isso aí, pessoal! A Forja do Lutador está aberta. Quem será o próximo a encarar a Valquíria?',
    'Bem-vindos aos Campos de Batalha! A bigorna tá quente e a fila tá andando.',
    'Olha a fila! Digite FILA ou LUTAR que o martelo já cuida do resto.'
  ],
  fila: [
    'Entrou na fila! Relaxa que a espera é de uns três minutos. Ou de três eras.',
    'Mais um corajoso na fila! A Valquíria já tá fazendo alongamento.',
    'Anota aí: quem entra na fila hoje, luta hoje. Provavelmente.'
  ],
  forja: [
    'O martelo não perdoa. Vamos ver o que sai dessa bigorna!',
    'Capricha no martelo, que esse desafiante promete.',
    'A forja tá acesa! E o destino também.'
  ],
  vs: [
    'No canto azul, a campeã! No canto vermelho, o desafiante!',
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
  ],
  vitoriaCampeao: [
    'A campeã segura o trono mais uma vez! A Valquíria é osso duro de roer.',
    'Mais uma vitória! Será que alguém consegue tirar essa campeã do pedestal?',
    'A Valquíria do Crepúsculo continua invicta nesse round!'
  ],
  vitoriaDesafiante: [
    'O desafiante virou o herói! O trono tem gente nova!',
    'Olha isso! O desafiante derrubou a campeã e assumiu o pedestal azul!',
    'Nova lenda na arena! O desafiante venceu e agora é o campeão!'
  ]
};

export function sortearFrase(lista) {
  return lista[Math.floor(Math.random() * lista.length)];
}

export function frase(categoria) {
  const lista = BANCO[categoria] || BANCO.luta;
  return sortearFrase(lista);
}
