// FORJA DO LUTADOR (interface): placa dourada, grade iluminada com as 7 etapas,
// revelação circular "ENTROU NA ARENA" e tabela comparativa CAMPEÃO vs FORJANDO.

import { CATEGORIAS } from '../data/catalog.js';
import {
  sortearEstagio, resultadoParaTexto, montarLutador, fraseCurta, vozCurta
} from '../core/forge.js';

const LINHAS_TABELA = [
  { id: 'raca', rotulo: 'Raça', valor: (f) => f.nome },
  { id: 'tamanho', rotulo: 'Tamanho', valor: (f) => f.tamanho.nome },
  { id: 'estilo', rotulo: 'Estilo', valor: (f) => f.estilo.nome },
  { id: 'poder', rotulo: 'Despertar', valor: (f) => f.poder.nome },
  { id: 'potencial', rotulo: 'Poder', valor: (f) => String(f.poderTotal) },
  { id: 'arma', rotulo: 'Arma', valor: (f) => f.arma.nome },
  { id: 'armadura', rotulo: 'Armadura', valor: (f) => f.armadura.nome },
  { id: 'golpe', rotulo: 'Golpe final', valor: (f) => f.golpe.nome }
];

export class ForgeController {
  constructor({ chars, audio, callbacks = {} }) {
    this.chars = chars;
    this.audio = audio;
    this.cb = callbacks;
    this.el = document.getElementById('forja');
    this.placaQuem = document.getElementById('forjaQuem');
    this.grade = document.getElementById('gradeForja');
    this.revelacao = document.getElementById('revelacao');
    this.revelacaoRetrato = document.getElementById('revelacaoRetrato');
    this.revelacaoNome = document.getElementById('revelacaoNome');
    this.falaEl = document.getElementById('forjaFala');
    this.cmpCampeao = document.getElementById('cmpCampeao');
    this.cmpForjando = document.getElementById('cmpForjando');

    this.sessao = null;
    this.campeao = null;
    this.fase = 'ocioso'; // ocioso | revelacao | giro | pausa | fim
    this.relogio = 0;
    this.tempoEtapa = 0;
    this.duracaoEtapa = 1.3;
    this.acumulador = 0;
    this.candidato = null;
    this.indice = 0;
    this.linhasGrade = [];
    this.falaTerminou = true; // a fala atual da Forja já terminou?
    this.falou = false;       // a voz realmente falou (true) ou só mostrou o texto (false)?
    this.falaFimRelogio = 0;  // relógio da etapa quando a fala terminou (pausa conta a partir daqui)
    this.falaToken = 0;       // invalida callbacks de falas de sessões antigas
  }

  _mostrarEl() {
    this.el.classList.remove('oculto');
  }

  esconder() {
    this.el.classList.add('oculto');
    this.sessao = null;
    this.fase = 'ocioso';
    this.falaTerminou = true;
    this.falaFimRelogio = 0;
    this.falaToken += 1;
  }

  _falar(texto, aoTerminar, arquivos = null) {
    if (!texto) {
      if (typeof aoTerminar === 'function') aoTerminar(false);
      return Promise.resolve(false);
    }
    if (this.falaEl) {
      this.falaEl.textContent = texto;
      this.falaEl.classList.remove('pulsar');
      void this.falaEl.offsetWidth;
      this.falaEl.classList.add('pulsar');
    }
    let resultado = null;
    if (this.cb.onFala) resultado = this.cb.onFala(texto, aoTerminar, arquivos);
    if (resultado && typeof resultado.then === 'function') return resultado;
    if (typeof aoTerminar === 'function') aoTerminar(false);
    return Promise.resolve(false);
  }

  iniciar(sessao, campeao) {
    this.sessao = sessao;
    this.campeao = campeao;
    this.fase = 'revelacao';
    this.relogio = 0;
    this.indice = -1;
    this.candidato = null;
    this.falaTerminou = true;
    this.falou = false;
    this.falaFimRelogio = 0;
    this.falaToken += 1;
    this._mostrarEl();
    this.placaQuem.textContent = `@${sessao.username}`;

    // grade das 7 etapas
    this.grade.innerHTML = '';
    this.linhasGrade = CATEGORIAS.map((cat) => {
      const linha = document.createElement('div');
      linha.className = 'linha-grade';
      linha.innerHTML = `
        <span class="lg-rotulo">${cat.nome}</span>
        <span class="lg-valor"><span class="lg-icone">…</span><span class="lg-texto">???</span></span>
        <span class="lg-selo">🔒</span>`;
      this.grade.appendChild(linha);
      return linha;
    });

    // tabela comparativa
    this._montarTabela();

    // revelação circular dourada
    const provisorio = montarLutador(sessao);
    if (this.chars) this.chars.desenharRetrato(this.revelacaoRetrato, provisorio, 148, 1.12, true);
    this.revelacaoNome.textContent = `@${sessao.username}`;
    this.revelacao.classList.remove('oculto');
    this.revelacao.classList.remove('animar');
    void this.revelacao.offsetWidth;
    this.revelacao.classList.add('animar');
    if (this.audio) this.audio.revelar();
    if (this.falaEl) this.falaEl.textContent = 'A bigorna aguarda o desafiante...';
  }

  _montarTabela() {
    const montarColuna = (container, valores, classe) => {
      container.innerHTML = LINHAS_TABELA.map((l, i) => `
        <div class="cmp-linha ${classe}" data-linha="${l.id}">
          <span class="cmp-rot">${l.rotulo}</span>
          <span class="cmp-val">${valores[i] || '—'}</span>
        </div>`).join('');
    };
    const valoresCampeao = LINHAS_TABELA.map((l) => l.valor(this.campeao));
    montarColuna(this.cmpCampeao, valoresCampeao, 'campeao');
    montarColuna(this.cmpForjando, LINHAS_TABELA.map(() => '—'), 'forjando');
  }

  _valorDoCandidato(estagioId, resultado) {
    if (estagioId === 'raca') return resultadoParaTexto('raca', resultado).nome;
    if (resultado && resultado.a) return resultado.a.nome;
    return '—';
  }

  _atualizarLinhaTabela(estagioId, texto, ativo = false) {
    const linha = this.cmpForjando.querySelector(`[data-linha="${estagioId}"]`);
    if (!linha) return;
    const val = linha.querySelector('.cmp-val');
    val.textContent = texto;
    linha.classList.toggle('ativo', ativo);
    if (!ativo && texto !== '—') linha.classList.add('travada');
  }

  _atualizarPotencial() {
    const sessao = this.sessao;
    if (!sessao) return;
    const fechado = !!sessao.bloqueados.golpe;
    const f = montarLutador(sessao);
    this._atualizarLinhaTabela('potencial', fechado ? String(f.poderTotal) : '—', false);
  }

  // ---------- atualização por tempo (chamada pelo loop principal) ----------
  atualizar(dt) {
    if (!this.sessao || this.fase === 'ocioso' || this.fase === 'fim') return;
    this.relogio += dt;

    if (this.fase === 'revelacao') {
      if (this.relogio >= 1.6) {
        this.revelacao.classList.add('oculto');
        this._proximaEtapa();
      }
      return;
    }

    if (this.fase === 'pausa') {
      // Avança só depois que a Promise da fala resolve e a pausa mínima conta a partir do fim.
      // A pausa maior dá folga para o motor de voz do Android terminar de soar o último som.
      const pausaMin = this.falou ? 0.45 : 0.95;
      const desdeFim = this.falaTerminou ? this.relogio - this.falaFimRelogio : -1;
      const pronto = (this.falaTerminou && desdeFim >= pausaMin) || this.relogio >= 12;
      if (pronto) {
        if (this.indice + 1 >= CATEGORIAS.length) {
          this._finalizar();
        } else {
          this._proximaEtapa();
        }
      }
      return;
    }

    if (this.fase === 'giro') {
      const cat = CATEGORIAS[this.indice];
      if (!cat) return;
      this.tempoEtapa += dt;
      this.acumulador += dt;
      const prog = Math.min(1, this.tempoEtapa / this.duracaoEtapa);
      const intervalo = 0.055 + Math.pow(prog, 2.0) * 0.2;
      if (this.acumulador >= intervalo) {
        this.acumulador = 0;
        this.candidato = sortearEstagio(cat.id);
        this._pintarPrevia(cat, this.candidato);
        if (this.audio && Math.random() < 0.75) this.audio.tick();
        if (this.cb.onPrevia) this.cb.onPrevia(cat.id, this.candidato);
      }
      if (this.tempoEtapa >= this.duracaoEtapa) {
        this._travarEtapa(cat);
      }
    }
  }

  _pintarPrevia(cat, candidato) {
    const linha = this.linhasGrade[this.indice];
    if (!linha) return;
    const info = resultadoParaTexto(cat.id, candidato);
    const icone = linha.querySelector('.lg-icone');
    const texto = linha.querySelector('.lg-texto');
    icone.textContent = info.icone;
    texto.textContent = info.nome;
    linha.classList.add('girando');
    linha.classList.remove('travada');
  }

  _proximaEtapa() {
    this.indice += 1;
    const cat = CATEGORIAS[this.indice];
    if (!cat) { this._finalizar(); return; }
    this.fase = 'giro';
    this.relogio = 0;
    this.tempoEtapa = 0;
    this.acumulador = 0;
    this.duracaoEtapa = 1.05 + Math.random() * 0.4;
    this.candidato = null;
    this.linhasGrade.forEach((l, i) => {
      l.classList.toggle('ativa', i === this.indice);
    });
    const linha = this.linhasGrade[this.indice];
    linha.classList.add('ativa');
  }

  _travarEtapa(cat) {
    const sessao = this.sessao;
    let resultado = this.candidato || sortearEstagio(cat.id);
    // Se o candidato atual já tem a raça correta, mantém; senão sorteia agora.
    if (cat.id === 'raca' && !resultado) resultado = sortearEstagio('raca');
    sessao.bloqueados[cat.id] = resultado;

    const linha = this.linhasGrade[this.indice];
    const info = resultadoParaTexto(cat.id, resultado);
    linha.classList.remove('girando', 'ativa');
    linha.classList.add('travada', 'brilho');
    linha.querySelector('.lg-icone').textContent = info.icone;
    linha.querySelector('.lg-texto').textContent = info.nome;
    linha.querySelector('.lg-selo').textContent = '✓';

    // tabela comparativa
    this._atualizarLinhaTabela(cat.id, info.nome, false);
    if (cat.id === 'golpe') this._atualizarPotencial();

    // frase curta do narrador (1 frase por item) + clipes gravados do banco de palavras
    const frase = fraseCurta(cat.id, resultado);
    const voz = vozCurta(cat.id, resultado);

    if (this.audio) this.audio.martelo();
    if (this.cb.onTravar) this.cb.onTravar(cat.id, resultado);

    this.fase = 'pausa';
    this.relogio = 0;
    this.falaTerminou = false;
    this.falou = false;
    this.falaFimRelogio = 0;
    this.falaToken += 1;
    const token = this.falaToken;
    const concluir = (falou) => {
      if (token !== this.falaToken || this.falaTerminou) return;
      this.falaTerminou = true;
      this.falou = !!falou;
      this.falaFimRelogio = this.relogio;
    };
    const p = this._falar(frase, concluir, voz);
    // Aguarda explicitamente a Promise do fim da fala (utterance.onend), não só o callback.
    this.falaPromise = Promise.resolve(p).then((falou) => concluir(falou), () => concluir(false));
  }

  _finalizar() {
    this.sessao.concluido = true;
    this.fase = 'fim';
    const sessao = this.sessao;
    const lutador = montarLutador(sessao);
    if (this.cb.onCompleto) this.cb.onCompleto(sessao, lutador);
  }

  // Pular Forja (testes rápidos): trava todas as etapas restantes de uma vez.
  pular() {
    if (!this.sessao || this.fase === 'ocioso' || this.fase === 'fim') return;
    const sessao = this.sessao;
    this.relogio = 0;
    this.falaTerminou = true;
    this.falou = false;
    this.falaFimRelogio = 0;
    this.falaToken += 1;
    if (this.audio && typeof this.audio.pararFala === 'function') this.audio.pararFala();
    this.revelacao.classList.add('oculto');
    for (let i = 0; i < CATEGORIAS.length; i += 1) {
      const cat = CATEGORIAS[i];
      if (sessao.bloqueados[cat.id]) continue;
      const resultado = sortearEstagio(cat.id);
      sessao.bloqueados[cat.id] = resultado;
      const linha = this.linhasGrade[i];
      const info = resultadoParaTexto(cat.id, resultado);
      if (linha) {
        linha.classList.remove('girando', 'ativa', 'brilho');
        linha.classList.add('travada');
        linha.querySelector('.lg-icone').textContent = info.icone;
        linha.querySelector('.lg-texto').textContent = info.nome;
        linha.querySelector('.lg-selo').textContent = '✓';
      }
      this._atualizarLinhaTabela(cat.id, info.nome, false);
      if (cat.id === 'golpe') this._atualizarPotencial();
    }
    this.linhasGrade.forEach((l) => l.classList.remove('ativa'));
    this._finalizar();
  }
}
