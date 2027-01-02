// Estado global simples e persistência em localStorage (ranking, configurações e histórico).

const CHAVE_RANKING = 'arena_forja_v2_ranking';
const CHAVE_CONFIG = 'arena_forja_v2_config';
const CHAVE_HISTORICO = 'arena_forja_v2_historico';

export const estado = {
  config: { sfx: true, voz: true, limpo: false, vozNome: '' },
  ranking: {},
  historico: []
};

function lerJSON(chave, padrao) {
  try {
    const bruto = window.localStorage.getItem(chave);
    if (!bruto) return padrao;
    return JSON.parse(bruto);
  } catch (e) {
    return padrao;
  }
}

function gravarJSON(chave, valor) {
  try {
    window.localStorage.setItem(chave, JSON.stringify(valor));
  } catch (e) {
    // Modo privado ou armazenamento cheio: o jogo segue sem persistir.
  }
}

export function carregarEstado() {
  estado.config = Object.assign({ sfx: true, voz: true, limpo: false, vozNome: '' }, lerJSON(CHAVE_CONFIG, {}));
  estado.ranking = lerJSON(CHAVE_RANKING, {});
  estado.historico = lerJSON(CHAVE_HISTORICO, []);
  if (typeof estado.ranking !== 'object' || estado.ranking === null) estado.ranking = {};
  if (!Array.isArray(estado.historico)) estado.historico = [];
}

export function salvarConfig() {
  gravarJSON(CHAVE_CONFIG, estado.config);
}

export function infoJogador(username) {
  return estado.ranking[username] || { vitorias: 0, maiorSequencia: 0, poder: 0 };
}

// Registra uma vitória. sequencia = vitórias seguidas atuais do jogador.
export function registrarVitoria(username, { poder = 0, sequencia = 1 } = {}) {
  const atual = infoJogador(username);
  const novo = {
    vitorias: atual.vitorias + 1,
    maiorSequencia: Math.max(atual.maiorSequencia || 0, sequencia),
    poder: Math.max(atual.poder || 0, Math.round(poder))
  };
  estado.ranking[username] = novo;
  gravarJSON(CHAVE_RANKING, estado.ranking);
  return novo;
}

export function registrarDerrotaNaoConta() {
  // Derrotas não somam pontos; mantemos a função para clareza do fluxo.
}

export function registrarHistorico(evento) {
  estado.historico.unshift(Object.assign({ data: Date.now() }, evento));
  if (estado.historico.length > 30) estado.historico.length = 30;
  gravarJSON(CHAVE_HISTORICO, estado.historico);
}

export function topRanking(limite = 5) {
  return Object.keys(estado.ranking)
    .map((nome) => Object.assign({ username: nome }, estado.ranking[nome]))
    .sort((a, b) => (b.vitorias - a.vitorias) || (b.maiorSequencia - a.maiorSequencia) || (b.poder - a.poder))
    .slice(0, limite);
}

export function resetarRanking() {
  estado.ranking = {};
  estado.historico = [];
  gravarJSON(CHAVE_RANKING, estado.ranking);
  gravarJSON(CHAVE_HISTORICO, estado.historico);
}
