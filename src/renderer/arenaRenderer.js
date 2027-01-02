// Cenário 2.5D em camadas: CAMPOS DE BATALHA (pátio de castelo) e FORJA DO LUTADOR (bigorna).
// Inclui parallaxe, tochas animadas, brasas, poeira, plateia reagindo e transição suave entre cenas.

const LARG = 540;
const ALT = 960;
const HORIZONTE = 432;

function pseudo(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}
function hexA(hex, a) {
  const h = String(hex || '#fff').replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  if (Number.isNaN(n)) return `rgba(255,255,255,${a})`;
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

export class ArenaRenderer {
  constructor() {
    this.modo = 'batalha';
    this.modoAnterior = 'batalha';
    this.transicao = 1; // 0 -> 1
    this.tempo = 0;
    this.excitacao = 0;
    this.brasas = [];
    this.poeira = [];
    this.faiscasForja = [];
    this.motes = [];
    this.nevoa = [];
    this._tempoBrasa = 0;
    this._criarPlateia();
    this._criarParticulas();
    this._criarPedras();
  }

  _criarPlateia() {
    this.plateia = [];
    for (let lado = 0; lado < 2; lado += 1) {
      for (let fila = 0; fila < 3; fila += 1) {
        const qtd = 7;
        for (let i = 0; i < qtd; i += 1) {
          const baseX = lado === 0 ? 30 + i * 24 : 510 - i * 24;
          const x = baseX + (fila % 2) * 9 + (pseudo(lado * 100 + fila * 10 + i) - 0.5) * 6;
          const y = 356 - fila * 22 + (pseudo(i * 7 + fila * 13 + lado) - 0.5) * 4;
          this.plateia.push({
            x, y, esc: 0.8 + pseudo(i + fila * 3 + lado) * 0.35,
            fase: pseudo(i * 3.1 + fila * 5.7 + lado) * 6.28, lado
          });
        }
      }
    }
  }

  _criarParticulas() {
    const fontes = [
      { x: 132, y: 322, raio: 24, forca: 0.5 },  // tocha do muro esquerda
      { x: 408, y: 322, raio: 24, forca: 0.5 },  // tocha do muro direita
      { x: 46, y: 590, raio: 16, forca: 0.8 },   // tocha de primeiro plano esquerda
      { x: 494, y: 590, raio: 16, forca: 0.8 }   // tocha de primeiro plano direita
    ];
    this.fontes = fontes;
    for (let i = 0; i < 34; i += 1) {
      this.brasas.push(this._novaBrasa(true));
    }
    for (let i = 0; i < 22; i += 1) {
      this.poeira.push({
        x: pseudo(i * 2.7) * LARG,
        y: 300 + pseudo(i * 5.3) * 600,
        vx: (pseudo(i * 9.1) - 0.5) * 10,
        vy: -4 - pseudo(i * 4.4) * 8,
        r: 1 + pseudo(i * 6.6) * 1.6,
        fase: pseudo(i) * 6.28
      });
    }
    for (let i = 0; i < 26; i += 1) {
      this.faiscasForja.push(this._novaFaisca(true));
    }
    // Partículas de energia neon que sobem devagar pelo palco
    const coresMote = ['#ffb454', '#c084fc', '#7dd3fc', '#ffd27a'];
    for (let i = 0; i < 30; i += 1) {
      this.motes.push({
        x: pseudo(i * 3.7 + 1.3) * LARG,
        y: 140 + pseudo(i * 7.1 + 2.9) * 680,
        vy: -7 - pseudo(i * 4.9) * 15,
        ampl: 6 + pseudo(i * 8.3) * 16,
        r: 1.2 + pseudo(i * 5.5) * 2,
        velT: 1.2 + pseudo(i * 2.3) * 2.2,
        fase: pseudo(i * 6.1) * 6.28,
        cor: coresMote[i % coresMote.length]
      });
    }
    // Bancos de névoa baixa que cruzam o piso
    for (let i = 0; i < 5; i += 1) {
      const w = 230 + pseudo(i * 3.3 + 5) * 150;
      this.nevoa.push({
        x: pseudo(i * 9.7 + 4) * (LARG + w * 2) - w,
        y: 560 + i * 34 + pseudo(i * 2.1) * 20,
        w,
        h: 46 + pseudo(i * 4.7) * 26,
        vel: 6 + pseudo(i * 6.9) * 10,
        fase: pseudo(i * 1.9) * 6.28
      });
    }
  }

  _novaBrasa(inicial = false) {
    const f = this.fontes[Math.floor(Math.random() * this.fontes.length)];
    return {
      x: f.x + (Math.random() - 0.5) * f.raio * 2,
      y: f.y - Math.random() * 18,
      vx: (Math.random() - 0.5) * 16 * f.forca,
      vy: -22 - Math.random() * 36 * f.forca,
      r: 1 + Math.random() * 2.2,
      vida: 0,
      dur: 1.6 + Math.random() * 2.6,
      fase: Math.random() * 6.28,
      inicial
    };
  }

  _novaFaisca(inicial = false) {
    return {
      x: 270 + (Math.random() - 0.5) * 150,
      y: 560 + (Math.random() - 0.5) * 30,
      vx: (Math.random() - 0.5) * 40,
      vy: -50 - Math.random() * 90,
      r: 1 + Math.random() * 2,
      vida: 0,
      dur: 0.8 + Math.random() * 1.2,
      cor: Math.random() < 0.45 ? '#c084fc' : '#ffb454',
      inicial
    };
  }

  _criarPedras() {
    // Paralelepípedos do pátio em perspectiva (posições determinísticas).
    this.pedras = [];
    const linhas = 13;
    for (let r = 0; r < linhas; r += 1) {
      const t = r / (linhas - 1);
      const y = HORIZONTE + Math.pow(t, 1.75) * 540;
      const alt = 14 + t * 46;
      const larg = 44 + t * 66;
      const desloc = (r % 2) * larg * 0.5;
      const qtd = Math.ceil((LARG + 120) / larg) + 1;
      for (let i = -1; i < qtd; i += 1) {
        const x = i * larg - desloc - 30 + (pseudo(r * 17 + i * 3.3) - 0.5) * 10;
        const tom = pseudo(r * 31.7 + i * 7.3);
        this.pedras.push({
          x, y: y + (pseudo(r * 5 + i * 9) - 0.5) * 5,
          w: larg - 5 - pseudo(r + i) * 4,
          h: alt - 4 - pseudo(r * 2 + i) * 3,
          tom, r
        });
      }
    }
  }

  // ---------- câmera (zoom / shake / foco) ----------
  aplicarCamera(ctx, cam) {
    const zoom = cam && cam.zoom ? cam.zoom : 1;
    const panX = (cam && cam.panX) || 0;
    const panY = (cam && cam.panY) || 0;
    let sx = 0;
    let sy = 0;
    if (cam && cam.shake > 0.01) {
      const f = cam.shake;
      sx = (Math.random() - 0.5) * 2 * f;
      sy = (Math.random() - 0.5) * 2 * f * 0.8;
    }
    ctx.translate(LARG / 2 + panX * zoom + sx, ALT / 2 + panY * zoom + sy);
    ctx.scale(zoom, zoom);
    ctx.translate(-LARG / 2, -ALT / 2);
  }

  definirModo(modo) {
    if (modo === this.modo) return;
    this.modoAnterior = this.modo;
    this.modo = modo;
    this.transicao = 0;
  }

  incentivar(forca = 1) {
    this.excitacao = Math.min(1.5, this.excitacao + forca);
  }

  atualizar(dt, estado = {}) {
    this.tempo += dt;
    if (this.transicao < 1) this.transicao = Math.min(1, this.transicao + dt / 0.95);
    this.excitacao = Math.max(0, this.excitacao - dt * 1.1);

    // Brasas
    this._tempoBrasa += dt;
    this.brasas.forEach((b, i) => {
      b.vida += dt;
      b.x += (b.vx + Math.sin(this.tempo * 2 + b.fase) * 10) * dt;
      b.y += b.vy * dt;
      if (b.vida > b.dur) this.brasas[i] = this._novaBrasa(false);
    });
    // Poeira
    this.poeira.forEach((p) => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.y < 280) { p.y = 900; p.x = Math.random() * LARG; }
      if (p.x < -10) p.x = LARG + 10;
      if (p.x > LARG + 10) p.x = -10;
    });
    // Faíscas da forja
    this.faiscasForja.forEach((f, i) => {
      f.vida += dt;
      f.x += (f.vx + Math.sin(this.tempo * 5 + f.vida * 9) * 18) * dt;
      f.y += f.vy * dt;
      f.vy += 30 * dt;
      if (f.vida > f.dur) this.faiscasForja[i] = this._novaFaisca(false);
    });

    // Motes de energia
    this.motes.forEach((m) => {
      m.y += m.vy * dt;
      if (m.y < 110) { m.y = 830; m.x = Math.random() * LARG; }
    });
    // Névoa baixa
    this.nevoa.forEach((n) => {
      n.x += n.vel * dt;
      if (n.x > LARG + n.w) n.x = -n.w;
    });

    if (estado.modo === 'forja' || this.modo === 'forja') {
      // mantém as faíscas vivas também na forja
    }
  }

  // Raios frios de lua descendo do alto à esquerda (camada de fundo).
  _desenharRaios(ctx, t) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.translate(80, 70);
    for (let i = 0; i < 4; i += 1) {
      const ang = 0.42 + i * 0.17 + Math.sin(t * 0.3 + i * 1.3) * 0.025;
      const pulso = 0.55 + 0.45 * Math.sin(t * 0.9 + i * 1.7);
      const comp = 560 + i * 40;
      const larg = 26 + i * 12;
      const g = ctx.createLinearGradient(30, 0, comp, 0);
      g.addColorStop(0, `rgba(170,195,255,${0.11 * pulso})`);
      g.addColorStop(0.55, `rgba(140,165,235,${0.05 * pulso})`);
      g.addColorStop(1, 'rgba(120,140,220,0)');
      ctx.save();
      ctx.rotate(ang);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(30, -5);
      ctx.lineTo(comp, -larg * 2);
      ctx.lineTo(comp, larg * 2);
      ctx.lineTo(30, 5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  _desenharMotes(ctx) {
    const t = this.tempo;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    this.motes.forEach((m) => {
      const x = m.x + Math.sin(t * 0.7 + m.fase) * m.ampl;
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * m.velT + m.fase));
      // halo suave
      ctx.fillStyle = hexA(m.cor, 0.14 * tw);
      ctx.beginPath();
      ctx.arc(x, m.y, m.r * 4.5, 0, Math.PI * 2);
      ctx.fill();
      // núcleo
      ctx.fillStyle = hexA(m.cor, 0.75 * tw);
      ctx.beginPath();
      ctx.arc(x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  _desenharNevoa(ctx, mult = 1) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    this.nevoa.forEach((n) => {
      const resp = 0.85 + 0.15 * Math.sin(this.tempo * 0.5 + n.fase);
      ctx.save();
      ctx.translate(n.x, n.y);
      ctx.scale(1, n.h / n.w);
      const g = ctx.createRadialGradient(0, 0, 4, 0, 0, n.w);
      g.addColorStop(0, `rgba(170,140,225,${0.14 * mult * resp})`);
      g.addColorStop(0.45, `rgba(125,110,195,${0.075 * mult * resp})`);
      g.addColorStop(1, 'rgba(90,85,165,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, n.w, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
    ctx.restore();
  }

  // ---------- desenho ----------
  desenharFundo(ctx, estado = {}) {
    ctx.save();
    if (this.transicao >= 1) {
      if (this.modo === 'forja') this._desenharForja(ctx, estado);
      else this._desenharBatalha(ctx, estado);
    } else {
      const t = this.transicao;
      const suave = t * t * (3 - 2 * t);
      if (this.modo === 'forja') {
        // batalha sai para a esquerda, forja entra pela direita
        ctx.save();
        ctx.globalAlpha = 1 - suave * 0.85;
        ctx.translate(-suave * 90, 0);
        this._desenharBatalha(ctx, estado);
        ctx.restore();
        ctx.save();
        ctx.globalAlpha = Math.min(1, suave + 0.05);
        ctx.translate((1 - suave) * 160, 0);
        this._desenharForja(ctx, estado);
        ctx.restore();
      } else {
        ctx.save();
        ctx.globalAlpha = 1 - suave * 0.85;
        ctx.translate(suave * 90, 0);
        this._desenharForja(ctx, estado);
        ctx.restore();
        ctx.save();
        ctx.globalAlpha = Math.min(1, suave + 0.05);
        ctx.translate(-(1 - suave) * 160, 0);
        this._desenharBatalha(ctx, estado);
        ctx.restore();
      }
    }
    ctx.restore();
  }

  desenharFrente(ctx, estado = {}) {
    const modo = this.transicao >= 0.5 ? this.modo : this.modoAnterior;
    // Poeira iluminada (primeiro plano atmosférico)
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    this.poeira.forEach((p) => {
      const alfa = 0.12 + 0.1 * Math.sin(this.tempo * 1.3 + p.fase);
      ctx.fillStyle = `rgba(255,214,150,${Math.max(0.02, alfa)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    });
    // Brasas
    this.brasas.forEach((b) => {
      const f = b.vida / b.dur;
      const alfa = (1 - f) * 0.9;
      const cor = f < 0.4 ? '#ffe08a' : (f < 0.75 ? '#ff9a3c' : '#ff5a1f');
      ctx.fillStyle = hexA(cor, alfa);
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r * (1 - f * 0.5), 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();

    if (modo === 'batalha') {
      // tochas de primeiro plano (laterais)
      this._desenharTochaPrimeiroPlano(ctx, 46, 592, 1.0, 0.4);
      this._desenharTochaPrimeiroPlano(ctx, 494, 592, 1.0, 2.1);
    } else {
      // na forja as tochas ficam mais para fora para não cobrir os lutadores
      this._desenharTochaPrimeiroPlano(ctx, 12, 600, 0.72, 0.4);
      this._desenharTochaPrimeiroPlano(ctx, 528, 600, 0.72, 2.1);
    }

    // Vinheta escura nas bordas
    const vin = ctx.createRadialGradient(LARG / 2, ALT * 0.46, 200, LARG / 2, ALT * 0.5, 620);
    vin.addColorStop(0, 'rgba(0,0,0,0)');
    vin.addColorStop(0.72, 'rgba(6,4,12,0.32)');
    vin.addColorStop(1, 'rgba(4,2,10,0.82)');
    ctx.fillStyle = vin;
    ctx.fillRect(-300, -200, LARG + 600, ALT + 500);
  }

  _desenharBatalha(ctx, estado) {
    const t = this.tempo;
    // Parallaxe suave do fundo com a câmera
    const cam = estado.camera || { panX: 0, zoom: 1 };
    const px = (cam.panX || 0) * 0.06 * (cam.zoom || 1);

    // Céu / parede ao fundo
    const ceu = ctx.createLinearGradient(0, 0, 0, 470);
    ceu.addColorStop(0, '#120b1e');
    ceu.addColorStop(0.35, '#2a1830');
    ceu.addColorStop(0.72, '#4d2631');
    ceu.addColorStop(1, '#6b3a2f');
    ctx.fillStyle = ceu;
    ctx.fillRect(-200, -200, LARG + 400, 700);

    // Lua / brilho frio no alto
    const lua = ctx.createRadialGradient(80, 70, 4, 80, 70, 150);
    lua.addColorStop(0, 'rgba(180,200,255,0.35)');
    lua.addColorStop(1, 'rgba(180,200,255,0)');
    ctx.fillStyle = lua;
    ctx.fillRect(-100, -50, 400, 300);
    ctx.fillStyle = 'rgba(214,224,255,0.55)';
    ctx.beginPath();
    ctx.arc(80, 70, 26, 0, Math.PI * 2);
    ctx.fill();

    // raios de lua
    this._desenharRaios(ctx, t);

    ctx.save();
    ctx.translate(px, 0);

    // Muralha do castelo com ameias
    ctx.fillStyle = '#33222f';
    ctx.fillRect(-80, 138, LARG + 160, 300);
    const gradMuralha = ctx.createLinearGradient(0, 130, 0, 440);
    gradMuralha.addColorStop(0, 'rgba(90,62,80,0.55)');
    gradMuralha.addColorStop(1, 'rgba(20,12,24,0.7)');
    ctx.fillStyle = gradMuralha;
    ctx.fillRect(-80, 138, LARG + 160, 300);
    // ameias
    for (let x = -80; x < LARG + 80; x += 34) {
      ctx.fillStyle = '#2a1b28';
      ctx.fillRect(x, 116, 20, 26);
      ctx.fillStyle = 'rgba(120,84,100,0.35)';
      ctx.fillRect(x, 116, 20, 5);
    }
    // tijolos sutis
    ctx.strokeStyle = 'rgba(12,8,18,0.35)';
    ctx.lineWidth = 1.4;
    for (let y = 160; y < 440; y += 26) {
      ctx.beginPath();
      ctx.moveTo(-80, y);
      ctx.lineTo(LARG + 80, y);
      ctx.stroke();
      const desloc = ((y / 26) % 2) * 30;
      for (let x = -80 + desloc; x < LARG + 80; x += 60) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 26);
        ctx.stroke();
      }
    }

    // Torres laterais com ameias
    [-1, 1].forEach((lado) => {
      const bx = lado === 0 ? -40 : LARG - 56;
      const tx = lado === 0 ? -40 : LARG - 56;
      ctx.fillStyle = '#2b1c29';
      ctx.fillRect(tx, 60, 96, 380);
      ctx.fillStyle = 'rgba(110,76,96,0.28)';
      ctx.fillRect(tx, 60, 96, 14);
      for (let i = 0; i < 4; i += 1) {
        ctx.fillStyle = '#241624';
        ctx.fillRect(tx + i * 26, 40, 16, 22);
      }
      // janela em arco iluminada
      ctx.fillStyle = 'rgba(255,170,80,0.65)';
      ctx.beginPath();
      ctx.moveTo(bx + 40, 190);
      ctx.lineTo(bx + 56, 190);
      ctx.lineTo(bx + 56, 236);
      ctx.lineTo(bx + 40, 236);
      ctx.closePath();
      ctx.fill();
      const jl = ctx.createRadialGradient(bx + 48, 212, 2, bx + 48, 212, 60);
      jl.addColorStop(0, 'rgba(255,170,80,0.35)');
      jl.addColorStop(1, 'rgba(255,170,80,0)');
      ctx.fillStyle = jl;
      ctx.fillRect(bx - 10, 152, 120, 120);
    });

    // Arquibancada + plateia (dos dois lados do portão)
    this._desenharTorcida(ctx, px);

    // Estandartes: azul-royal à esquerda, vermelho-carmesim à direita
    this._desenharEstandarte(ctx, 76, 108, 'azul', t);
    this._desenharEstandarte(ctx, LARG - 76, 108, 'vermelho', t);

    // Portão de ferro arqueado central
    this._desenharPortao(ctx, 270, 438, t);

    // Tochas do muro (atrás dos lutadores)
    this._desenharTochaMuro(ctx, 136, 318, 0.62, t, 0.2);
    this._desenharTochaMuro(ctx, 404, 318, 0.62, t, 2.4);

    // partículas de energia no ar
    this._desenharMotes(ctx);

    ctx.restore();

    // Piso em perspectiva (não desloca com a parallaxe do fundo, só um pouco)
    this._desenharPiso(ctx, px, t);
    // Anéis de energia dos pedestais
    this._desenharPedenstal(ctx, 150, 642, '#4f8dff', t, 0);
    this._desenharPedenstal(ctx, 390, 642, '#ff4d5a', t, 1.7);
  }

  _desenharTorcida(ctx, px) {
    const t = this.tempo;
    const ex = this.excitacao;
    // estrutura de madeira das arquibancadas
    ctx.fillStyle = '#231723';
    ctx.fillRect(8, 386, 168, 54);
    ctx.fillRect(LARG - 176, 386, 168, 54);
    ctx.fillStyle = 'rgba(120,80,60,0.4)';
    ctx.fillRect(8, 386, 168, 6);
    ctx.fillRect(LARG - 176, 386, 168, 6);
    ctx.fillStyle = 'rgba(10,6,14,0.55)';
    for (let i = 0; i < 3; i += 1) {
      ctx.fillRect(8, 342 + i * 22, 168, 3);
      ctx.fillRect(LARG - 176, 342 + i * 22, 168, 3);
    }
    // silhuetas da plateia
    this.plateia.forEach((p) => {
      const salto = Math.abs(Math.sin(t * (5 + ex * 5) + p.fase)) * (3 + ex * 15) * p.esc;
      const bal = Math.sin(t * 1.5 + p.fase) * 1.2;
      const x = p.x + bal + px * 0.5;
      const y = p.y - salto;
      // braços levantados quando a plateia está animada
      if (ex > 0.25) {
        ctx.strokeStyle = '#1d1322';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x - 7 * p.esc, y + 2);
        ctx.lineTo(x - 12 * p.esc, y - 13 * p.esc - salto * 0.4);
        ctx.moveTo(x + 7 * p.esc, y + 2);
        ctx.lineTo(x + 12 * p.esc, y - 13 * p.esc - salto * 0.4);
        ctx.stroke();
      }
      // ombros
      ctx.fillStyle = '#1b1220';
      ctx.beginPath();
      ctx.ellipse(x, y + 12 * p.esc, 13 * p.esc, 12 * p.esc, 0, Math.PI, Math.PI * 2);
      ctx.fill();
      // cabeça
      ctx.beginPath();
      ctx.arc(x, y - 6 * p.esc, 8 * p.esc, 0, Math.PI * 2);
      ctx.fill();
      // contorno quente vindo das tochas
      ctx.fillStyle = 'rgba(255,150,80,0.18)';
      ctx.beginPath();
      ctx.arc(x - 3 * p.esc, y - 8 * p.esc, 4 * p.esc, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  _desenharEstandarte(ctx, x, y, tipo, t) {
    const azul = tipo === 'azul';
    const c0 = azul ? '#3f7bff' : '#e03a4a';
    const c1 = azul ? '#12307a' : '#7a1020';
    const c2 = azul ? '#0a1c4d' : '#4a0a16';
    const onda = Math.sin(t * 1.8 + (azul ? 0 : 1.4)) * 6;
    ctx.save();
    ctx.translate(x, y);
    // haste
    ctx.fillStyle = '#c9a24a';
    ctx.fillRect(-3, -22, 6, 300);
    ctx.beginPath();
    ctx.arc(0, -26, 8, 0, Math.PI * 2);
    ctx.fill();
    // pano
    const g = ctx.createLinearGradient(0, 0, 0, 210);
    g.addColorStop(0, c0);
    g.addColorStop(0.55, c1);
    g.addColorStop(1, c2);
    ctx.beginPath();
    ctx.moveTo(-34, 0);
    ctx.lineTo(34, 0);
    ctx.lineTo(34, 178 + onda);
    ctx.lineTo(17, 166 + onda * 0.6);
    ctx.lineTo(0, 190 + onda);
    ctx.lineTo(-17, 166 + onda * 0.6);
    ctx.lineTo(-34, 178 + onda);
    ctx.closePath();
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = '#e8c15c';
    ctx.lineWidth = 3;
    ctx.stroke();
    // Dois vincos de tecido
    const vinco = ctx.createLinearGradient(-34, 0, 34, 0);
    vinco.addColorStop(0, 'rgba(0,0,0,0.35)');
    vinco.addColorStop(0.25, 'rgba(255,255,255,0.16)');
    vinco.addColorStop(0.5, 'rgba(0,0,0,0.2)');
    vinco.addColorStop(0.75, 'rgba(255,255,255,0.12)');
    vinco.addColorStop(1, 'rgba(0,0,0,0.35)');
    ctx.fillStyle = vinco;
    ctx.beginPath();
    ctx.moveTo(-34, 0);
    ctx.lineTo(34, 0);
    ctx.lineTo(34, 178 + onda);
    ctx.lineTo(17, 166 + onda * 0.6);
    ctx.lineTo(0, 190 + onda);
    ctx.lineTo(-17, 166 + onda * 0.6);
    ctx.lineTo(-34, 178 + onda);
    ctx.closePath();
    ctx.fill();
    // emblema: escudo com coroa / espada
    ctx.fillStyle = '#f3d77a';
    ctx.beginPath();
    ctx.moveTo(0, 44);
    ctx.lineTo(22, 54);
    ctx.quadraticCurveTo(22, 92, 0, 106);
    ctx.quadraticCurveTo(-22, 92, -22, 54);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = azul ? '#153a8f' : '#8f1225';
    ctx.beginPath();
    ctx.moveTo(0, 54);
    ctx.lineTo(15, 60);
    ctx.quadraticCurveTo(15, 86, 0, 96);
    ctx.quadraticCurveTo(-15, 86, -15, 60);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f3d77a';
    // coroa
    ctx.beginPath();
    ctx.moveTo(-9, 70);
    ctx.lineTo(-9, 62);
    ctx.lineTo(-4, 66);
    ctx.lineTo(0, 58);
    ctx.lineTo(4, 66);
    ctx.lineTo(9, 62);
    ctx.lineTo(9, 70);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  _desenharPortao(ctx, cx, baseY, t) {
    const meia = 88;
    const topoArco = 246;
    const raio = meia;
    // moldura de pedra
    ctx.fillStyle = '#4a3340';
    ctx.beginPath();
    ctx.moveTo(cx - meia - 20, baseY);
    ctx.lineTo(cx - meia - 20, topoArco + 10);
    ctx.arc(cx, topoArco + 10, raio + 20, Math.PI, 0);
    ctx.lineTo(cx + meia + 20, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(14,8,18,0.7)';
    ctx.lineWidth = 3;
    ctx.stroke();
    // pedras da moldura (faixas radiais)
    ctx.strokeStyle = 'rgba(20,12,22,0.45)';
    ctx.lineWidth = 2;
    for (let a = 0; a <= 8; a += 1) {
      const ang = Math.PI + (a / 8) * Math.PI;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * (raio + 2), topoArco + 10 + Math.sin(ang) * (raio + 2));
      ctx.lineTo(cx + Math.cos(ang) * (raio + 20), topoArco + 10 + Math.sin(ang) * (raio + 20));
      ctx.stroke();
    }

    // vão do portão (com brilho quente vindo de dentro)
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx - meia, baseY);
    ctx.lineTo(cx - meia, topoArco + 10);
    ctx.arc(cx, topoArco + 10, raio, Math.PI, 0);
    ctx.lineTo(cx + meia, baseY);
    ctx.closePath();
    ctx.clip();
    const dentro = ctx.createRadialGradient(cx, baseY - 60, 10, cx, baseY - 100, 190);
    dentro.addColorStop(0, '#ffb057');
    dentro.addColorStop(0.35, '#b3502a');
    dentro.addColorStop(0.75, '#4a1d1c');
    dentro.addColorStop(1, '#140a12');
    ctx.fillStyle = dentro;
    ctx.fillRect(cx - meia, topoArco - 10, meia * 2, baseY - topoArco + 20);
    // corredor interno em perspectiva
    ctx.strokeStyle = 'rgba(20,10,10,0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 64, baseY);
    ctx.lineTo(cx - 30, baseY - 90);
    ctx.moveTo(cx + 64, baseY);
    ctx.lineTo(cx + 30, baseY - 90);
    ctx.moveTo(cx - 30, baseY - 90);
    ctx.arc(cx, baseY - 90, 30, Math.PI, 0);
    ctx.stroke();

    // grades de ferro (portcullis)
    ctx.strokeStyle = '#17141d';
    ctx.lineWidth = 7;
    for (let i = -3; i <= 3; i += 1) {
      const x = cx + i * 24;
      ctx.beginPath();
      ctx.moveTo(x, baseY);
      ctx.lineTo(x, topoArco - 20 - Math.abs(i) * -2);
      ctx.stroke();
    }
    // pontos de luz nas barras
    ctx.strokeStyle = 'rgba(255,176,90,0.5)';
    ctx.lineWidth = 2;
    for (let i = -3; i <= 3; i += 1) {
      const x = cx + i * 24 + 2;
      ctx.beginPath();
      ctx.moveTo(x, baseY);
      ctx.lineTo(x, topoArco - 20);
      ctx.stroke();
    }
    ctx.strokeStyle = '#17141d';
    ctx.lineWidth = 8;
    for (let j = 0; j < 4; j += 1) {
      const y = baseY - 34 - j * 48;
      ctx.beginPath();
      ctx.moveTo(cx - meia, y);
      ctx.lineTo(cx + meia, y);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,176,90,0.35)';
    ctx.lineWidth = 2;
    for (let j = 0; j < 4; j += 1) {
      const y = baseY - 36 - j * 48;
      ctx.beginPath();
      ctx.moveTo(cx - meia, y);
      ctx.lineTo(cx + meia, y);
      ctx.stroke();
    }
    // brilho pulsante do fogo interno
    const puls = 0.35 + Math.sin(t * 3.2) * 0.06;
    ctx.fillStyle = `rgba(255,140,50,${puls * 0.25})`;
    ctx.fillRect(cx - meia, topoArco - 10, meia * 2, baseY - topoArco + 20);
    ctx.restore();

    // aduelas / pedras do arco superior
    ctx.strokeStyle = '#1c1220';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - meia, baseY);
    ctx.lineTo(cx - meia, topoArco + 10);
    ctx.arc(cx, topoArco + 10, raio, Math.PI, 0);
    ctx.lineTo(cx + meia, baseY);
    ctx.stroke();
    // pedra central do arco
    ctx.fillStyle = '#5b4050';
    ctx.beginPath();
    ctx.moveTo(cx - 12, topoArco - 8);
    ctx.lineTo(cx + 12, topoArco - 8);
    ctx.lineTo(cx + 8, topoArco - 26);
    ctx.lineTo(cx - 8, topoArco - 26);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#1c1220';
    ctx.lineWidth = 2.4;
    ctx.stroke();
  }

  _desenharTochaMuro(ctx, x, y, escala, t, semente) {
    // suporte metálico
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(escala, escala);
    ctx.fillStyle = '#2a2230';
    ctx.fillRect(-5, 0, 10, 30);
    ctx.beginPath();
    ctx.moveTo(-5, 10);
    ctx.lineTo(0, -4);
    ctx.lineTo(5, 10);
    ctx.closePath();
    ctx.fillStyle = '#4a3a4a';
    ctx.fill();
    // taça
    ctx.fillStyle = '#5b4a3a';
    ctx.beginPath();
    ctx.moveTo(-15, -8);
    ctx.lineTo(15, -8);
    ctx.lineTo(9, 6);
    ctx.lineTo(-9, 6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#1a1016';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
    // chama aditiva
    this._chama(ctx, x, y - 8 * escala, escala, t, semente);
  }

  _desenharTochaPrimeiroPlano(ctx, x, y, escala, semente) {
    const t = this.tempo;
    // haste de madeira
    const g = ctx.createLinearGradient(x - 8, 0, x + 8, 0);
    g.addColorStop(0, '#2a1a12');
    g.addColorStop(0.5, '#6b4526');
    g.addColorStop(1, '#20130d');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x - 7, y + 280);
    ctx.lineTo(x + 7, y + 280);
    ctx.lineTo(x + 5, y);
    ctx.lineTo(x - 5, y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(8,5,10,0.8)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    // taça
    ctx.fillStyle = '#3a2e3c';
    ctx.beginPath();
    ctx.moveTo(x - 26, y - 8);
    ctx.lineTo(x + 26, y - 8);
    ctx.lineTo(x + 15, y + 14);
    ctx.lineTo(x - 15, y + 14);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#0f0a14';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,180,90,0.35)';
    ctx.fillRect(x - 24, y - 6, 48, 3);
    // chama
    this._chama(ctx, x, y - 6, escala * 1.25, t, semente);
    // brilho quente no chão
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const glow = ctx.createRadialGradient(x, y - 40, 10, x, y - 40, 190);
    glow.addColorStop(0, 'rgba(255,150,60,0.22)');
    glow.addColorStop(0.5, 'rgba(255,110,40,0.08)');
    glow.addColorStop(1, 'rgba(255,100,30,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y - 40, 190, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _chama(ctx, x, y, escala, t, semente) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const bal = 0.9 + Math.sin(t * 12 + semente) * 0.07 + Math.sin(t * 7.3 + semente * 2.2) * 0.05;

    // halo
    const halo = ctx.createRadialGradient(x, y - 16 * escala, 2, x, y - 16 * escala, 96 * escala);
    halo.addColorStop(0, 'rgba(255,170,70,0.5)');
    halo.addColorStop(0.4, 'rgba(255,110,30,0.2)');
    halo.addColorStop(1, 'rgba(255,90,20,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, y - 16 * escala, 96 * escala, 0, Math.PI * 2);
    ctx.fill();

    // três camadas de chama
    const camadas = [
      { c: '#ff6a1a', w: 20, h: 58, a: 0.8 },
      { c: '#ffa62e', w: 13, h: 40, a: 0.85 },
      { c: '#ffe9a0', w: 6.5, h: 22, a: 0.9 }
    ];
    camadas.forEach((c, i) => {
      const sway = Math.sin(t * 8.5 + semente + i * 1.3) * 5 * escala;
      const hh = c.h * escala * bal * (1 - i * 0.06);
      const ww = c.w * escala;
      ctx.globalAlpha = c.a;
      ctx.fillStyle = c.c;
      ctx.beginPath();
      ctx.moveTo(x - ww, y);
      ctx.quadraticCurveTo(x - ww * 1.05, y - hh * 0.5, x + sway, y - hh);
      ctx.quadraticCurveTo(x + ww * 1.05, y - hh * 0.5, x + ww, y);
      ctx.quadraticCurveTo(x, y + ww * 0.9, x - ww, y);
      ctx.fill();
    });
    // línguas secundárias
    ctx.globalAlpha = 0.6;
    ctx.fillStyle = '#ff8a2e';
    [1, -1].forEach((lado, i) => {
      const sway = Math.sin(t * 10 + semente + i * 2) * 3 * escala;
      ctx.beginPath();
      ctx.moveTo(x + lado * 8 * escala, y - 4);
      ctx.quadraticCurveTo(x + lado * 18 * escala + sway, y - 24 * escala, x + lado * 10 * escala + sway, y - 36 * escala * bal);
      ctx.quadraticCurveTo(x + lado * 8 * escala, y - 16 * escala, x + lado * 2 * escala, y - 4);
      ctx.fill();
    });
    ctx.restore();
  }

  _desenharPiso(ctx, px, t) {
    // base do piso
    const base = ctx.createLinearGradient(0, HORIZONTE - 6, 0, ALT);
    base.addColorStop(0, '#2a1d26');
    base.addColorStop(0.3, '#3a2a2c');
    base.addColorStop(0.75, '#2c1e24');
    base.addColorStop(1, '#170f16');
    ctx.fillStyle = base;
    ctx.fillRect(-100, HORIZONTE - 6, LARG + 200, ALT - HORIZONTE + 200);
    // linha do horizonte do piso
    ctx.fillStyle = 'rgba(8,5,10,0.65)';
    ctx.fillRect(-100, HORIZONTE - 8, LARG + 200, 10);

    ctx.save();
    ctx.translate(px * 0.35, 0);
    // paralelepípedos
    this.pedras.forEach((p) => {
      const f = p.r / 12;
      const g = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
      const tomClaro = 66 + p.tom * 28;
      g.addColorStop(0, `rgba(${tomClaro + 26},${Math.round(tomClaro * 0.82)},${Math.round(tomClaro * 0.76)},${0.5 + f * 0.2})`);
      g.addColorStop(1, `rgba(${Math.round(tomClaro * 0.55)},${Math.round(tomClaro * 0.45)},${Math.round(tomClaro * 0.48)},${0.5 + f * 0.15})`);
      ctx.fillStyle = g;
      const r = 4 + f * 10;
      const x = p.x;
      const y = p.y;
      const w = p.w;
      const h = p.h;
      const raio = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + raio, y);
      ctx.lineTo(x + w - raio, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + raio);
      ctx.lineTo(x + w, y + h - raio);
      ctx.quadraticCurveTo(x + w, y + h, x + w - raio, y + h);
      ctx.lineTo(x + raio, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - raio);
      ctx.lineTo(x, y + raio);
      ctx.quadraticCurveTo(x, y, x + raio, y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(10,6,12,0.5)';
      ctx.lineWidth = 1.5 + f * 1.5;
      ctx.stroke();
      // realce de luz no topo da pedra
      ctx.fillStyle = `rgba(255,205,150,${0.08 + p.tom * 0.08})`;
      ctx.fillRect(x + 4, y + 2, w - 8, 2 + f * 2);
    });
    ctx.restore();

    // névoa baixa cruzando o piso
    this._desenharNevoa(ctx, 1);

    // luzes quentes das tochas no piso
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const luzes = [
      { x: 150, y: 680, r: 260, c: '255,150,70', a: 0.17 },
      { x: 390, y: 680, r: 260, c: '255,150,70', a: 0.17 },
      { x: 270, y: 560, r: 300, c: '255,170,90', a: 0.1 }
    ];
    luzes.forEach((l) => {
      const pul = 0.92 + Math.sin(t * 4 + l.x) * 0.08;
      const g = ctx.createRadialGradient(l.x, l.y, 4, l.x, l.y, l.r);
      g.addColorStop(0, `rgba(${l.c},${l.a * pul})`);
      g.addColorStop(1, `rgba(${l.c},0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(l.x, l.y, l.r, l.r * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  _desenharPedenstal(ctx, x, y, cor, t, fase) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const pul = 0.75 + Math.sin(t * 2.4 + fase) * 0.25;
    const g = ctx.createRadialGradient(x, y, 4, x, y, 110);
    g.addColorStop(0, hexA(cor, 0.22 * pul));
    g.addColorStop(0.6, hexA(cor, 0.08 * pul));
    g.addColorStop(1, hexA(cor, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, y, 110, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = hexA(cor, 0.5 * pul);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(x, y, 74, 22, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = hexA(cor, 0.25 * pul);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(x, y, 92, 28, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // ---------- CENA DA FORJA ----------
  _desenharForja(ctx, estado) {
    const t = this.tempo;
    // fundo da forja
    const g = ctx.createLinearGradient(0, 0, 0, ALT);
    g.addColorStop(0, '#160d1c');
    g.addColorStop(0.38, '#2c1626');
    g.addColorStop(0.62, '#3d1f22');
    g.addColorStop(1, '#140b12');
    ctx.fillStyle = g;
    ctx.fillRect(-200, -200, LARG + 400, ALT + 400);

    // parede de pedra da forja
    ctx.strokeStyle = 'rgba(12,7,14,0.4)';
    ctx.lineWidth = 1.6;
    for (let y = 60; y < 520; y += 30) {
      ctx.beginPath();
      ctx.moveTo(-60, y);
      ctx.lineTo(LARG + 60, y);
      ctx.stroke();
      const desloc = ((y / 30) % 2) * 34;
      for (let x = -60 + desloc; x < LARG + 60; x += 68) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 30);
        ctx.stroke();
      }
    }

    // arco da fornalha ao fundo
    ctx.save();
    const forno = ctx.createRadialGradient(270, 400, 20, 270, 420, 330);
    forno.addColorStop(0, 'rgba(255,190,90,0.9)');
    forno.addColorStop(0.3, 'rgba(255,110,40,0.55)');
    forno.addColorStop(0.65, 'rgba(120,40,40,0.25)');
    forno.addColorStop(1, 'rgba(20,10,20,0)');
    ctx.fillStyle = forno;
    ctx.fillRect(-60, 40, LARG + 120, 600);
    // boca do forno
    ctx.fillStyle = '#1a0e16';
    ctx.beginPath();
    ctx.moveTo(168, 470);
    ctx.lineTo(168, 380);
    ctx.arc(270, 380, 102, Math.PI, 0);
    ctx.lineTo(372, 470);
    ctx.closePath();
    ctx.fill();
    const boca = ctx.createRadialGradient(270, 450, 6, 270, 420, 140);
    boca.addColorStop(0, 'rgba(255,225,140,0.95)');
    boca.addColorStop(0.4, 'rgba(255,130,45,0.8)');
    boca.addColorStop(1, 'rgba(90,25,20,0.15)');
    ctx.fillStyle = boca;
    ctx.beginPath();
    ctx.moveTo(186, 462);
    ctx.lineTo(186, 384);
    ctx.arc(270, 384, 84, Math.PI, 0);
    ctx.lineTo(354, 462);
    ctx.closePath();
    ctx.fill();
    // pedras do arco
    ctx.strokeStyle = '#3a2530';
    ctx.lineWidth = 26;
    ctx.beginPath();
    ctx.moveTo(156, 470);
    ctx.lineTo(156, 380);
    ctx.arc(270, 380, 114, Math.PI, 0);
    ctx.lineTo(384, 470);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(12,7,14,0.75)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(142, 470);
    ctx.lineTo(142, 380);
    ctx.arc(270, 380, 128, Math.PI, 0);
    ctx.lineTo(398, 470);
    ctx.moveTo(170, 470);
    ctx.lineTo(170, 380);
    ctx.arc(270, 380, 100, Math.PI, 0);
    ctx.lineTo(370, 470);
    ctx.stroke();
    for (let a = 0; a <= 8; a += 1) {
      const ang = Math.PI + (a / 8) * Math.PI;
      ctx.beginPath();
      ctx.moveTo(270 + Math.cos(ang) * 101, 380 + Math.sin(ang) * 101);
      ctx.lineTo(270 + Math.cos(ang) * 127, 380 + Math.sin(ang) * 127);
      ctx.stroke();
    }
    ctx.restore();

    // brilho quente do forno (pulsante)
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const puls = 0.8 + Math.sin(t * 5.2) * 0.12 + Math.sin(t * 2.3) * 0.08;
    const gl = ctx.createRadialGradient(270, 430, 10, 270, 430, 360);
    gl.addColorStop(0, `rgba(255,160,70,${0.28 * puls})`);
    gl.addColorStop(0.5, `rgba(255,100,40,${0.1 * puls})`);
    gl.addColorStop(1, 'rgba(255,80,20,0)');
    ctx.fillStyle = gl;
    ctx.beginPath();
    ctx.arc(270, 430, 360, 0, Math.PI * 2);
    ctx.fill();
    // chamas dentro do forno
    for (let i = 0; i < 4; i += 1) {
      this._chama(ctx, 214 + i * 38, 458, 0.7 + (i % 2) * 0.16, t, i * 1.7);
    }
    ctx.restore();

    // correntes e ganchos pendurados
    ctx.strokeStyle = '#3b3340';
    ctx.lineWidth = 5;
    ctx.setLineDash([9, 5]);
    [-1, 1].forEach((lado, i) => {
      const x = 270 + lado * (70 + Math.sin(t * 1.3 + i) * 4);
      ctx.beginPath();
      ctx.moveTo(x, -20);
      ctx.lineTo(x, 300 + i * 26);
      ctx.stroke();
    });
    ctx.setLineDash([]);
    ctx.fillStyle = '#4a4152';
    [[196, 320], [344, 348], [246, 286], [300, 286]].forEach((p) => {
      ctx.beginPath();
      ctx.arc(p[0], p[1], 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1c151f';
      ctx.lineWidth = 2;
      ctx.stroke();
    });

    // piso da forja
    const piso = ctx.createLinearGradient(0, 450, 0, ALT);
    piso.addColorStop(0, '#2c1b22');
    piso.addColorStop(0.45, '#24161d');
    piso.addColorStop(1, '#110a10');
    ctx.fillStyle = piso;
    ctx.fillRect(-100, 452, LARG + 200, 600);
    ctx.fillStyle = 'rgba(8,5,10,0.6)';
    ctx.fillRect(-100, 448, LARG + 200, 8);
    // lajes do piso
    ctx.strokeStyle = 'rgba(8,5,10,0.45)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i += 1) {
      const y = 470 + i * i * 14 + i * 26;
      ctx.beginPath();
      ctx.moveTo(-60, y);
      ctx.lineTo(LARG + 60, y);
      ctx.stroke();
    }
    for (let i = -4; i <= 4; i += 1) {
      ctx.beginPath();
      ctx.moveTo(270 + i * 46, 452);
      ctx.lineTo(270 + i * 96, 960);
      ctx.stroke();
    }
    // luz do forno no piso
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const pisoGlow = ctx.createRadialGradient(270, 600, 10, 270, 600, 280);
    pisoGlow.addColorStop(0, `rgba(255,140,60,${0.2 * puls})`);
    pisoGlow.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = pisoGlow;
    ctx.beginPath();
    ctx.ellipse(270, 600, 280, 130, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // círculo rúnico no chão ao redor da bigorna
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const rp = 0.7 + Math.sin(t * 2.6) * 0.3;
    ctx.strokeStyle = `rgba(192,132,252,${0.32 * rp})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(270, 632, 196, 58, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = `rgba(255,180,84,${0.26 * rp})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(270, 632, 168, 48, 0, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 12; i += 1) {
      const ang = (i / 12) * Math.PI * 2 + t * 0.25;
      const x = 270 + Math.cos(ang) * 182;
      const y = 632 + Math.sin(ang) * 53;
      ctx.fillStyle = `rgba(255,196,110,${0.5 * rp})`;
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // névoa baixa e partículas de energia no ar da forja
    this._desenharNevoa(ctx, 0.7);
    this._desenharMotes(ctx);

    // bigorna gigante central
    this._desenharBigorna(ctx, 270, 648, t, estado);

    // faíscas da bigorna
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    this.faiscasForja.forEach((f) => {
      const fr = f.vida / f.dur;
      ctx.fillStyle = hexA(f.cor, (1 - fr) * 0.9);
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r * (1 - fr * 0.5), 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  _desenharBigorna(ctx, cx, baseY, t, estado) {
    const quente = 0.7 + Math.sin(t * 4) * 0.2;
    // sombra de contato
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.beginPath();
    ctx.ellipse(cx, baseY + 2, 150, 24, 0, 0, Math.PI * 2);
    ctx.fill();

    // base de pedra
    ctx.fillStyle = '#2c222e';
    ctx.beginPath();
    ctx.moveTo(cx - 92, baseY);
    ctx.lineTo(cx - 76, baseY - 34);
    ctx.lineTo(cx + 76, baseY - 34);
    ctx.lineTo(cx + 92, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#0e0a12';
    ctx.lineWidth = 3;
    ctx.stroke();

    // corpo da bigorna (aço escuro com gradiente)
    const corpoGrad = ctx.createLinearGradient(cx - 80, 0, cx + 80, 0);
    corpoGrad.addColorStop(0, '#2a2833');
    corpoGrad.addColorStop(0.35, '#6e7284');
    corpoGrad.addColorStop(0.6, '#4b4e60');
    corpoGrad.addColorStop(1, '#1c1a24');
    ctx.fillStyle = corpoGrad;
    ctx.beginPath();
    ctx.moveTo(cx - 66, baseY - 34);
    ctx.lineTo(cx - 58, baseY - 86);
    ctx.quadraticCurveTo(cx - 100, baseY - 106, cx - 112, baseY - 128);
    ctx.lineTo(cx + 104, baseY - 128);
    ctx.lineTo(cx + 112, baseY - 150);
    ctx.lineTo(cx - 58, baseY - 150);
    ctx.lineTo(cx - 86, baseY - 128);
    ctx.lineTo(cx - 58, baseY - 124);
    ctx.lineTo(cx + 70, baseY - 124);
    ctx.quadraticCurveTo(cx + 86, baseY - 104, cx + 58, baseY - 86);
    ctx.lineTo(cx + 66, baseY - 34);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#0c0a12';
    ctx.lineWidth = 3.2;
    ctx.stroke();

    // face superior (plana) com reflexo quente
    const face = ctx.createLinearGradient(cx - 110, baseY - 150, cx + 110, baseY - 128);
    face.addColorStop(0, '#8f93a8');
    face.addColorStop(0.4, '#eef1fb');
    face.addColorStop(0.62, `rgba(255,190,110,${0.75})`);
    face.addColorStop(1, '#4a4d60');
    ctx.fillStyle = face;
    ctx.beginPath();
    ctx.moveTo(cx - 112, baseY - 128);
    ctx.lineTo(cx + 104, baseY - 128);
    ctx.lineTo(cx + 114, baseY - 150);
    ctx.lineTo(cx - 64, baseY - 150);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#0c0a12';
    ctx.lineWidth = 3;
    ctx.stroke();

    // chifre da bigorna (ponta arredondada à esquerda)
    ctx.fillStyle = corpoGrad;
    ctx.beginPath();
    ctx.moveTo(cx - 64, baseY - 150);
    ctx.quadraticCurveTo(cx - 140, baseY - 156, cx - 162, baseY - 138);
    ctx.quadraticCurveTo(cx - 132, baseY - 124, cx - 104, baseY - 128);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#0c0a12';
    ctx.lineWidth = 3;
    ctx.stroke();

    // runas e calor na lateral
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = `rgba(192,132,252,${0.6 * quente})`;
    ctx.lineWidth = 2.4;
    ctx.shadowColor = '#b45cff';
    ctx.shadowBlur = 12;
    [[-36, -74], [-20, -62], [-4, -74], [16, -64], [34, -76]].forEach((p, i) => {
      const rx = cx + p[0];
      const ry = baseY + p[1];
      ctx.beginPath();
      if (i % 2 === 0) {
        ctx.moveTo(rx - 5, ry - 7);
        ctx.lineTo(rx + 4, ry);
        ctx.lineTo(rx - 5, ry + 7);
      } else {
        ctx.moveTo(rx + 4, ry - 7);
        ctx.lineTo(rx - 4, ry);
        ctx.lineTo(rx + 4, ry + 7);
      }
      ctx.stroke();
    });
    ctx.shadowBlur = 0;
    // brilho quente na face
    const calor = ctx.createRadialGradient(cx + 6, baseY - 138, 4, cx + 6, baseY - 138, 110);
    calor.addColorStop(0, `rgba(255,170,80,${0.35 * quente})`);
    calor.addColorStop(1, 'rgba(255,140,60,0)');
    ctx.fillStyle = calor;
    ctx.beginPath();
    ctx.ellipse(cx + 6, baseY - 138, 110, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
