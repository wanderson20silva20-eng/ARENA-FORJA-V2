// VFX 2.5D em modo aditivo (lighter): cortes, impactos, fênix de fogo, pilar de luz, vórtice de cura,
// raios, chuva de lâminas, dreno de vida, parar o tempo, explosão, fúria, fortaleza e eclipse.
// Também cuida dos números flutuantes de dano/cura, pétalas do presente Rosa e confetes da vitória.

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
const easeOut = (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
const easeIn = (x) => Math.pow(Math.min(1, Math.max(0, x)), 3);

export class VfxRenderer {
  constructor() {
    this.efeitos = [];
    this.particulas = [];
    this.textos = [];
    this.tempo = 0;
    this.contador = 0;
  }

  limpar() {
    this.efeitos = [];
    this.particulas = [];
    this.textos = [];
  }

  // Remove só os números flutuantes (dano/cura), mantendo partículas e efeitos.
  limparTextos() {
    this.textos = [];
    this.efeitos = this.efeitos.filter((e) => e.tipo !== 'textoRosa');
  }

  _add(efeito) {
    this.contador += 1;
    efeito.uid = this.contador;
    efeito.t = 0;
    this.efeitos.push(efeito);
    return efeito;
  }

  _particula(p) {
    this.particulas.push(Object.assign({ t: 0, dur: 0.7, r: 3, grav: 260, vx: 0, vy: 0, cor: '#ffc23d', brilho: true }, p));
  }

  atualizar(dt) {
    this.tempo += dt;
    this.efeitos.forEach((e) => {
      e.t += dt;
      // Fênix: rastro de brasas ao longo do voo.
      if (e.tipo === 'fenix') {
        e._brasas = (e._brasas || 0) + dt;
        while (e._brasas >= 0.028) {
          e._brasas -= 0.028;
          const pt = this._pontoFenix(e, Math.min(1, e.t / e.dur));
          this._particula({
            x: pt.x - e.dir * (20 + Math.random() * 130),
            y: pt.y + (Math.random() - 0.5) * 66,
            vx: -e.dir * (30 + Math.random() * 110) + (Math.random() - 0.5) * 40,
            vy: -30 - Math.random() * 90,
            cor: Math.random() < 0.5 ? '#ffcf4d' : '#ff7a2e',
            r: 1.6 + Math.random() * 3.4,
            dur: 0.5 + Math.random() * 0.6,
            grav: -70
          });
        }
      }
    });
    this.efeitos = this.efeitos.filter((e) => e.t < e.dur);
    this.particulas.forEach((p) => {
      p.t += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.grav * dt;
      p.vx *= (1 - 1.6 * dt);
    });
    this.particulas = this.particulas.filter((p) => p.t < p.dur);
    this.textos.forEach((tx) => {
      tx.t += dt;
      tx.y += tx.vy * dt;
      tx.vy *= (1 - 1.4 * dt);
    });
    this.textos = this.textos.filter((tx) => tx.t < tx.dur);
  }

  // ---------- efeitos simples ----------
  faiscas(x, y, cor = '#ffc23d', qtd = 16, forca = 1) {
    for (let i = 0; i < qtd; i += 1) {
      const ang = Math.random() * Math.PI * 2;
      const vel = (60 + Math.random() * 220) * forca;
      this._particula({
        x, y, vx: Math.cos(ang) * vel, vy: Math.sin(ang) * vel - 60 * forca,
        cor: Math.random() < 0.4 ? '#ffffff' : cor,
        r: 1.6 + Math.random() * 3.2 * forca, dur: 0.35 + Math.random() * 0.5, grav: 380
      });
    }
  }

  // Poeira levantada dos pés ao arrancar, frear ou cair.
  poeira(x, y, dir = 0, qtd = 6) {
    for (let i = 0; i < qtd; i += 1) {
      this._particula({
        x: x + (Math.random() - 0.5) * 18, y: y - Math.random() * 8,
        vx: dir * (20 + Math.random() * 60) + (Math.random() - 0.5) * 30,
        vy: -8 - Math.random() * 30,
        cor: Math.random() < 0.5 ? '#cbb79c' : '#a8957c',
        r: 4 + Math.random() * 6, dur: 0.4 + Math.random() * 0.3,
        grav: -18, poeira: true
      });
    }
  }

  corte(x, y, angulo = 0, cor = '#ffe9a8', escala = 1) {
    this._add({ tipo: 'corte', dur: 0.26, x, y, angulo, cor, escala });
  }

  impacto(x, y, cor = '#fff2b0', escala = 1) {
    this._add({ tipo: 'impacto', dur: 0.32, x, y, cor, escala });
    this.faiscas(x, y, cor, Math.round(10 * escala), escala);
  }

  numero(x, y, texto, cor = '#ffffff', tamanho = 34) {
    const s = String(texto);
    // largura aproximada do número em px, para manter tudo dentro da arena 540x960
    const meia = s.length * tamanho * 0.3 + 6;
    const minX = meia + 6;
    const maxX = 540 - meia - 6;
    let nx = Math.max(minX, Math.min(maxX, x + (Math.random() - 0.5) * 18));
    // se cruzar com um número recente, sobe; se o topo lotar, vai para o lado
    const colide = (cx, cy) => this.textos.some((t) => t.t < 0.55
      && Math.abs(t.x0 - cx) < (t.meia + meia) * 0.8
      && Math.abs(t.y0 - cy) < (t.tamanho + tamanho) * 0.62);
    const yBase = Math.max(112, Math.min(900, y));
    // candidatos: primeiro sobe em coluna; se lotar, procura vaga ao lado perto do topo
    const cands = [];
    for (let k = 0; k < 7; k += 1) cands.push([nx, yBase - k * (tamanho * 0.86 + 2)]);
    for (let r = 0; r < 3; r += 1) {
      const yy = 112 + r * 46;
      [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5].forEach((p) => cands.push([nx + p * (meia + 10), yy]));
    }
    let ny = yBase;
    const livre = cands.find(([cx, cy]) => cy >= 112 && cx >= minX && cx <= maxX && !colide(cx, cy));
    if (livre) { nx = livre[0]; ny = livre[1]; }
    this.textos.push({ x: nx, y: ny, x0: nx, y0: ny, meia, texto: s, cor, tamanho, t: 0, dur: 0.95, vy: -74 });
  }

  rosa(x = 270, y = 0) {
    // chuva de pétalas cor-de-rosa
    for (let i = 0; i < 46; i += 1) {
      this._particula({
        x: Math.random() * 540, y: -20 - Math.random() * 220,
        vx: (Math.random() - 0.5) * 40, vy: 90 + Math.random() * 130,
        cor: ['#ff8fb8', '#ff5c9a', '#ffc1da', '#ff4d8d'][Math.floor(Math.random() * 4)],
        r: 3 + Math.random() * 4, dur: 2.4 + Math.random() * 1.2, grav: 10, petala: true
      });
    }
    // brilho rosa suave no centro
    this._add({ tipo: 'rosa', dur: 1.4, x: 270, y: 470 });
    this._add({ tipo: 'textoRosa', dur: 1.6, texto: '🌹 Rosa! +Energia especial', x: 270, y: 250 });
  }

  confetes(x = 270, y = 260) {
    for (let i = 0; i < 70; i += 1) {
      const ang = Math.random() * Math.PI * 2;
      const vel = 80 + Math.random() * 280;
      this._particula({
        x: x + (Math.random() - 0.5) * 80, y,
        vx: Math.cos(ang) * vel, vy: Math.sin(ang) * vel - 120,
        cor: ['#ffcf4d', '#fff2b0', '#ff9a2e', '#ffffff'][Math.floor(Math.random() * 4)],
        r: 2 + Math.random() * 3, dur: 1.2 + Math.random() * 1.1, grav: 220, confete: true
      });
    }
  }

  // ---------- golpes finais ----------
  // origem/alvo: { x, y (chão), h (altura) }
  especial(tipo, origem, alvo, cor = '#ff9a2e') {
    const dir = alvo.x >= origem.x ? 1 : -1;
    const cAlvo = { x: alvo.x, y: alvo.y - alvo.h * 0.55 };
    const cOrigem = { x: origem.x, y: origem.y - origem.h * 0.55 };
    const add = (e) => this._add(e);
    switch (tipo) {
      case 'fenix': {
        add({ tipo: 'fenix', dur: 1.5, origem: cOrigem, alvo: cAlvo, dir, cor: '#ff7a2e' });
        add({ tipo: 'explosao', dur: 1.0, x: cAlvo.x, y: cAlvo.y, cor: '#ff9a3c', raio: 180, atraso: 0.75 });
        break;
      }
      case 'cura': {
        add({ tipo: 'cura', dur: 1.5, x: cOrigem.x, y: cOrigem.y, base: origem.y, cor: '#4ade80' });
        add({ tipo: 'explosao', dur: 0.9, x: cAlvo.x, y: cAlvo.y, cor: cor, raio: 120, atraso: 0.5 });
        break;
      }
      case 'relampago': {
        add({ tipo: 'relampago', dur: 1.15, x: cAlvo.x, y: cAlvo.y, base: alvo.y, cor: '#fde047' });
        add({ tipo: 'explosao', dur: 0.8, x: cAlvo.x, y: cAlvo.y, cor: '#fff7b0', raio: 160, atraso: 0.18 });
        break;
      }
      case 'laminas': {
        add({ tipo: 'laminas', dur: 1.25, x: cAlvo.x, y: cAlvo.y, base: alvo.y, cor: '#e2e8f0', dir });
        add({ tipo: 'explosao', dur: 0.8, x: cAlvo.x, y: cAlvo.y, cor: '#cbd5e1', raio: 150, atraso: 0.6 });
        break;
      }
      case 'dreno': {
        add({ tipo: 'dreno', dur: 1.3, origem: cOrigem, alvo: cAlvo, cor: '#a855f7' });
        break;
      }
      case 'tempo': {
        add({ tipo: 'tempo', dur: 1.5, x: cAlvo.x, y: cAlvo.y, cor: '#7dd3fc' });
        break;
      }
      case 'explosao': {
        add({ tipo: 'explosao', dur: 1.1, x: cAlvo.x, y: cAlvo.y, cor, raio: 260 });
        add({ tipo: 'explosao', dur: 0.85, x: cAlvo.x, y: cAlvo.y, cor: '#ffffff', raio: 140, atraso: 0.08 });
        break;
      }
      case 'furia': {
        add({ tipo: 'furia', dur: 1.9, x: cOrigem.x, y: cOrigem.y, base: origem.y, cor: '#ef4444', h: origem.h });
        add({ tipo: 'explosao', dur: 0.8, x: cAlvo.x, y: cAlvo.y, cor: '#ff5d3a', raio: 120, atraso: 0.25 });
        break;
      }
      case 'fortaleza': {
        add({ tipo: 'fortaleza', dur: 2.5, x: cOrigem.x, y: cOrigem.y, base: origem.y, cor: cor || '#fbbf24', h: origem.h });
        add({ tipo: 'explosao', dur: 0.8, x: cAlvo.x, y: cAlvo.y, cor: '#fbbf24', raio: 120, atraso: 0.3 });
        break;
      }
      case 'eclipse':
      default: {
        add({ tipo: 'eclipse', dur: 1.6, origem: cOrigem, alvo: cAlvo, base: alvo.y, cor: '#a855f7', dir });
        break;
      }
    }
  }

  // ---------- desenho ----------
  desenhar(ctx) {
    // efeitos atrás das partículas
    ctx.save();
    this.efeitos.forEach((e) => {
      if (e.atraso && e.t < e.atraso) return;
      const tt = e.t - (e.atraso || 0);
      const dur = e.dur - (e.atraso || 0);
      const p = Math.min(1, tt / dur);
      this._desenharEfeito(ctx, e, p, tt);
    });
    ctx.restore();

    // partículas
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    this.particulas.forEach((pa) => {
      const f = pa.t / pa.dur;
      const alfa = 1 - f;
      if (pa.poeira) {
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = hexA(pa.cor, 0.38 * alfa);
        ctx.beginPath();
        ctx.arc(pa.x, pa.y, pa.r * (1 + f * 1.3), 0, Math.PI * 2);
        ctx.fill();
        ctx.globalCompositeOperation = 'lighter';
        return;
      }
      if (pa.petala) {
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = hexA(pa.cor, Math.min(1, alfa * 1.4));
        ctx.save();
        ctx.translate(pa.x, pa.y);
        ctx.rotate(pa.t * 4 + pa.x);
        ctx.beginPath();
        ctx.ellipse(0, 0, pa.r, pa.r * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        ctx.globalCompositeOperation = 'lighter';
        return;
      }
      ctx.fillStyle = hexA(pa.cor, alfa);
      ctx.beginPath();
      if (pa.confete) {
        ctx.save();
        ctx.translate(pa.x, pa.y);
        ctx.rotate(pa.t * 9 + pa.x);
        ctx.fillRect(-pa.r, -pa.r * 0.5, pa.r * 2, pa.r);
        ctx.restore();
      } else {
        ctx.arc(pa.x, pa.y, pa.r * (1 - f * 0.5), 0, Math.PI * 2);
        ctx.fill();
      }
    });
    ctx.restore();

    // números flutuantes e textos especiais
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    this.textos.forEach((tx) => {
      const f = tx.t / tx.dur;
      const pop = f < 0.18 ? 1 + (0.18 - f) * 4.5 : 1;
      const alfa = f > 0.7 ? Math.max(0, 1 - (f - 0.7) / 0.3) : 1;
      ctx.save();
      ctx.globalAlpha = alfa;
      ctx.translate(tx.x, tx.y);
      ctx.scale(pop, pop);
      ctx.font = `900 ${tx.tamanho}px Georgia, 'Times New Roman', serif`;
      ctx.lineWidth = Math.max(4, tx.tamanho * 0.16);
      ctx.strokeStyle = 'rgba(10,6,18,0.9)';
      ctx.strokeText(tx.texto, 0, 0);
      ctx.fillStyle = tx.cor;
      ctx.fillText(tx.texto, 0, 0);
      ctx.restore();
    });
    this.efeitos.forEach((e) => {
      if (e.tipo !== 'textoRosa') return;
      const f = e.t / e.dur;
      const alfa = f < 0.15 ? f / 0.15 : (f > 0.75 ? (1 - f) / 0.25 : 1);
      ctx.save();
      ctx.globalAlpha = Math.min(1, alfa);
      ctx.font = '700 22px Georgia, "Times New Roman", serif';
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(40,8,24,0.9)';
      ctx.strokeText(e.texto, e.x, e.y - f * 26);
      ctx.fillStyle = '#ffb3d1';
      ctx.fillText(e.texto, e.x, e.y - f * 26);
      ctx.restore();
    });
    ctx.restore();

    // tela azulada do "parar o tempo" por cima de tudo
    const tempoEfeito = this.efeitos.find((e) => e.tipo === 'tempo');
    if (tempoEfeito) {
      const f = tempoEfeito.t / tempoEfeito.dur;
      const alfa = Math.sin(Math.min(1, f) * Math.PI);
      ctx.save();
      ctx.fillStyle = `rgba(70,140,220,${0.22 * alfa})`;
      ctx.fillRect(-400, -300, 1400, 1600);
      ctx.restore();
    }
  }

  _desenharEfeito(ctx, e, p, tt) {
    switch (e.tipo) {
      case 'corte': this._corte(ctx, e, p); break;
      case 'impacto': this._impacto(ctx, e, p); break;
      case 'explosao': this._explosao(ctx, e, p); break;
      case 'fenix': this._fenix(ctx, e, p); break;
      case 'cura': this._cura(ctx, e, p); break;
      case 'relampago': this._relampago(ctx, e, p); break;
      case 'laminas': this._laminas(ctx, e, p); break;
      case 'dreno': this._dreno(ctx, e, p); break;
      case 'tempo': this._tempo(ctx, e, p, tt); break;
      case 'furia': this._furia(ctx, e, p); break;
      case 'fortaleza': this._fortaleza(ctx, e, p); break;
      case 'eclipse': this._eclipse(ctx, e, p); break;
      case 'rosa': this._rosa(ctx, e, p); break;
      default: break;
    }
  }

  _corte(ctx, e, p) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.translate(e.x, e.y);
    ctx.rotate(e.angulo);
    const s = e.escala;
    const alfa = 1 - p;
    const prog = easeOut(p);
    const raio = 70 * s;
    // arco principal (smear)
    ctx.strokeStyle = hexA(e.cor, alfa * 0.95);
    ctx.lineWidth = 12 * s * (1 - p * 0.6);
    ctx.lineCap = 'round';
    ctx.shadowColor = e.cor;
    ctx.shadowBlur = 22;
    ctx.beginPath();
    ctx.arc(0, 0, raio, -1.15, -1.15 + 2.3 * prog);
    ctx.stroke();
    // núcleo branco
    ctx.strokeStyle = `rgba(255,255,255,${alfa * 0.95})`;
    ctx.lineWidth = 4 * s * (1 - p * 0.5);
    ctx.beginPath();
    ctx.arc(0, 0, raio, -1.0, -1.0 + 2.0 * prog);
    ctx.stroke();
    ctx.restore();
  }

  _impacto(ctx, e, p) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const s = e.escala;
    const alfa = 1 - p;
    const r = 12 + easeOut(p) * 46 * s;
    const g = ctx.createRadialGradient(e.x, e.y, 1, e.x, e.y, r);
    g.addColorStop(0, `rgba(255,255,255,${alfa})`);
    g.addColorStop(0.35, hexA(e.cor, alfa * 0.9));
    g.addColorStop(1, hexA(e.cor, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(e.x, e.y, r, 0, Math.PI * 2);
    ctx.fill();
    // estrela de 6 pontas
    ctx.translate(e.x, e.y);
    ctx.rotate(p * 0.8);
    ctx.strokeStyle = hexA(e.cor, alfa * 0.9);
    ctx.lineWidth = 3 * s;
    for (let i = 0; i < 6; i += 1) {
      const ang = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * 8 * s, Math.sin(ang) * 8 * s);
      ctx.lineTo(Math.cos(ang) * r * 1.05, Math.sin(ang) * r * 1.05);
      ctx.stroke();
    }
    ctx.restore();
  }

  _explosao(ctx, e, p) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const r = (e.raio || 180) * easeOut(p);
    const alfa = 1 - p;
    // clarão central
    if (p < 0.35) {
      const gf = ctx.createRadialGradient(e.x, e.y, 1, e.x, e.y, r * 0.9 + 20);
      gf.addColorStop(0, `rgba(255,255,255,${0.95 * (1 - p / 0.35)})`);
      gf.addColorStop(0.5, hexA(e.cor, 0.7 * (1 - p / 0.35)));
      gf.addColorStop(1, hexA(e.cor, 0));
      ctx.fillStyle = gf;
      ctx.beginPath();
      ctx.arc(e.x, e.y, r * 0.9 + 20, 0, Math.PI * 2);
      ctx.fill();
    }
    // onda circular
    ctx.strokeStyle = hexA(e.cor, alfa * 0.95);
    ctx.lineWidth = 16 * (1 - p) + 3;
    ctx.shadowColor = e.cor;
    ctx.shadowBlur = 28;
    ctx.beginPath();
    ctx.arc(e.x, e.y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = `rgba(255,255,255,${alfa * 0.8})`;
    ctx.lineWidth = 4 * (1 - p) + 1;
    ctx.beginPath();
    ctx.arc(e.x, e.y, r * 0.92, 0, Math.PI * 2);
    ctx.stroke();
    // segunda onda atrasada
    ctx.strokeStyle = hexA(e.cor, alfa * 0.4);
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(e.x, e.y, r * 0.62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  _pontoFenix(e, p) {
    const dir = e.dir;
    const inicioX = e.origem.x - dir * 190;
    const fimX = e.alvo.x + dir * 170;
    const x = inicioX + (fimX - inicioX) * easeOut(Math.min(1, p * 1.15));
    const y = 470 + Math.sin(p * Math.PI * 2) * 46;
    return { x, y };
  }

  _fenix(ctx, e, p) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const dir = e.dir;
    const { x, y } = this._pontoFenix(e, p);
    const alfa = p < 0.12 ? p / 0.12 : (p > 0.72 ? Math.max(0, 1 - (p - 0.72) / 0.28) : 1);
    const bater = Math.sin(p * Math.PI * 8) * 0.35;

    // rastro de fogo
    const tr = ctx.createLinearGradient(x - dir * 380, 0, x, 0);
    tr.addColorStop(0, 'rgba(255,90,20,0)');
    tr.addColorStop(0.6, `rgba(255,120,40,${0.35 * alfa})`);
    tr.addColorStop(1, `rgba(255,220,120,${0.7 * alfa})`);
    ctx.fillStyle = tr;
    ctx.beginPath();
    ctx.moveTo(x - dir * 380, y + 40);
    ctx.quadraticCurveTo(x - dir * 160, y - 10, x, y - 18);
    ctx.lineTo(x, y + 26);
    ctx.quadraticCurveTo(x - dir * 160, y + 40, x - dir * 380, y + 80);
    ctx.closePath();
    ctx.fill();

    ctx.translate(x, y);
    ctx.scale(dir * 1.24, 1.24);
    ctx.globalAlpha = alfa;
    ctx.shadowColor = '#ff8a2e';
    ctx.shadowBlur = 30;

    // asas (duas grandes, batendo)
    const asaY = -bater * 60;
    const asa = (cor, esc, off) => {
      ctx.fillStyle = cor;
      ctx.beginPath();
      ctx.moveTo(10, -4);
      ctx.quadraticCurveTo(70, -110 + asaY * esc + off, 190, -70 + asaY * esc + off);
      ctx.quadraticCurveTo(150, -40 + asaY * 0.5 + off, 160, -18 + off);
      ctx.quadraticCurveTo(120, -20 + off, 124, 2 + off);
      ctx.quadraticCurveTo(88, -4 + off, 86, 18 + off);
      ctx.quadraticCurveTo(52, 8 + off, 10, 22);
      ctx.closePath();
      ctx.fill();
    };
    asa('rgba(255,110,30,0.85)', 1, 0);
    asa('rgba(255,200,90,0.9)', 0.72, 6);
    asa('rgba(255,250,220,0.9)', 0.42, 12);
    // corpo
    ctx.fillStyle = '#ffcf5a';
    ctx.beginPath();
    ctx.ellipse(0, 4, 46, 24, 0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.ellipse(4, 0, 28, 13, 0.05, 0, Math.PI * 2);
    ctx.fill();
    // cabeça e bico
    ctx.fillStyle = '#ffe08a';
    ctx.beginPath();
    ctx.arc(46, -14, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff8c1a';
    ctx.beginPath();
    ctx.moveTo(58, -18);
    ctx.lineTo(86, -12);
    ctx.lineTo(58, -6);
    ctx.closePath();
    ctx.fill();
    // olho
    ctx.fillStyle = '#fff9e6';
    ctx.beginPath();
    ctx.arc(50, -17, 3.4, 0, Math.PI * 2);
    ctx.fill();
    // crista
    ctx.fillStyle = '#ff6a1a';
    [[-4, -108], [8, -120], [22, -104]].forEach((c, i) => {
      ctx.beginPath();
      ctx.moveTo(40, -26);
      ctx.quadraticCurveTo(40 + c[0] * 0.5, c[1] * 0.7, 36 + c[0], c[1] + asaY * 0.4);
      ctx.quadraticCurveTo(44 + c[0] * 0.4, c[1] * 0.6, 46, -26);
      ctx.closePath();
      ctx.fillStyle = i % 2 ? '#ffcf4d' : '#ff7a2e';
      ctx.fill();
    });
    // penas da cauda
    for (let i = 0; i < 4; i += 1) {
      const ang = 2.2 + i * 0.22 + Math.sin(p * 12 + i) * 0.08;
      const comp = 110 + i * 16;
      ctx.fillStyle = i % 2 ? 'rgba(255,170,60,0.9)' : 'rgba(255,90,30,0.9)';
      ctx.beginPath();
      ctx.moveTo(-34, 2 + i * 3);
      ctx.quadraticCurveTo(-34 + Math.cos(ang) * comp * 0.5, 2 + Math.sin(ang) * comp * 0.5 - 6, -34 + Math.cos(ang) * comp, 2 + Math.sin(ang) * comp);
      ctx.quadraticCurveTo(-34 + Math.cos(ang) * comp * 0.5, 2 + Math.sin(ang) * comp * 0.5 + 10, -34, 12 + i * 3);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    // faíscas ao longo do voo
    if (Math.random() < 0.7) {
      this.faiscas(x * 0.9 + 270 * 0.1, y, '#ff8c1a', 2, 0.7);
    }
  }

  _cura(ctx, e, p) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const alfa = p < 0.15 ? p / 0.15 : (p > 0.7 ? Math.max(0, 1 - (p - 0.7) / 0.3) : 1);
    const cx = e.x;
    // runa acima do lutador
    const runaY = e.base - 230 - p * 20;
    ctx.save();
    ctx.translate(cx, runaY);
    ctx.rotate(p * 2.2);
    ctx.strokeStyle = `rgba(120,255,190,${alfa * 0.9})`;
    ctx.lineWidth = 4;
    ctx.shadowColor = '#4ade80';
    ctx.shadowBlur = 22;
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      const x = Math.cos(a) * 34;
      const y = Math.sin(a) * 34;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.strokeStyle = `rgba(220,170,255,${alfa})`;
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(14, 0);
    ctx.lineTo(0, 20);
    ctx.lineTo(-14, 0);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();

    // espirais verdes/violetas subindo
    for (let s = 0; s < 3; s += 1) {
      const baseAng = p * 4.5 + s * ((Math.PI * 2) / 3);
      ctx.strokeStyle = s === 1 ? `rgba(190,130,255,${alfa * 0.85})` : `rgba(100,255,170,${alfa * 0.9})`;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.shadowColor = '#4ade80';
      ctx.shadowBlur = 18;
      ctx.beginPath();
      for (let i = 0; i <= 26; i += 1) {
        const f = i / 26;
        const ang = baseAng + f * 7.5;
        const raio = 30 + Math.sin(f * Math.PI) * 52;
        const x = cx + Math.cos(ang) * raio;
        const y = e.base - 16 - f * 220;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    // coluna suave
    const col = ctx.createLinearGradient(0, e.base, 0, e.base - 240);
    col.addColorStop(0, `rgba(90,255,160,${0.25 * alfa})`);
    col.addColorStop(1, 'rgba(90,255,160,0)');
    ctx.fillStyle = col;
    ctx.fillRect(cx - 64, e.base - 240, 128, 240);
    // partículas de cura subindo
    if (Math.random() < 0.75) {
      this._particula({
        x: cx + (Math.random() - 0.5) * 90, y: e.base - Math.random() * 180,
        vx: (Math.random() - 0.5) * 30, vy: -70 - Math.random() * 60,
        cor: Math.random() < 0.6 ? '#6ef7a8' : '#d0a8ff', r: 2 + Math.random() * 3, dur: 0.7, grav: -40
      });
    }
    ctx.restore();
  }

  _relampago(ctx, e, p) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const alfa = p < 0.1 ? p / 0.1 : (p > 0.55 ? Math.max(0, 1 - (p - 0.55) / 0.45) : 1);
    const x = e.x;
    const topo = -120;
    // pilar de luz vertical
    const col = ctx.createLinearGradient(x - 70, 0, x + 70, 0);
    col.addColorStop(0, 'rgba(255,250,180,0)');
    col.addColorStop(0.5, `rgba(255,250,200,${0.75 * alfa})`);
    col.addColorStop(1, 'rgba(255,250,180,0)');
    ctx.fillStyle = col;
    const larg = 46 + (1 - p) * 46;
    ctx.beginPath();
    ctx.moveTo(x - larg * 0.45, topo);
    ctx.lineTo(x + larg * 0.45, topo);
    ctx.lineTo(x + larg, e.base);
    ctx.lineTo(x - larg, e.base);
    ctx.closePath();
    ctx.fill();

    // raio principal com zigue-zague
    const raio = (cor, largura, desloc) => {
      ctx.strokeStyle = cor;
      ctx.lineWidth = largura;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.shadowColor = '#fff7b0';
      ctx.shadowBlur = 28;
      ctx.beginPath();
      const segs = 11;
      for (let i = 0; i <= segs; i += 1) {
        const f = i / segs;
        const y = topo + (e.y - topo) * f;
        const jitter = i === 0 || i === segs ? 0 : (Math.random() - 0.5) * 46 * (1 - f * 0.4);
        const px = x + jitter + desloc;
        if (i === 0) ctx.moveTo(px, y); else ctx.lineTo(px, y);
      }
      ctx.stroke();
    };
    raio(`rgba(255,240,120,${0.9 * alfa})`, 10, 0);
    raio(`rgba(255,255,255,${alfa})`, 4, 0);
    raio(`rgba(255,240,120,${0.6 * alfa})`, 5, -22);
    raio(`rgba(255,240,120,${0.6 * alfa})`, 5, 20);
    // ramificações
    for (let b = 0; b < 3; b += 1) {
      const by = topo + (e.y - topo) * (0.25 + b * 0.18);
      ctx.strokeStyle = `rgba(255,250,180,${0.7 * alfa})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, by);
      ctx.lineTo(x + (b % 2 === 0 ? -1 : 1) * (30 + b * 12), by + 34);
      ctx.lineTo(x + (b % 2 === 0 ? -1 : 1) * (42 + b * 14), by + 62);
      ctx.stroke();
    }
    // clarão no chão
    const g = ctx.createRadialGradient(x, e.base - 10, 2, x, e.base - 10, 130);
    g.addColorStop(0, `rgba(255,255,220,${0.85 * alfa})`);
    g.addColorStop(0.5, `rgba(255,220,100,${0.4 * alfa})`);
    g.addColorStop(1, 'rgba(255,220,100,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, e.base - 6, 130, 38, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    if (Math.random() < 0.8) this.faiscas(e.x, e.y, '#fff7b0', 3, 0.8);
  }

  _laminas(ctx, e, p) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const total = 9;
    for (let i = 0; i < total; i += 1) {
      const atraso = i * 0.07;
      const f = (p - atraso) / 0.42;
      if (f < 0 || f > 1) continue;
      const fx = e.x + (pseudo(i * 3.3) - 0.5) * 190;
      const alvoY = e.base - 20 - pseudo(i * 7.1) * 110;
      const y = alvoY - 460 * (1 - easeIn(f));
      const ang = 0.42 * e.dir + (pseudo(i * 9.2) - 0.5) * 0.16;
      const alfa = f > 0.82 ? Math.max(0, 1 - (f - 0.82) / 0.18) : 1;
      ctx.save();
      ctx.translate(fx, y);
      ctx.rotate(ang);
      ctx.globalAlpha = alfa;
      // rastro
      const tr = ctx.createLinearGradient(0, -90, 0, 6);
      tr.addColorStop(0, 'rgba(200,230,255,0)');
      tr.addColorStop(1, 'rgba(220,240,255,0.55)');
      ctx.fillStyle = tr;
      ctx.fillRect(-3, -90, 6, 96);
      // lâmina
      const g = ctx.createLinearGradient(-7, 0, 7, 0);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.5, '#dbeafe');
      g.addColorStop(1, '#64748b');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, 34);
      ctx.lineTo(8, 0);
      ctx.lineTo(6, -18);
      ctx.lineTo(-6, -18);
      ctx.lineTo(-8, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(-12, -22, 24, 5);
      ctx.fillStyle = '#5b3a1e';
      ctx.fillRect(-3, -46, 6, 24);
      ctx.shadowColor = '#bfe6ff';
      ctx.shadowBlur = 18;
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.moveTo(0, 34);
      ctx.lineTo(4, 0);
      ctx.lineTo(-4, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      if (f > 0.42 && f < 0.55) {
        this._add({ tipo: 'impacto', dur: 0.28, x: fx, y: alvoY, cor: '#cfe8ff', escala: 0.8 });
      }
    }
    ctx.restore();
  }

  _dreno(ctx, e, p) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const alfa = p < 0.15 ? p / 0.15 : (p > 0.75 ? Math.max(0, 1 - (p - 0.75) / 0.25) : 1);
    const raios = 4;
    for (let r = 0; r < raios; r += 1) {
      const fase = r * 1.57 + p * 3;
      ctx.strokeStyle = `rgba(168,85,247,${alfa * 0.85})`;
      ctx.lineWidth = 6 - r * 0.6;
      ctx.lineCap = 'round';
      ctx.shadowColor = '#a855f7';
      ctx.shadowBlur = 22;
      ctx.beginPath();
      const sx = e.origem.x;
      const sy = e.origem.y;
      const tx = e.alvo.x;
      const ty = e.alvo.y;
      for (let i = 0; i <= 16; i += 1) {
        const f = i / 16;
        const x = sx + (tx - sx) * f;
        const y = sy + (ty - sy) * f;
        const off = Math.sin(f * Math.PI) * Math.sin(f * 9 + fase) * 44;
        const nx = -(ty - sy);
        const ny = (tx - sx);
        const len = Math.hypot(nx, ny) || 1;
        const px = x + (nx / len) * off;
        const py = y + (ny / len) * off;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.strokeStyle = `rgba(240,200,255,${alfa * 0.7})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(e.origem.x, e.origem.y);
    ctx.lineTo(e.alvo.x, e.alvo.y);
    ctx.stroke();
    // orbes sombrios indo do alvo para o usuário
    for (let i = 0; i < 4; i += 1) {
      const f = (p * 1.6 + i * 0.25) % 1;
      const x = e.alvo.x + (e.origem.x - e.alvo.x) * f;
      const y = e.alvo.y + (e.origem.y - e.alvo.y) * f - Math.sin(f * Math.PI) * 40;
      const g = ctx.createRadialGradient(x, y, 1, x, y, 18);
      g.addColorStop(0, `rgba(230,180,255,${alfa})`);
      g.addColorStop(0.5, `rgba(168,85,247,${alfa * 0.8})`);
      g.addColorStop(1, 'rgba(120,40,200,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, 18, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _tempo(ctx, e, p, tt) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const alfa = Math.sin(Math.min(1, p) * Math.PI);
    // relógio girando no alto da arena
    ctx.save();
    ctx.translate(270, 250);
    ctx.strokeStyle = `rgba(160,220,255,${0.8 * alfa})`;
    ctx.lineWidth = 6;
    ctx.shadowColor = '#7dd3fc';
    ctx.shadowBlur = 20;
    ctx.beginPath();
    ctx.arc(0, 0, 52, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(-Math.PI / 2 + 1.5 + tt * 5) * 32, Math.sin(-Math.PI / 2 + 1.5 + tt * 5) * 32);
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(-Math.PI / 2 + tt * 16) * 42, Math.sin(-Math.PI / 2 + tt * 16) * 42);
    ctx.stroke();
    ctx.restore();

    // anéis de distorção ao redor do alvo
    for (let i = 0; i < 3; i += 1) {
      const r = 50 + i * 34 + ((tt * 80) % 34);
      ctx.strokeStyle = `rgba(125,211,252,${alfa * (0.6 - i * 0.15)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(e.x, e.y + 70, r, r * 0.4, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    // flocos de gelo/partículas paradas
    for (let i = 0; i < 12; i += 1) {
      const px = e.x + (pseudo(i * 3.7) - 0.5) * 220;
      const py = e.y + 40 - pseudo(i * 5.1) * 260;
      ctx.fillStyle = `rgba(190,235,255,${alfa * 0.7})`;
      ctx.beginPath();
      ctx.arc(px, py, 3 + pseudo(i) * 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _furia(ctx, e, p) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const alfa = p < 0.2 ? p / 0.2 : (p > 0.7 ? Math.max(0, 1 - (p - 0.7) / 0.3) : 1);
    const pul = 0.8 + Math.sin(p * 30) * 0.2;
    // aura vermelha ao redor do corpo
    const g = ctx.createRadialGradient(e.x, e.y, 10, e.x, e.y, 120);
    g.addColorStop(0, `rgba(255,90,60,${0.4 * alfa * pul})`);
    g.addColorStop(0.6, `rgba(230,40,40,${0.18 * alfa})`);
    g.addColorStop(1, 'rgba(200,20,20,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(e.x, e.y, 110, 150, 0, 0, Math.PI * 2);
    ctx.fill();
    // chamas vermelhas subindo
    for (let i = 0; i < 7; i += 1) {
      const fx = e.x + (pseudo(i * 4.4) - 0.5) * 90;
      const fase = (p * 2.4 + i * 0.3) % 1;
      const fy = e.y + 90 - fase * 230;
      const r = 16 * (1 - fase) + 4;
      const fg = ctx.createRadialGradient(fx, fy, 1, fx, fy, r);
      fg.addColorStop(0, `rgba(255,220,140,${alfa * (1 - fase)})`);
      fg.addColorStop(0.5, `rgba(255,80,40,${alfa * 0.7 * (1 - fase)})`);
      fg.addColorStop(1, 'rgba(200,20,20,0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(fx, fy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // anel vermelho no chão
    ctx.strokeStyle = `rgba(255,90,70,${alfa * 0.9})`;
    ctx.lineWidth = 5;
    ctx.shadowColor = '#ff3a2e';
    ctx.shadowBlur = 22;
    ctx.beginPath();
    ctx.ellipse(e.x, e.base, 96 * (0.7 + p * 0.5), 28 * (0.7 + p * 0.5), 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  _fortaleza(ctx, e, p) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const alfa = p < 0.14 ? p / 0.14 : (p > 0.78 ? Math.max(0, 1 - (p - 0.78) / 0.22) : 1);
    const cx = e.x;
    const cy = e.base - 118;
    const raio = 104 + Math.sin(p * 14) * 4;
    ctx.translate(cx, cy);
    ctx.shadowColor = e.cor;
    ctx.shadowBlur = 20;

    // hexágono externo
    const hexPath = (r, rot = 0) => {
      ctx.beginPath();
      for (let i = 0; i < 6; i += 1) {
        const a = rot + (i / 6) * Math.PI * 2;
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r * 1.12;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath();
    };
    hexPath(raio, Math.PI / 6);
    ctx.fillStyle = hexA(e.cor, 0.1 * alfa);
    ctx.fill();
    ctx.strokeStyle = hexA(e.cor, 0.95 * alfa);
    ctx.lineWidth = 5;
    ctx.stroke();
    hexPath(raio * 0.74, Math.PI / 6 + 0.3);
    ctx.strokeStyle = hexA('#c084fc', 0.7 * alfa);
    ctx.lineWidth = 3;
    ctx.stroke();
    // malha de hexágonos internos
    ctx.strokeStyle = hexA(e.cor, 0.38 * alfa);
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const x = Math.cos(a) * raio;
      const y = Math.sin(a) * raio * 1.12;
      hexPath(raio * 0.3, 0);
      ctx.save();
      ctx.translate(x * 0.5, y * 0.5);
      ctx.stroke();
      ctx.restore();
    }
    // faíscas subindo pela barreira
    for (let i = 0; i < 6; i += 1) {
      const f = (p * 1.6 + i / 6) % 1;
      const a = i * 1.05 + p * 2;
      const x = Math.cos(a) * raio * 0.94;
      const y = Math.sin(a) * raio * 1.05;
      ctx.fillStyle = hexA(e.cor, (1 - f) * alfa);
      ctx.beginPath();
      ctx.arc(x, y, 4 * (1 - f * 0.5), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _eclipse(ctx, e, p) {
    const alvo = e.alvo;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    // disco de eclipse escuro com coroa violeta
    if (p < 0.75) {
      const f = Math.min(1, p / 0.3);
      const raio = 150 * f;
      const alfa = p > 0.5 ? Math.max(0, 1 - (p - 0.5) / 0.25) : 1;
      const g = ctx.createRadialGradient(alvo.x, alvo.y - 60, 2, alvo.x, alvo.y - 60, raio);
      g.addColorStop(0, `rgba(8,4,18,${0.92 * alfa})`);
      g.addColorStop(0.55, `rgba(40,16,70,${0.85 * alfa})`);
      g.addColorStop(0.72, `rgba(180,92,255,${0.85 * alfa})`);
      g.addColorStop(0.85, `rgba(120,50,220,${0.35 * alfa})`);
      g.addColorStop(1, 'rgba(90,30,180,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(alvo.x, alvo.y - 60, raio, 0, Math.PI * 2);
      ctx.fill();
      // anel coroa
      ctx.strokeStyle = `rgba(230,190,255,${alfa * 0.9})`;
      ctx.lineWidth = 5;
      ctx.shadowColor = '#a855f7';
      ctx.shadowBlur = 30;
      ctx.beginPath();
      ctx.arc(alvo.x, alvo.y - 60, raio * 0.72, 0, Math.PI * 2);
      ctx.stroke();
    }
    // cortes cruzados violetas
    const cortes = [
      { a0: 0.02, a1: 0.34, ang: -0.62 },
      { a0: 0.14, a1: 0.46, ang: 0.58 },
      { a0: 0.26, a1: 0.58, ang: -0.22 },
      { a0: 0.36, a1: 0.68, ang: 0.2 }
    ];
    cortes.forEach((c) => {
      if (p < c.a0 || p > c.a1) return;
      const f = (p - c.a0) / (c.a1 - c.a0);
      const alfa = 1 - f;
      const prog = easeOut(f);
      ctx.save();
      ctx.translate(alvo.x, alvo.y - 60);
      ctx.rotate(c.ang);
      const comp = 170;
      const x0 = -comp + comp * 2 * (1 - prog) * 0.5;
      ctx.strokeStyle = `rgba(200,140,255,${alfa * 0.95})`;
      ctx.lineWidth = 16 * (1 - f * 0.6);
      ctx.lineCap = 'round';
      ctx.shadowColor = '#a855f7';
      ctx.shadowBlur = 28;
      ctx.beginPath();
      ctx.moveTo(x0 - comp * 0.2, 0);
      ctx.quadraticCurveTo(x0, -8, x0 + comp * (0.5 + prog * 0.6), 0);
      ctx.stroke();
      ctx.strokeStyle = `rgba(255,255,255,${alfa})`;
      ctx.lineWidth = 5 * (1 - f * 0.5);
      ctx.beginPath();
      ctx.moveTo(x0 - comp * 0.15, 0);
      ctx.quadraticCurveTo(x0, -4, x0 + comp * (0.45 + prog * 0.55), 0);
      ctx.stroke();
      ctx.restore();
    });
    ctx.restore();

    // explosão final
    if (p > 0.6 && p < 0.9) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const fp = (p - 0.6) / 0.3;
      const r = 240 * easeOut(fp);
      const alfa = 1 - fp;
      const g = ctx.createRadialGradient(alvo.x, alvo.y - 40, 4, alvo.x, alvo.y - 40, r);
      g.addColorStop(0, `rgba(255,255,255,${alfa})`);
      g.addColorStop(0.4, `rgba(190,120,255,${0.8 * alfa})`);
      g.addColorStop(1, 'rgba(120,40,220,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(alvo.x, alvo.y - 40, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(220,170,255,${alfa})`;
      ctx.lineWidth = 12 * alfa + 2;
      ctx.shadowColor = '#a855f7';
      ctx.shadowBlur = 30;
      ctx.beginPath();
      ctx.arc(alvo.x, alvo.y - 40, r * 0.96, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  _rosa(ctx, e, p) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const alfa = Math.sin(Math.min(1, p) * Math.PI);
    const g = ctx.createRadialGradient(e.x, e.y, 10, e.x, e.y, 260);
    g.addColorStop(0, `rgba(255,140,190,${0.25 * alfa})`);
    g.addColorStop(1, 'rgba(255,100,160,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(e.x, e.y, 260, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
