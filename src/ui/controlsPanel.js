// Gaveta discreta de controles do streamer + simulador LIVE.
import { sortearNomeBot } from '../data/presets.js';

export class ControlsPanel {
  // acoes: { simularComentario(nome, texto), simularRosa(nome), pularForja(), alternarPausa(), forcarEspecial(side), resetarRanking(), reiniciarTorneio(), alternarConfig(chave), alternarLimpo(), alternarPonte() }
  constructor(acoes) {
    this.acoes = acoes;
    this.aberta = false;
    this.el = {
      gear: document.getElementById('gearBtn'),
      gaveta: document.getElementById('gaveta'),
      fechar: document.getElementById('fecharGaveta'),
      nome: document.getElementById('nomeSim'),
      btnFila: document.getElementById('btnSimFila'),
      btnLutar: document.getElementById('btnSimLutar'),
      btnRosa: document.getElementById('btnRosa'),
      btnPular: document.getElementById('btnPularForja'),
      btnPausar: document.getElementById('btnPausar'),
      btnEspCampeao: document.getElementById('btnEspCampeao'),
      btnEspDesafiante: document.getElementById('btnEspDesafiante'),
      btnResetRanking: document.getElementById('btnResetRanking'),
      btnResetTorneio: document.getElementById('btnResetTorneio'),
      chkSfx: document.getElementById('chkSfx'),
      chkVoz: document.getElementById('chkVoz'),
      selVoz: document.getElementById('selVoz'),
      btnTestarVoz: document.getElementById('btnTestarVoz'),
      btnLimpo: document.getElementById('btnModoLimpo'),
      btnPonte: document.getElementById('btnPonte'),
      statusPonte: document.getElementById('statusPonte'),
      ranking: document.getElementById('rankingTop')
    };
    this._binds();
  }

  _nomeAleatorio() {
    const usados = new Set();
    const base = sortearNomeBot([]);
    return `${base}${Math.floor(Math.random() * 90 + 10)}`;
  }

  _nomeDigitado() {
    const v = this.el.nome ? this.el.nome.value.trim().replace(/^@/, '') : '';
    return v || this._nomeAleatorio();
  }

  _binds() {
    const on = (el, fn) => { if (el) el.addEventListener('click', fn); };
    on(this.el.gear, () => this.alternar());
    on(this.el.fechar, () => this.fechar());
    on(this.el.btnFila, () => {
      this.acoes.simularComentario(this._nomeDigitado(), 'FILA');
      if (this.el.nome) this.el.nome.value = '';
    });
    on(this.el.btnLutar, () => {
      this.acoes.simularComentario(this._nomeDigitado(), 'LUTAR');
      if (this.el.nome) this.el.nome.value = '';
    });
    on(this.el.btnRosa, () => {
      const nome = this._nomeDigitado();
      this.acoes.simularRosa(nome);
      if (this.el.nome) this.el.nome.value = '';
    });
    on(this.el.btnPular, () => this.acoes.pularForja());
    on(this.el.btnPausar, () => this.acoes.alternarPausa());
    on(this.el.btnEspCampeao, () => this.acoes.forcarEspecial('campeao'));
    on(this.el.btnEspDesafiante, () => this.acoes.forcarEspecial('desafiante'));
    on(this.el.btnResetRanking, () => {
      if (window.confirm('Apagar o ranking salvo neste navegador?')) this.acoes.resetarRanking();
    });
    on(this.el.btnResetTorneio, () => {
      if (window.confirm('Reiniciar o torneio? O trono volta para a Valquíria do Crepúsculo.')) this.acoes.reiniciarTorneio();
    });
    on(this.el.chkSfx, () => this.acoes.alternarConfig('sfx'));
    on(this.el.chkVoz, () => this.acoes.alternarConfig('voz'));
    if (this.el.selVoz) {
      this.el.selVoz.addEventListener('change', () => this.acoes.escolherVoz(this.el.selVoz.value));
    }
    on(this.el.btnTestarVoz, () => this.acoes.testarVoz());
    on(this.el.btnLimpo, () => this.acoes.alternarLimpo());
    on(this.el.btnPonte, () => this.acoes.alternarPonte());
    if (this.el.nome) {
      this.el.nome.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          this.acoes.simularComentario(this._nomeDigitado(), 'FILA');
          this.el.nome.value = '';
        }
      });
    }
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.aberta) this.fechar();
    });
  }

  abrir() {
    this.aberta = true;
    this.el.gaveta.classList.add('aberta');
    this.el.gaveta.classList.remove('oculto');
  }

  fechar() {
    this.aberta = false;
    this.el.gaveta.classList.remove('aberta');
  }

  alternar() {
    if (this.aberta) this.fechar(); else this.abrir();
  }

  definirPausa(pausado) {
    if (this.el.btnPausar) this.el.btnPausar.textContent = pausado ? '▶ Retomar (Pausar)' : '⏸ Pausar';
  }

  sincronizar(config) {
    if (this.el.chkSfx) this.el.chkSfx.checked = !!config.sfx;
    if (this.el.chkVoz) this.el.chkVoz.checked = !!config.voz;
  }

  // lista: [{ id, nome, lang }] na ordem de preferência; atual: id salvo ('' = automática).
  definirVozes(lista, atual) {
    const sel = this.el.selVoz;
    if (!sel) return;
    const vozes = lista || [];
    while (sel.firstChild) sel.removeChild(sel.firstChild);
    const adicionar = (valor, texto) => {
      const op = document.createElement('option');
      op.value = valor;
      op.textContent = texto;
      sel.appendChild(op);
    };
    adicionar('', vozes.length ? 'Automática (melhor disponível)' : 'Nenhuma voz encontrada neste navegador');
    vozes.forEach((v) => adicionar(v.id, `${v.nome} (${v.lang})`));
    sel.value = vozes.some((v) => v.id === atual) ? atual : '';
  }

  definirLimpo(limpo) {
    if (this.el.btnLimpo) this.el.btnLimpo.textContent = limpo ? '🧹 Mostrar interface' : '🧹 Limpar interface (modo captura)';
  }

  definirStatusPonte(texto, ativa) {
    if (this.el.statusPonte) this.el.statusPonte.textContent = texto;
    if (this.el.btnPonte) {
      this.el.btnPonte.textContent = ativa ? '🔌 Desligar ponte local (8081)' : '🔌 Ligar ponte local (8081)';
    }
  }

  atualizarRanking(top) {
    if (!this.el.ranking) return;
    if (!top || !top.length) {
      this.el.ranking.innerHTML = '<li class="rank-vazio">Nenhuma vitória registrada ainda.</li>';
      return;
    }
    this.el.ranking.innerHTML = top.map((j, i) => `
      <li class="rank-item">
        <span class="rank-pos">${i + 1}º</span>
        <span class="rank-nome">@${j.username}</span>
        <span class="rank-vit">🏆 ${j.vitorias}</span>
        <span class="rank-seq">🔥 ${j.maiorSequencia}</span>
      </li>`).join('');
  }
}
