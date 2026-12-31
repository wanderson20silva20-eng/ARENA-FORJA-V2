// Predefinições: campeã padrão (Valquíria do Crepúsculo) e bots para a fila.
import {
  RACAS, TAMANHOS, ESTILOS, PODERES, ARMAS, ARMADURAS, GOLPES,
  RACA_VALQUIRIA, ARMA_LAMENTO, ARMADURA_VALQUIRIA, acharItem
} from './catalog.js';

// Campeã inicial padrão.
export function criarValquiria() {
  return {
    id: 'valquiria',
    username: 'valquiria',
    nome: 'Valquíria do Crepúsculo',
    isCampeao: true,
    raca1: RACA_VALQUIRIA,
    raca2: null,
    tamanho: acharItem(TAMANHOS, 'alto'),
    estilo: acharItem(ESTILOS, 'duelista'),
    poder: acharItem(PODERES, 'crepusculo'),
    arma: ARMA_LAMENTO,
    armadura: ARMADURA_VALQUIRIA,
    golpe: acharItem(GOLPES, 'eclipse'),
    hpMax: 380,
    atk: 28,
    def: 23,
    vel: 70,
    poderTotal: 142,
    winStreak: 0
  };
}

// Nomes de bots para preencher a fila automaticamente.
export const NOMES_BOTS = [
  'lobo_de_ferro', 'donaBigorna', 'ze_do_machado', 'kit_katana', 'a_fada_brava',
  'reiDoGelo77', 'goblin_turbinado', 'mago_do_bairro', 'anjo_caido_br', 'tia_do_coletivo',
  'xX_demolidor_Xx', 'slime_serio', 'cavaleiro_vazio', 'bruxa_do_beco', 'ogro_poeta',
  'ninja_de_pijama', 'ciclope_olhudo', 'vampira_luana', 'tritao_bravo', 'kitsune_rosa',
  'anao_sem_sono', 'golem_paciente', 'elfo_do_zap', 'titio_berserker', 'princesa_do_caos',
  'zumbi_educado', 'sombra_andante', 'gigante_timido', 'paladino_do_pix', 'fenix_negra'
];

// Cria um nome de bot aleatório evitando repetir os já usados.
export function sortearNomeBot(usados = []) {
  const livres = NOMES_BOTS.filter((n) => !usados.includes(n));
  const pool = livres.length ? livres : NOMES_BOTS;
  return pool[Math.floor(Math.random() * pool.length)];
}

// Futuras artes opcionais podem usar estes ids de preset.
export const PRESETS_INFO = {
  valquiria: { nome: 'Valquíria do Crepúsculo', arte: 'assets/characters/valquiria.png' },
  aleatorio: { nome: 'Desafiante aleatório', arte: null }
};
