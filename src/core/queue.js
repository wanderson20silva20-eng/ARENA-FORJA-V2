// Fila automática de desafiantes (comandos FILA / LUTAR) + estimativa de espera.
import { infoJogador } from './state.js';

const TEMPO_ESTIMADO_SEG = 180; // ~3 minutos por pessoa na fila

export function hashNome(nome) {
  let h = 2166136261;
  const s = String(nome || 'x');
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function corAvatar(nome) {
  const h = hashNome(nome);
  const matiz = h % 360;
  return `hsl(${matiz}, 62%, 46%)`;
}

export function iniciaisNome(nome) {
  const limpo = String(nome || '?').replace(/^@/, '').replace(/[_\-.]+/g, ' ').trim();
  const partes = limpo.split(/\s+/).filter(Boolean);
  if (!partes.length) return '?';
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return (partes[0][0] + partes[1][0]).toUpperCase();
}

export function poderEstimado(nome) {
  return 80 + (hashNome(nome) % 75);
}

export class Fila {
  constructor() {
    this.itens = [];
    this.sequencia = 0;
  }

  get tamanho() {
    return this.itens.length;
  }

  contem(username) {
    const u = String(username || '').toLowerCase();
    return this.itens.some((it) => it.username.toLowerCase() === u);
  }

  adicionar(username, extras = {}) {
    const nome = String(username || '').replace(/^@/, '').trim().slice(0, 20);
    if (!nome) return null;
    const existente = this.itens.find((it) => it.username.toLowerCase() === nome.toLowerCase());
    if (existente) return existente;
    const info = infoJogador(nome);
    this.sequencia += 1;
    const item = {
      seq: this.sequencia,
      username: nome,
      cor: extras.cor || corAvatar(nome),
      avatarUrl: extras.avatarUrl || null,
      presetId: extras.presetId || null,
      vitorias: info.vitorias || 0,
      poder: info.poder || poderEstimado(nome),
      tempoEstimado: TEMPO_ESTIMADO_SEG + (this.itens.length * TEMPO_ESTIMADO_SEG) / 3
    };
    this.itens.push(item);
    return item;
  }

  removerPrimeiro() {
    return this.itens.shift() || null;
  }

  remover(username) {
    const u = String(username || '').toLowerCase();
    const idx = this.itens.findIndex((it) => it.username.toLowerCase() === u);
    if (idx >= 0) return this.itens.splice(idx, 1)[0];
    return null;
  }

  posicao(username) {
    const u = String(username || '').toLowerCase();
    const idx = this.itens.findIndex((it) => it.username.toLowerCase() === u);
    return idx < 0 ? null : idx + 1;
  }

  listar(n = 5) {
    return this.itens.slice(0, n);
  }

  todos() {
    return this.itens.slice();
  }
}
