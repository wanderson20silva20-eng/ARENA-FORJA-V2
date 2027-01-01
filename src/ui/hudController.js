// HUD da luta (CAMPOS DE BATALHA): cartões do Campeão e do Desafiante, cartão flutuante de fila,
// faixa inferior FILA • N com os próximos 5 jogadores e tarja de narração.

import { iniciaisNome, corAvatar } from '../core/queue.js';

const FORMATO_POS = (p) => `${p}º`;

function montarAvatarHTML(item, classe = 'avatar') {
  const inicial = iniciaisNome(item.username);
  const cor = item.cor || corAvatar(item.username);
  return `<span class="${classe}" style="background:linear-gradient(145deg, ${cor}, #1b1226)">${inicial}</span>`;
}

export class HudController {
  constructor() {
    this.el = document.getElementById('hud');
    this.cardCampeao = document.getElementById('cardCampeao');
    this.cardDesafiante = document.getElementById('cardDesafiante');
    this.filaFlutuante = document.getElementById('filaFlutuante');
    this.faixaFila = document.getElementById('faixaFila');
    this.narracaoEl = document.getElementById('narracao');
    this.chars = null;
    this.campeao = null;
    this.desafiante = null;
    this.visivel = false;
    this.timerNarracao = 0;
    this.filaRef = null;
    this.filaIndice = 0;
    this.timerFila = 0;
    this.intervaloFila = 4; // segundos REAIS por jogador no cartão flutuante
    this.proximaTrocaFila = 0;
    this.ultimoEstado = '';
    this._montarCards();
  }

  _montarCards() {
    const modelo = (lado, rotulo) => `
      <div class="escudo-streak" data-el="escudo">
        <div class="escudo-num" data-el="streak">0</div>
        <div class="escudo-rot">${rotulo}</div>
      </div>
      <div class="card-topo">
        <canvas class="retrato" data-el="retrato" width="64" height="64"></canvas>
        <div class="card-info">
          <div class="card-nome" data-el="nome">@—</div>
          <div class="card-sub" data-el="sub">—</div>
        </div>
      </div>
      <div class="barra barra-hp">
        <div class="barra-preenchimento" data-el="hpBar"></div>
        <span class="barra-texto" data-el="hpTxt">0/0</span>
        <span class="barra-rotulo">HP</span>
      </div>
      <div class="barra barra-especial">
        <div class="barra-preenchimento" data-el="espBar"></div>
        <span class="barra-texto" data-el="espTxt">0/50</span>
        <span class="barra-rotulo" data-el="espRot">ESPECIAL</span>
      </div>
      <div class="emblemas">
        <span class="emblema atk" title="Ataque">⚔ <b data-el="atk">0</b></span>
        <span class="emblema def" title="Defesa">🛡 <b data-el="def">0</b></span>
        <span class="emblema vel" title="Velocidade">👟 <b data-el="vel">0</b></span>
      </div>`;
    this.cardCampeao.innerHTML = modelo('campeao', 'SEGUIDAS');
    this.cardDesafiante.innerHTML = modelo('desafiante', 'SEGUIDAS');
    this.refs = {
      campeao: this._refs(this.cardCampeao),
      desafiante: this._refs(this.cardDesafiante)
    };
  }

  _refs(raiz) {
    const r = {};
    raiz.querySelectorAll('[data-el]').forEach((n) => { r[n.dataset.el] = n; });
    return r;
  }

  iniciar(chars) {
    this.chars = chars;
  }

  mostrar() {
    if (this.visivel) return;
    this.visivel = true;
    this.el.classList.remove('oculto');
  }

  ocultar() {
    this.visivel = false;
    this.el.classList.add('oculto');
  }

  definirLutadores(campeao, desafiante) {
    this.campeao = campeao;
    this.desafiante = desafiante;
    const preencher = (lado, f) => {
      const r = this.refs[lado];
      if (!f) return;
      r.nome.textContent = `@${f.username}`;
      r.sub.textContent = f.isCampeao ? f.nome : `${f.raca1 ? (f.raca2 ? `Híbrido: ${f.raca1.nome} + ${f.raca2.nome}` : f.raca1.nome) : f.nome} • ${f.golpe ? f.golpe.nome : ''}`;
      r.atk.textContent = f.atk;
      r.def.textContent = f.def;
      r.vel.textContent = f.vel;
      r.streak.textContent = f.winStreak || 0;
      r.espRot.textContent = 'ESPECIAL';
      if (this.chars) this.chars.desenharRetrato(r.retrato, f, 64, 1);
    };
    preencher('campeao', campeao);
    preencher('desafiante', desafiante);
    this.ultimoEstado = '';
    this.atualizarEstado(null);
  }

  // estado = { campeao: {hp, hpMax, especial, especialMax, escudo, haste}, desafiante: {...} }
  atualizarEstado(estado) {
    const chave = estado ? JSON.stringify(estado) : 'cheio';
    if (chave === this.ultimoEstado) return;
    this.ultimoEstado = chave;
    ['campeao', 'desafiante'].forEach((lado) => {
      const r = this.refs[lado];
      const f = lado === 'campeao' ? this.campeao : this.desafiante;
      if (!f) return;
      const st = estado ? estado[lado] : null;
      const hp = st ? st.hp : f.hpMax;
      const hpMax = st ? st.hpMax : f.hpMax;
      const esp = st ? st.especial : 0;
      const espMax = st ? st.especialMax : 50;
      const pctHp = Math.max(0, Math.min(100, (hp / hpMax) * 100));
      const pctEsp = Math.max(0, Math.min(100, (esp / espMax) * 100));
      r.hpBar.style.width = `${pctHp}%`;
      r.hpTxt.textContent = `${Math.max(0, Math.round(hp))}/${hpMax}`;
      r.espBar.style.width = `${pctEsp}%`;
      r.espTxt.textContent = `${Math.round(esp)}/${espMax}`;
      const cheia = esp >= espMax;
      r.espRot.textContent = cheia ? (f.golpe ? f.golpe.nome.toUpperCase() : 'ESPECIAL PRONTO') : 'ESPECIAL';
      r.espRot.classList.toggle('pronta', cheia);
      r.espBar.parentElement.classList.toggle('cheia', cheia);
      r.hpBar.parentElement.classList.toggle('critica', pctHp <= 25);
      r.escudo.classList.toggle('buff', !!(st && (st.escudo || st.haste)));
      r.streak.textContent = f.winStreak || (lado === 'desafiante' ? (r.streak.textContent || 0) : 0);
    });
  }

  atualizarStreak(side, valor) {
    const r = this.refs[side];
    if (!r) return;
    r.escudo.classList.remove('pulso');
    void r.escudo.offsetWidth;
    r.escudo.classList.add('pulso');
    r.streak.textContent = valor;
  }

  // ---------- fila ----------
  vincularFila(fila) {
    this.filaRef = fila;
    this.filaIndice = 0;
    this.timerFila = 0;
    this.proximaTrocaFila = Date.now() + this.intervaloFila * 1000;
    this.atualizarFila();
  }

  atualizarFila() {
    if (!this.filaRef) return;
    const itens = this.filaRef.todos();
    const total = itens.length;
    if (this.filaIndice >= total) this.filaIndice = 0;

    // Faixa inferior
    const proximos = itens.slice(0, 5);
    const chips = proximos.length
      ? proximos.map((it) => `
          <div class="faixa-item">
            ${montarAvatarHTML(it, 'avatar avatar-mini')}
            <div class="faixa-item-txt">
              <span class="faixa-user">@${it.username}</span>
              <span class="faixa-meta">🏆 ${it.vitorias} • ⚡ ${it.poder}</span>
            </div>
          </div>`).join('')
      : '<div class="faixa-vazia">Fila vazia. Digite FILA ou LUTAR!</div>';
    this.faixaFila.innerHTML = `
      <div class="faixa-cabeca">
        <span class="faixa-etiqueta">FILA <i>•</i> <b id="filaTotal">${total}</b></span>
        <span class="faixa-dica">Digite <b>FILA</b> ou <b>LUTAR</b> e veja sua posição</span>
      </div>
      <div class="faixa-lista">${chips}</div>`;

    // Cartão flutuante
    this._desenharFilaFlutuante(itens);
  }

  _desenharFilaFlutuante(itens) {
    if (!itens || !itens.length) {
      this.filaFlutuante.innerHTML = `
        <div class="ff-vazio">
          <span class="ff-vazio-icone">⌛</span>
          <span>Aguardando desafiantes...<br><b>Digite FILA ou LUTAR</b></span>
        </div>`;
      return;
    }
    const idx = this.filaIndice % itens.length;
    const it = itens[idx];
    const pos = idx + 1;
    const proxima = pos === 1;
    const mins = Math.max(1, Math.ceil(pos * 0.7));
    const mini = [
      { r: '⚔', v: 10 + (it.poder % 7) * 2 },
      { r: '🛡', v: 8 + (it.poder % 5) * 2 },
      { r: '👟', v: 40 + (it.poder % 11) * 2 }
    ];
    this.filaFlutuante.innerHTML = `
      <div class="ff-caixa">
        ${montarAvatarHTML(it, 'avatar avatar-ff')}
        <div class="ff-info">
          <div class="ff-nome">@${it.username}</div>
          <div class="ff-tempo">⏳ ${proxima ? 'agora' : `~${mins} min`} <span class="ff-sep">•</span> ${mini.map((m) => `${m.r}${m.v}`).join(' ')}</div>
        </div>
        <div class="ff-pos-box">
          <div class="ff-pos">${FORMATO_POS(pos)}</div>
          <div class="ff-pos-rot">${proxima ? 'é a próxima luta' : 'na fila'}</div>
        </div>
      </div>
      ${proxima ? '<div class="ff-aviso">✨ 1º — é a próxima luta!</div>' : ''}`;
  }

  // ---------- narração ----------
  narrar(texto, duracao = 2400) {
    if (!this.narracaoEl || !texto) return;
    this.narracaoEl.textContent = texto;
    this.narracaoEl.classList.remove('oculto');
    this.narracaoEl.classList.remove('pulso');
    void this.narracaoEl.offsetWidth;
    this.narracaoEl.classList.add('pulso');
    this.timerNarracao = duracao / 1000;
  }

  atualizar(dt) {
    if (this.timerNarracao > 0) {
      this.timerNarracao -= dt;
      if (this.timerNarracao <= 0 && this.narracaoEl) this.narracaoEl.classList.add('oculto');
    }
    if (this.visivel && this.filaRef) {
      const itens = this.filaRef.todos();
      if (itens.length > 1) {
        // Relógio real (Date.now): hitstop, pausas e quedas de FPS não aceleram a troca.
        const agora = Date.now();
        if (!this.proximaTrocaFila) this.proximaTrocaFila = agora + this.intervaloFila * 1000;
        if (agora >= this.proximaTrocaFila) {
          this.proximaTrocaFila = agora + this.intervaloFila * 1000;
          // Ordem crescente e natural: 1º -> 2º -> 3º -> ... -> 1º
          this.filaIndice = (this.filaIndice + 1) % itens.length;
          this._desenharFilaFlutuante(itens);
        }
      } else {
        this.proximaTrocaFila = 0;
      }
    }
  }
}
