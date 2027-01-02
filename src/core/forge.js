// Lógica da Forja do Lutador: sessão, sorteio das 7 etapas, Híbrido e atributos.
import {
  RACAS, TAMANHOS, ESTILOS, PODERES, ARMAS, ARMADURAS, GOLPES,
  CATEGORIAS, acharItem
} from '../data/catalog.js';

export const CHANCE_HIBRIDO = 0.3;
const BASE = { hp: 300, atk: 24, def: 16, vel: 55 };

function aleatorio(lista) {
  return lista[Math.floor(Math.random() * lista.length)];
}

function limitar(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

// Cria uma sessão de forja para um desafiante.
export function criarSessao(username, extras = {}) {
  return {
    username: extras.username || username || 'desafiante',
    cor: extras.cor || '#e8b25c',
    estagioAtual: -1,
    bloqueados: {},       // id da categoria -> resultado travado
    aberto: {},           // id da categoria -> candidato exibido durante o giro
    concluido: false,
    totalEstagios: CATEGORIAS.length
  };
}

// Sorteia o resultado de uma categoria. Na raça existe ~30% de chance de Híbrido.
export function sortearEstagio(estagioId) {
  if (estagioId === 'raca') {
    if (Math.random() < CHANCE_HIBRIDO) {
      const a = aleatorio(RACAS);
      let b = aleatorio(RACAS);
      let tentativas = 0;
      while (b.id === a.id && tentativas < 10) {
        b = aleatorio(RACAS);
        tentativas += 1;
      }
      return { hibrido: true, a, b };
    }
    const a = aleatorio(RACAS);
    return { hibrido: false, a, b: null };
  }
  const lista = listaDaCategoria(estagioId);
  return { hibrido: false, a: aleatorio(lista), b: null };
}

export function listaDaCategoria(estagioId) {
  switch (estagioId) {
    case 'raca': return RACAS;
    case 'tamanho': return TAMANHOS;
    case 'estilo': return ESTILOS;
    case 'poder': return PODERES;
    case 'arma': return ARMAS;
    case 'armadura': return ARMADURAS;
    case 'golpe': return GOLPES;
    default: return [];
  }
}

// Texto amigável de um resultado (usado na grade e na tabela comparativa).
export function resultadoParaTexto(estagioId, resultado) {
  if (!resultado) return { nome: '—', icone: '❔', cor: '#94a3b8', detalhe: '' };
  if (estagioId === 'raca') {
    if (resultado.hibrido && resultado.b) {
      return {
        nome: `Híbrido: ${resultado.a.nome} + ${resultado.b.nome}`,
        icone: '🧬',
        cor: resultado.a.cor,
        detalhe: `${resultado.a.icone} + ${resultado.b.icone}`
      };
    }
    return { nome: resultado.a.nome, icone: resultado.a.icone, cor: resultado.a.cor, detalhe: '' };
  }
  const item = resultado.a;
  return { nome: item.nome, icone: item.icone, cor: item.cor || '#e8b25c', detalhe: '' };
}

// Fala curta e direta do narrador para cada etapa da Forja (1 frase por item).
const ROTULO_FALA = {
  raca: 'Raça', tamanho: 'Tamanho', estilo: 'Estilo', poder: 'Poder',
  arma: 'Arma', armadura: 'Armadura', golpe: 'Golpe final'
};

// Clipes de voz (assets/voz/) para a frase curta da Forja: banco de palavras + conectores.
// Ex.: raça normal -> ['rot_raca', 'forja_raca_humano']; híbrido -> ['forja_hibrido', 'forja_raca_elfo', 'forja_com', 'forja_raca_orc'].
export function vozCurta(estagioId, resultado) {
  if (!resultado) return [];
  const clipe = (item) => `forja_${estagioId}_${String(item.id).toLowerCase()}`;
  if (estagioId === 'raca') {
    if (resultado.hibrido && resultado.b) {
      return ['forja_hibrido', clipe(resultado.a), 'forja_com', clipe(resultado.b)];
    }
    return ['rot_raca', clipe(resultado.a)];
  }
  const item = resultado.a;
  if (!item) return [];
  if (estagioId === 'poder' && item.id === 'sem') return ['forja_sem_poder'];
  return [`rot_${estagioId}`, clipe(item)];
}

export function fraseCurta(estagioId, resultado) {
  if (!resultado) return '';
  if (estagioId === 'raca') {
    if (resultado.hibrido && resultado.b) {
      return `Híbrido de ${resultado.a.nome} com ${resultado.b.nome}!`;
    }
    return `Raça: ${resultado.a.nome}!`;
  }
  const item = resultado.a;
  if (!item) return '';
  if (estagioId === 'poder' && item.id === 'sem') return 'Sem poder mágico!';
  return `${ROTULO_FALA[estagioId] || ''}: ${item.nome}!`;
}

function somarMods(modsLista) {
  const total = { hp: 1, atk: 1, def: 1, vel: 1 };
  modsLista.forEach((m) => {
    if (!m) return;
    total.hp *= m.hp !== undefined ? m.hp : (m.atk !== undefined ? 1 : 1);
    total.atk *= m.atk !== undefined ? m.atk : 1;
    total.def *= m.def !== undefined ? m.def : 1;
    total.vel *= m.vel !== undefined ? m.vel : 1;
  });
  return total;
}

// Monta o lutador completo a partir dos resultados travados (ou parciais, para prévia).
export function montarLutador(sessao, previa = null) {
  const bl = sessao.bloqueados;
  const pegar = (id, fallback) => {
    if (previa && previa.estagioId === id && previa.candidato) return previa.candidato;
    return bl[id] || fallback;
  };

  const racaRes = pegar('raca', null);
  let raca1;
  let raca2 = null;
  if (racaRes) {
    raca1 = racaRes.a;
    raca2 = racaRes.hibrido ? racaRes.b : null;
  } else {
    raca1 = RACAS[0];
  }
  const tamanho = (pegar('tamanho', null) || { a: TAMANHOS[3] }).a;
  const estilo = (pegar('estilo', null) || { a: ESTILOS[0] }).a;
  const poder = (pegar('poder', null) || { a: PODERES[0] }).a;
  const arma = (pegar('arma', null) || { a: ARMAS[0] }).a;
  const armadura = (pegar('armadura', null) || { a: ARMADURAS[0] }).a;
  const golpe = (pegar('golpe', null) || { a: GOLPES[0] }).a;

  const modsRaca = raca2
    ? { hp: (raca1.mods.hp + raca2.mods.hp) / 2, atk: (raca1.mods.atk + raca2.mods.atk) / 2, def: (raca1.mods.def + raca2.mods.def) / 2, vel: (raca1.mods.vel + raca2.mods.vel) / 2 }
    : raca1.mods;

  const m = somarMods([modsRaca, tamanho.mods, estilo.mods, poder.mods, arma.mods, armadura.mods]);

  const hpMax = Math.round(limitar(BASE.hp * m.hp, 170, 560));
  const atk = Math.round(limitar(BASE.atk * m.atk, 12, 42));
  const def = Math.round(limitar(BASE.def * m.def, 4, 46));
  const vel = Math.round(limitar(BASE.vel * m.vel, 24, 98));

  const poderTotal = Math.round(atk * 2 + def * 1.4 + vel * 0.6 + hpMax * 0.14 + (golpe.tipo === 'dano' ? 8 : 4));

  const nomeRaca = raca2 ? `Híbrido: ${raca1.nome} + ${raca2.nome}` : raca1.nome;

  return {
    id: 'desafiante',
    username: sessao.username,
    nome: nomeRaca,
    isCampeao: false,
    raca1,
    raca2,
    tamanho,
    estilo,
    poder,
    arma,
    armadura,
    golpe,
    hpMax,
    atk,
    def,
    vel,
    poderTotal,
    winStreak: 0,
    cor: sessao.cor
  };
}

export function acharGolpe(id) {
  return acharItem(GOLPES, id);
}

// Cria um personagem completo a partir de ids (usado pelo editor visual).
export function criarPersonagem({
  username = 'personagem',
  nome = 'Personagem',
  raca1Id = 'humano',
  raca2Id = null,
  tamanhoId = 'medio',
  estiloId = 'duelista',
  poderId = 'fogo',
  armaId = 'espada',
  armaduraId = 'couro',
  golpeId = 'raio',
  cor = '#e8b25c'
} = {}) {
  const raca1 = acharItem(RACAS, raca1Id) || RACAS[0];
  const raca2 = raca2Id ? (acharItem(RACAS, raca2Id) || null) : null;
  const tamanho = acharItem(TAMANHOS, tamanhoId) || TAMANHOS[0];
  const estilo = acharItem(ESTILOS, estiloId) || ESTILOS[0];
  const poder = acharItem(PODERES, poderId) || PODERES[0];
  const arma = acharItem(ARMAS, armaId) || ARMAS[0];
  const armadura = acharItem(ARMADURAS, armaduraId) || ARMADURAS[0];
  const golpe = acharItem(GOLPES, golpeId) || GOLPES[0];

  const modsRaca = raca2
    ? { hp: (raca1.mods.hp + raca2.mods.hp) / 2, atk: (raca1.mods.atk + raca2.mods.atk) / 2, def: (raca1.mods.def + raca2.mods.def) / 2, vel: (raca1.mods.vel + raca2.mods.vel) / 2 }
    : raca1.mods;

  const m = somarMods([modsRaca, tamanho.mods, estilo.mods, poder.mods, arma.mods, armadura.mods]);

  const hpMax = Math.round(limitar(BASE.hp * m.hp, 170, 560));
  const atk = Math.round(limitar(BASE.atk * m.atk, 12, 42));
  const def = Math.round(limitar(BASE.def * m.def, 4, 46));
  const vel = Math.round(limitar(BASE.vel * m.vel, 24, 98));

  const poderTotal = Math.round(atk * 2 + def * 1.4 + vel * 0.6 + hpMax * 0.14 + (golpe.tipo === 'dano' ? 8 : 4));

  return {
    id: username,
    username,
    nome,
    isCampeao: false,
    raca1,
    raca2,
    tamanho,
    estilo,
    poder,
    arma,
    armadura,
    golpe,
    hpMax,
    atk,
    def,
    vel,
    poderTotal,
    winStreak: 0,
    cor
  };
}
