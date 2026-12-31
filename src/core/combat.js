// Combate automático (~12 a 18 segundos): golpes, críticos, esquivas, energia ESPECIAL e golpes finais.

const ESPECIAL_MAX = 50;
// Armas que atacam à distância (disparam projétil). As demais são corpo a corpo.
const ARMAS_DISTANCIA = { arco: true, besta: true, cajado: true, grimorio: true };

export function armaDistancia(lutador) {
  return !!(lutador && lutador.arma && ARMAS_DISTANCIA[lutador.arma.tipo]);
}

function aleatorio(min, max) {
  return min + Math.random() * (max - min);
}

function limitar(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export class Combate {
  constructor(campeao, desafiante, onEvento) {
    this.onEvento = onEvento || (() => {});
    this.campeaoBase = campeao;
    this.desafianteBase = desafiante;
    this.lados = {
      campeao: this._criarLado(campeao),
      desafiante: this._criarLado(desafiante)
    };
    this.oposto = { campeao: 'desafiante', desafiante: 'campeao' };
    this.tempo = 0;
    this.acoes = [];
    this.terminado = false;
    this.vencedor = null;
    this.perdedor = null;
    this.proximoAtaque = {
      campeao: aleatorio(0.75, 1.05),
      desafiante: aleatorio(0.9, 1.25)
    };
    this.buffs = {
      campeao: { haste: 0, escudo: 0 },
      desafiante: { haste: 0, escudo: 0 }
    };
    this.contadorId = 0;
  }

  _criarLado(lutador) {
    return {
      base: lutador,
      hpMax: lutador.hpMax,
      hp: lutador.hpMax,
      especial: 0,
      especialMax: ESPECIAL_MAX,
      golpe: lutador.golpe,
      atk: lutador.atk,
      def: lutador.def,
      vel: lutador.vel,
      armaTipo: lutador.arma ? lutador.arma.tipo : 'punhos',
      distancia: armaDistancia(lutador)
    };
  }

  getLado(side) {
    return this.lados[side];
  }

  iniciar() {
    const c = this.lados.campeao;
    const d = this.lados.desafiante;
    c.especial = 12;
    d.especial = 12;
    this.onEvento({ tipo: 'inicio', tempo: 0 });
  }

  _intervalo(side) {
    const lado = this.lados[side];
    let base = limitar(1.32 - lado.vel * 0.0062, 0.5, 1.12);
    base *= aleatorio(0.86, 1.14);
    if (this.buffs[side].haste > 0) base *= 0.55;
    return base;
  }

  _agendar(at, acao) {
    this.contadorId += 1;
    acao.id = this.contadorId;
    acao.at = at;
    this.acoes.push(acao);
    this.acoes.sort((a, b) => a.at - b.at);
  }

  atualizar(dt) {
    if (this.terminado) return;
    this.tempo += dt;

    // Buffs temporários.
    ['campeao', 'desafiante'].forEach((side) => {
      if (this.buffs[side].haste > 0) {
        this.buffs[side].haste = Math.max(0, this.buffs[side].haste - dt);
        if (this.buffs[side].haste === 0) this.onEvento({ tipo: 'buffFim', side, buff: 'haste' });
      }
      if (this.buffs[side].escudo > 0) {
        this.buffs[side].escudo = Math.max(0, this.buffs[side].escudo - dt);
        if (this.buffs[side].escudo === 0) this.onEvento({ tipo: 'buffFim', side, buff: 'escudo' });
      }
    });

    // Resolve ações agendadas.
    while (this.acoes.length && this.acoes[0].at <= this.tempo && !this.terminado) {
      const acao = this.acoes.shift();
      this._resolver(acao);
    }
    if (this.terminado) return;

    // Decide o próximo ataque de cada lado.
    ['campeao', 'desafiante'].forEach((side) => {
      if (this.terminado) return;
      if (this.tempo >= this.proximoAtaque[side]) {
        this._iniciarAtaque(side);
      }
    });
  }

  _iniciarAtaque(side) {
    const alvo = this.oposto[side];
    const atacante = this.lados[side];
    const defensor = this.lados[alvo];

    if (atacante.especial >= ESPECIAL_MAX) {
      // Golpe final / especial.
      atacante.especial = 0;
      this.proximoAtaque[side] = this.tempo + 99; // liberado após resolver
      this.onEvento({ tipo: 'especialInicio', side, alvo, golpe: atacante.golpe });
      this._agendar(this.tempo + 0.85, { tipo: 'especial', side, alvo });
      return;
    }

    // distancia=true: projétil; false: dash corpo a corpo até encostar no alvo.
    this.onEvento({ tipo: 'ataqueInicio', side, alvo, distancia: atacante.distancia, armaTipo: atacante.armaTipo });
    this.proximoAtaque[side] = this.tempo + 99;
    this._agendar(this.tempo + 0.3, { tipo: 'normal', side, alvo });
  }

  _multiplicadorTempo() {
    if (this.tempo <= 19) return 1;
    return 1 + (this.tempo - 19) * 0.16;
  }

  _resolver(acao) {
    if (this.terminado) return;
    if (acao.tipo === 'normal') this._resolverNormal(acao);
    else if (acao.tipo === 'especial') this._resolverEspecial(acao);
    else if (acao.tipo === 'extra') this._resolverExtra(acao);
  }

  _aplicarDano(atacante, defensor, alvo, dano, { critico = null, origem = 'normal' } = {}) {
    const escudo = this.buffs[alvo].escudo > 0 ? 0.5 : 1;
    const final = Math.max(1, Math.round(dano * escudo * this._multiplicadorTempo()));
    const eraCritico = critico === null ? Math.random() < 0.15 : critico;
    const danoFinal = eraCritico ? Math.round(final * 1.6) : final;
    defensor.hp = Math.max(0, defensor.hp - danoFinal);
    return { dano: danoFinal, critico: eraCritico, bloqueado: escudo < 1 };
  }

  _resolverNormal(acao) {
    const { side, alvo } = acao;
    const atacante = this.lados[side];
    const defensor = this.lados[alvo];

    const chanceEsquiva = limitar(0.05 + (defensor.vel - atacante.vel) * 0.0042, 0.03, 0.24);
    if (Math.random() < chanceEsquiva) {
      atacante.especial = Math.min(ESPECIAL_MAX, atacante.especial + 4);
      this.proximoAtaque[side] = this.tempo + 0.35 + this._intervalo(side) * 0.6;
      this.onEvento({ tipo: 'esquiva', side, alvo, texto: 'Esquiva!' });
      return;
    }

    const bruto = atacante.atk * aleatorio(0.86, 1.14) * 100 / (100 + defensor.def);
    const res = this._aplicarDano(atacante, defensor, alvo, bruto);
    atacante.especial = Math.min(ESPECIAL_MAX, atacante.especial + 13);
    defensor.especial = Math.min(ESPECIAL_MAX, defensor.especial + 5);
    this.onEvento({
      tipo: 'golpe', side, alvo, dano: res.dano, critico: res.critico, bloqueado: res.bloqueado,
      hpAlvo: defensor.hp, hpMaxAlvo: defensor.hpMax
    });
    this.proximoAtaque[side] = this.tempo + this._intervalo(side);
    this._verificarFim();
  }

  _resolverEspecial(acao) {
    const { side, alvo } = acao;
    const atacante = this.lados[side];
    const defensor = this.lados[alvo];
    const golpe = atacante.golpe;
    const mult = golpe.mult || 1.8;

    if (golpe.id === 'cura') {
      // Cura total: cura 30% da vida máxima e ainda dá uma pancada leve.
      const cura = Math.round(atacante.hpMax * 0.3);
      atacante.hp = Math.min(atacante.hpMax, atacante.hp + cura);
      this.onEvento({ tipo: 'cura', side, valor: cura, hp: atacante.hp, hpMax: atacante.hpMax });
    }

    const bruto = atacante.atk * mult * aleatorio(0.96, 1.08) * 100 / (100 + defensor.def * 0.8);
    const res = this._aplicarDano(atacante, defensor, alvo, bruto, { critico: false, origem: 'especial' });
    // O escudo não reduz o golpe final por completo; aplicamos um ajuste mínimo.
    this.onEvento({
      tipo: 'especialGolpe', side, alvo, golpe, dano: res.dano,
      hpAlvo: defensor.hp, hpMaxAlvo: defensor.hpMax, bloqueado: res.bloqueado
    });

    if (golpe.id === 'dreno') {
      const cura = Math.max(1, Math.round(res.dano * 0.6));
      atacante.hp = Math.min(atacante.hpMax, atacante.hp + cura);
      this.onEvento({ tipo: 'cura', side, valor: cura, hp: atacante.hp, hpMax: atacante.hpMax });
    } else if (golpe.id === 'tempo') {
      // Parar o tempo: três golpes rápidos extras.
      for (let i = 0; i < 3; i += 1) {
        this._agendar(this.tempo + 0.22 + i * 0.16, { tipo: 'extra', side, alvo, mult: 0.42 });
      }
    } else if (golpe.id === 'furia') {
      this.buffs[side].haste = 5;
      this.onEvento({ tipo: 'buff', side, buff: 'haste', duracao: 5 });
    } else if (golpe.id === 'fortaleza') {
      this.buffs[side].escudo = 4.5;
      this.onEvento({ tipo: 'buff', side, buff: 'escudo', duracao: 4.5 });
    }

    this.proximoAtaque[side] = this.tempo + Math.max(0.9, this._intervalo(side));
    this._verificarFim();
  }

  _resolverExtra(acao) {
    const { side, alvo, mult } = acao;
    const atacante = this.lados[side];
    const defensor = this.lados[alvo];
    if (defensor.hp <= 0) return;
    const bruto = atacante.atk * mult * 100 / (100 + defensor.def * 0.8);
    const res = this._aplicarDano(atacante, defensor, alvo, bruto, { critico: false });
    this.onEvento({
      tipo: 'golpe', side, alvo, dano: res.dano, critico: false, bloqueado: res.bloqueado,
      extra: true, hpAlvo: defensor.hp, hpMaxAlvo: defensor.hpMax
    });
    this._verificarFim();
  }

  _verificarFim() {
    if (this.terminado) return;
    const c = this.lados.campeao;
    const d = this.lados.desafiante;
    if (c.hp <= 0 || d.hp <= 0) {
      let vencedor;
      if (c.hp <= 0 && d.hp <= 0) {
        vencedor = c.hp >= d.hp ? 'campeao' : 'desafiante';
      } else {
        vencedor = c.hp <= 0 ? 'desafiante' : 'campeao';
      }
      this.terminado = true;
      this.vencedor = vencedor;
      this.perdedor = this.oposto[vencedor];
      this.onEvento({ tipo: 'fim', vencedor, perdedor: this.perdedor });
    }
  }

  // Garantia de encerramento caso o tempo passe de 28 segundos.
  forcarFim() {
    if (this.terminado) return;
    const c = this.lados.campeao;
    const d = this.lados.desafiante;
    const percC = c.hp / c.hpMax;
    const percD = d.hp / d.hpMax;
    const vencedor = percC >= percD ? 'campeao' : 'desafiante';
    const perdedor = this.oposto[vencedor];
    this.lados[perdedor].hp = 0;
    this.terminado = true;
    this.vencedor = vencedor;
    this.perdedor = perdedor;
    this.onEvento({ tipo: 'golpe', side: vencedor, alvo: perdedor, dano: 99, critico: true, bloqueado: false, hpAlvo: 0, hpMaxAlvo: this.lados[perdedor].hpMax });
    this.onEvento({ tipo: 'fim', vencedor, perdedor });
  }
}
