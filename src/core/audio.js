// Áudio sintetizado com Web Audio API (SFX) e narração com Web Speech API em pt-BR.
// Nenhum arquivo externo. Tudo protegido para nunca gerar erro no console.

class MotorAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.sfxOn = true;
    this.vozOn = true;
    this.ultimaFala = 0;
    this.voz = null;
    this.vozCarregada = false;
    this.vozEscolhida = ''; // voiceURI salvo nas configurações do streamer ('' = automática)
    this.protegida = false; // fala da Forja em andamento: nunca é cancelada por outra fala
    this.vozGravada = true; // usa os arquivos de assets/voz/ quando existem
    this._audioAtual = null; // clipe gravado tocando agora
    this._audioToken = 0; // invalida sequências de clipes antigas ao parar
  }

  // Cria/retoma o contexto apenas após interação do usuário.
  desbloquear() {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.5;
        this.master.connect(this.ctx.destination);
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    } catch (e) {
      this.ctx = null;
    }
  }

  _pronto() {
    return this.sfxOn && this.ctx && this.master;
  }

  _tom({ freq = 440, freqFim = null, tipo = 'sine', dur = 0.15, vol = 0.2, delay = 0 }) {
    if (!this._pronto()) return;
    try {
      const t0 = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = tipo;
      osc.frequency.setValueAtTime(freq, t0);
      if (freqFim !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqFim), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.001, vol), t0 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.03);
    } catch (e) { /* silencioso */ }
  }

  _ruido({ dur = 0.2, vol = 0.2, freq = 1200, q = 0.8, tipo = 'lowpass', delay = 0 }) {
    if (!this._pronto()) return;
    try {
      const t0 = this.ctx.currentTime + delay;
      const taxa = this.ctx.sampleRate;
      const tam = Math.max(1, Math.floor(taxa * dur));
      const buf = this.ctx.createBuffer(1, tam, taxa);
      const dados = buf.getChannelData(0);
      for (let i = 0; i < tam; i += 1) dados[i] = Math.random() * 2 - 1;
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filtro = this.ctx.createBiquadFilter();
      filtro.type = tipo;
      filtro.frequency.value = freq;
      filtro.Q.value = q;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vol, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(filtro);
      filtro.connect(g);
      g.connect(this.master);
      src.start(t0);
      src.stop(t0 + dur + 0.02);
    } catch (e) { /* silencioso */ }
  }

  martelo() {
    this._ruido({ dur: 0.12, vol: 0.4, freq: 900, tipo: 'bandpass', q: 1.2 });
    this._tom({ freq: 160, freqFim: 55, tipo: 'triangle', dur: 0.22, vol: 0.5 });
    this._tom({ freq: 1400, freqFim: 700, tipo: 'square', dur: 0.06, vol: 0.08 });
  }

  tick() {
    this._tom({ freq: 880, freqFim: 1180, tipo: 'square', dur: 0.035, vol: 0.05 });
  }

  revelar() {
    this._tom({ freq: 392, freqFim: 784, tipo: 'sine', dur: 0.25, vol: 0.18 });
    this._tom({ freq: 587, tipo: 'triangle', dur: 0.3, vol: 0.12, delay: 0.08 });
  }

  corte() {
    this._ruido({ dur: 0.14, vol: 0.3, freq: 3600, tipo: 'highpass' });
    this._tom({ freq: 1500, freqFim: 420, tipo: 'sawtooth', dur: 0.12, vol: 0.08 });
  }

  impacto() {
    this._ruido({ dur: 0.16, vol: 0.38, freq: 420, tipo: 'lowpass' });
    this._tom({ freq: 190, freqFim: 48, tipo: 'sine', dur: 0.24, vol: 0.5 });
  }

  critico() {
    this.impacto();
    this._tom({ freq: 1240, freqFim: 620, tipo: 'square', dur: 0.12, vol: 0.1, delay: 0.02 });
  }

  explosao() {
    this._ruido({ dur: 0.75, vol: 0.55, freq: 260, tipo: 'lowpass' });
    this._tom({ freq: 110, freqFim: 28, tipo: 'sine', dur: 0.75, vol: 0.6 });
    this._ruido({ dur: 0.25, vol: 0.25, freq: 1800, tipo: 'bandpass', delay: 0.03 });
  }

  especial() {
    this._tom({ freq: 220, freqFim: 880, tipo: 'sawtooth', dur: 0.55, vol: 0.12 });
    this._tom({ freq: 330, freqFim: 1320, tipo: 'triangle', dur: 0.5, vol: 0.1, delay: 0.1 });
  }

  cura() {
    [523, 659, 784, 1047].forEach((f, i) => this._tom({ freq: f, tipo: 'sine', dur: 0.3, vol: 0.14, delay: i * 0.08 }));
  }

  torcida(forca = 1) {
    this._ruido({ dur: 0.9, vol: 0.11 * forca, freq: 620, tipo: 'bandpass', q: 0.4 });
    this._ruido({ dur: 0.7, vol: 0.06 * forca, freq: 1500, tipo: 'bandpass', q: 0.5, delay: 0.1 });
  }

  vitoria() {
    const notas = [523, 659, 784, 1047, 1319];
    notas.forEach((f, i) => this._tom({ freq: f, tipo: 'triangle', dur: 0.28, vol: 0.16, delay: i * 0.1 }));
    this.torcida(1.4);
  }

  rosa() {
    [988, 1175, 1568].forEach((f, i) => this._tom({ freq: f, tipo: 'sine', dur: 0.22, vol: 0.12, delay: i * 0.07 }));
  }

  // Nomes de vozes conhecidas: locutores (masculinas) e vozes neurais recebem pontos extras.
  _pontuarVoz(v) {
    const id = `${v.name || ''} ${v.voiceURI || ''}`;
    let pontos = 0;
    if (/^pt[-_]BR/i.test(v.lang || '')) pontos += 40;
    else if (/^pt/i.test(v.lang || '')) pontos += 10;
    if (/natural|neural|online|wavenet|studio|premium|enhanced/i.test(id)) pontos += 30;
    if (/daniel|antonio|antônio|ricardo|fernando|felipe|duarte|joaquim|júlio|julio|male|masculin|homem/i.test(id)) pontos += 20;
    if (/maria|francisca|luciana|fernanda|camila|helena|joana|google|espeak|compact/i.test(id)) pontos -= 15;
    if (v.default) pontos += 2;
    return pontos;
  }

  // Todas as vozes do navegador, com as de pt-BR primeiro e as melhores primeiro.
  listarVozes() {
    try {
      if (!('speechSynthesis' in window)) return [];
      const vozes = Array.from(window.speechSynthesis.getVoices() || []);
      const pt = vozes.filter((v) => /^pt/i.test(v.lang || ''));
      const outras = vozes.filter((v) => !/^pt/i.test(v.lang || ''));
      const ordenar = (lista) => lista
        .map((v) => ({ v, p: this._pontuarVoz(v) }))
        .sort((a, b) => b.p - a.p || String(a.v.name).localeCompare(String(b.v.name)))
        .map((x) => x.v);
      return ordenar(pt).concat(ordenar(outras)).map((v) => ({
        id: v.voiceURI || v.name,
        nome: v.name,
        lang: v.lang
      }));
    } catch (e) { return []; }
  }

  _carregarVoz() {
    if (this.vozCarregada) return;
    this.vozCarregada = true;
    try {
      if (!('speechSynthesis' in window)) return;
      const vozes = Array.from(window.speechSynthesis.getVoices() || []);
      if (!vozes.length) { this.vozCarregada = false; return; } // tenta de novo depois
      // 1) Voz escolhida pelo streamer nas configurações.
      if (this.vozEscolhida) {
        const achada = vozes.find((v) => (v.voiceURI || v.name) === this.vozEscolhida || v.name === this.vozEscolhida);
        if (achada) { this.voz = achada; return; }
      }
      // 2) Automática: melhor voz em português pela pontuação (locutor/neural primeiro).
      const pt = vozes.filter((v) => /^pt/i.test(v.lang || ''));
      if (!pt.length) { this.voz = null; return; }
      pt.sort((a, b) => this._pontuarVoz(b) - this._pontuarVoz(a));
      this.voz = pt[0];
    } catch (e) { this.voz = null; }
  }

  // Guarda a escolha do streamer e recarrega a voz. '' volta para a automática.
  definirVoz(id) {
    this.vozEscolhida = String(id || '');
    this.vozCarregada = false;
    this._carregarVoz();
  }

  // Fala curta para o streamer ouvir a voz escolhida.
  testarVoz() {
    this.pararFala();
    this.ultimaFala = 0;
    return this.falar('Olha a fila! Diga FILA ou LUTAR que o martelo cuida do resto.', { forcarTeste: true });
  }

  // ---------- Falas gravadas: assets/voz/<id>.mp3 ----------
  // Carrega um clipe. Resolve com o elemento pronto, ou null se o arquivo não existir.
  _carregarClip(id) {
    return new Promise((resolve) => {
      try {
        if (typeof Audio !== 'function') { resolve(null); return; }
        const el = new Audio();
        let respondido = false;
        const responder = (ok) => {
          if (respondido) return;
          respondido = true;
          el.oncanplaythrough = null;
          el.onerror = null;
          resolve(ok ? el : null);
        };
        el.preload = 'auto';
        el.oncanplaythrough = () => responder(true);
        el.onerror = () => responder(false);
        el.src = `assets/voz/${id}.mp3`;
        el.load();
        setTimeout(() => responder(false), 3000);
      } catch (e) { resolve(null); }
    });
  }

  // Toca os clipes em ordem. Resolve com 'ok', 'faltou' (arquivo não existe) ou 'cancelado'.
  _tocarSequencia(ids) {
    const token = this._audioToken;
    return Promise.all(ids.map((id) => this._carregarClip(id))).then((els) => {
      if (els.some((el) => !el)) return 'faltou';
      let cadeia = Promise.resolve('ok');
      els.forEach((el) => {
        cadeia = cadeia.then((estado) => {
          if (estado !== 'ok') return estado;
          if (token !== this._audioToken) return 'cancelado';
          return new Promise((resolve) => {
            let fim = false;
            const acabar = (r) => {
              if (fim) return;
              fim = true;
              el.onended = null;
              el.onerror = null;
              if (this._audioAtual === el) this._audioAtual = null;
              resolve(r);
            };
            el.onended = () => acabar('ok');
            el.onerror = () => acabar('cancelado');
            try { el.volume = 0.95; } catch (e) { /* silencioso */ }
            this._audioAtual = el;
            try {
              const p = el.play();
              if (p && typeof p.catch === 'function') p.catch(() => acabar('cancelado'));
            } catch (e) { acabar('cancelado'); }
            setTimeout(() => acabar(token !== this._audioToken ? 'cancelado' : 'ok'), 12000);
          });
        });
      });
      return cadeia;
    });
  }

  _pararAudio() {
    this._audioToken += 1;
    const el = this._audioAtual;
    this._audioAtual = null;
    if (!el) return;
    try {
      el.onended = null;
      el.onerror = null;
      el.pause();
      el.removeAttribute('src');
      el.load();
    } catch (e) { /* silencioso */ }
  }

  // Tenta tocar os arquivos gravados. Se faltar algum, usa a voz do navegador com o mesmo texto.
  _falarGravado(ids, texto, opcoes = {}) {
    const { aoTerminar = null, timeoutMs = 0, protegida = false } = opcoes || {};
    return new Promise((resolve) => {
      let finalizado = false;
      const terminar = (falou) => {
        if (finalizado) return;
        finalizado = true;
        if (protegida) this.protegida = false;
        if (typeof aoTerminar === 'function') {
          try { aoTerminar(falou); } catch (e) { /* silencioso */ }
        }
        resolve(falou);
      };
      if (!this.vozOn) { terminar(false); return; }
      if (this.protegida) { terminar(false); return; }
      const agora = Date.now();
      if (!protegida && agora - this.ultimaFala < 900) { terminar(false); return; }
      this.ultimaFala = agora;
      if (protegida) {
        this.protegida = true;
      } else {
        this._pararAudio();
        try { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); } catch (e) { /* silencioso */ }
      }
      this._tocarSequencia(ids).then((estado) => {
        if (estado === 'faltou' && !finalizado) {
          // Sem arquivo gravado: a voz do navegador fala a mesma frase.
          if (protegida) this.protegida = false;
          this.ultimaFala = 0;
          this.falar(texto, { timeoutMs, protegida }).then((falou) => terminar(!!falou));
          return;
        }
        terminar(estado === 'ok');
      });
    });
  }

  // fala(texto, { aoTerminar, timeoutMs, protegida, arquivo, arquivos }) -> Promise<boolean>
  // - protegida: usada na Forja; não chama cancel() e não pode ser interrompida.
  // - arquivo / arquivos: id(s) de clipes em assets/voz/. Sem o arquivo, cai na voz do navegador.
  // - aoTerminar(falou): chamada no onend/onerror ou no timeout de segurança.
  // - Retorna uma Promise que resolve com true (falou) ou false.
  falar(texto, opcoes = {}) {
    const { aoTerminar = null, timeoutMs = 0, protegida = false, arquivo = null, arquivos = null } = opcoes || {};
    const ids = (arquivos && arquivos.length) ? arquivos : (arquivo ? [arquivo] : null);
    if (ids && this.vozGravada) return this._falarGravado(ids, texto, { aoTerminar, timeoutMs, protegida });
    let finalizado = false;
    let relogio = 0;
    let pisoRelogio = 0;
    let resolveFn = null;
    const promessa = new Promise((res) => { resolveFn = res; });
    const terminar = (falou) => {
      if (finalizado) return;
      finalizado = true;
      if (relogio) clearTimeout(relogio);
      if (pisoRelogio) clearTimeout(pisoRelogio);
      if (protegida) this.protegida = false;
      if (typeof aoTerminar === 'function') {
        try { aoTerminar(falou); } catch (e) { /* silencioso */ }
      }
      if (resolveFn) resolveFn(falou);
    };
    if (!this.vozOn || !texto) { terminar(false); return promessa; }
    try {
      if (!('speechSynthesis' in window) || !window.SpeechSynthesisUtterance) { terminar(false); return promessa; }
      // Fala da Forja em andamento: outra fala não pode cortá-la.
      if (this.protegida) { terminar(false); return promessa; }
      const agora = Date.now();
      if (!protegida && agora - this.ultimaFala < 900) { terminar(false); return promessa; }
      this.ultimaFala = agora;
      this._carregarVoz();
      // Limpa o texto para soar mais natural: sem @, sem _ e sem exclamações repetidas.
      const textoStr = String(texto)
        .replace(/@/g, '')
        .replace(/_/g, ' ')
        .replace(/!{2,}/g, '!')
        .replace(/\s+/g, ' ')
        .trim();
      const u = new window.SpeechSynthesisUtterance(textoStr);
      u.lang = 'pt-BR';
      // Voz neural: mantém o tom original. Voz comum: um pouco mais grave e mais lenta, menos robótica.
      const neural = !!(this.voz && /natural|neural|online|wavenet|studio|premium|enhanced/i.test(this.voz.name || ''));
      u.rate = neural ? 1.0 : 0.96;
      u.pitch = neural ? 1.0 : 0.85;
      u.volume = 1.0;
      if (this.voz) u.voice = this.voz;
      // Piso de duração: no Android/Chrome o motor demora para começar e o onend
      // às vezes dispara antes do fim real. Só liberamos a próxima fala depois do piso.
      const inicioReal = Date.now();
      const pisoMs = protegida ? 700 + textoStr.length * 105 : 0;
      const limiteMs = protegida ? Math.max(timeoutMs, pisoMs + 2500) : timeoutMs;
      const acabar = () => {
        if (finalizado) return;
        const decorrido = Date.now() - inicioReal;
        if (pisoMs > 0 && decorrido < pisoMs) {
          if (!pisoRelogio) {
            pisoRelogio = setTimeout(() => { pisoRelogio = 0; terminar(true); }, pisoMs - decorrido);
          }
          return;
        }
        terminar(true);
      };
      u.onend = acabar;
      u.onerror = () => { if (!pisoRelogio) terminar(protegida ? false : true); };
      if (protegida) {
        this.protegida = true;
      } else {
        this._pararAudio();
        window.speechSynthesis.cancel();
      }
      window.speechSynthesis.speak(u);
      if (limiteMs > 0) {
        relogio = setTimeout(() => terminar(true), limiteMs);
      }
    } catch (e) {
      terminar(false);
    }
    return promessa;
  }

  pararFala() {
    this.protegida = false;
    this._pararAudio();
    try {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    } catch (e) { /* silencioso */ }
  }
}

export const audio = new MotorAudio();

// Alguns navegadores carregam as vozes de forma assíncrona.
try {
  if ('speechSynthesis' in window && typeof window.speechSynthesis.addEventListener === 'function') {
    window.speechSynthesis.addEventListener('voiceschanged', () => {
      audio.vozCarregada = false;
      audio._carregarVoz();
    });
  }
} catch (e) { /* silencioso */ }
