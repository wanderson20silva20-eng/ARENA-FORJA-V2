// Compositor Stickman Neon 2.5D (Canvas 2D).
// Desenha os lutadores do palco (Forja, VS, Batalha e Vitória), os retratos do HUD (64x64)
// e o retrato da revelação da Forja (148x148).
//
// Camadas:
//  - cache (_obterSprite): corpo, cabeça, armadura, cinto, detalhes de raça, asas, cauda, capa e halo.
//  - ao vivo: pernas, braços, arma, núcleo, expressão, símbolo do golpe, tilt, pulo, flash e silhueta.
// Também aceita PNGs opcionais via assets/manifest.json (sem quebrar se faltarem).

import { ARMADURAS_VISUAL } from '../data/catalog.js';

const CW = 360;   // largura lógica do sprite
const CH = 390;   // altura lógica do sprite
const AX = 180;   // âncora X (centro dos pés)
const AY = 372;   // âncora Y (linha dos pés)
const ALTURA_BASE = 230;

// Proporções do stickman (coordenadas locais, pés em 0,0, y para cima é negativo).
const CAB_Y = -194;   // centro da cabeça
const CAB_R = 34;
const OMBRO_Y = -148;
const QUADRIL_Y = -84;
const PESCOCO_Y = -160;

// ---------- utilitários ----------
function hexParaRgb(hex) {
  let h = String(hex || '#ffffff').replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h, 16);
  if (Number.isNaN(n)) return { r: 255, g: 255, b: 255 };
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}
function hexA(hex, a) {
  const { r, g, b } = hexParaRgb(hex);
  return `rgba(${r},${g},${b},${a})`;
}
function misturar(hex, alvo, f) {
  const c1 = hexParaRgb(hex);
  const c2 = hexParaRgb(alvo);
  const r = Math.round(c1.r + (c2.r - c1.r) * f);
  const g = Math.round(c1.g + (c2.g - c1.g) * f);
  const b = Math.round(c1.b + (c2.b - c1.b) * f);
  return `rgb(${r},${g},${b})`;
}
const escurecer = (hex, f) => misturar(hex, '#0a0812', f);

function elipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, Math.PI * 2);
}

// Volta ao repouso com um leve excesso (overshoot) e assenta.
function easeOutBack(k, c1 = 1.4) {
  const c3 = c1 + 1;
  const m = k - 1;
  return 1 + c3 * m * m * m + c1 * m * m;
}

export class CharacterRenderer {
  constructor(manifest = null) {
    this.manifest = manifest || {};
    this.cache = new Map();
    this.limiteCache = 64;
    this.q = 1;
    this.tmp = document.createElement('canvas'); // quadro composto do lutador
    this.imagens = new Map();
    this._definirQualidade();
  }

  _definirQualidade() {
    const dpr = (typeof window !== 'undefined' && window.devicePixelRatio) || 1;
    this.q = Math.min(2, Math.max(1, dpr));
    this.tmp.width = Math.round(CW * this.q);
    this.tmp.height = Math.round(CH * this.q);
  }

  // Registra o manifest e pré-carrega imagens opcionais (silencioso se falharem).
  definirManifest(manifest) {
    this.manifest = manifest || {};
    this.cache.clear();
    const chars = (this.manifest && this.manifest.characters) || {};
    Object.keys(chars).forEach((id) => this._carregarImagem(id, chars[id]));
  }

  _carregarImagem(id, url) {
    try {
      if (!url) return;
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        // Chroma-key: remove fundo magenta (#ff00ff) para PNGs com fundo sólido.
        const c = document.createElement('canvas');
        c.width = img.naturalWidth || img.width;
        c.height = img.naturalHeight || img.height;
        const cx = c.getContext('2d');
        cx.drawImage(img, 0, 0);
        try {
          const data = cx.getImageData(0, 0, c.width, c.height);
          const px = data.data;
          for (let i = 0; i < px.length; i += 4) {
            const r = px[i], g = px[i + 1], b = px[i + 2];
            if (r > 180 && g < 90 && b > 180) px[i + 3] = 0;
          }
          cx.putImageData(data, 0, 0);
        } catch (e) { /* CORS: mantém imagem original */ }
        this.imagens.set(id, c);
        this.cache.clear();
      };
      img.onerror = () => {};
      img.src = url;
    } catch (e) { /* silencioso */ }
  }

  _imagemDoLutador(fighter) {
    if (!this.manifest || !this.manifest.characters) return null;
    const ids = [];
    if (fighter.raca1) ids.push(fighter.raca1.id);
    if (fighter.raca2 && fighter.raca1) ids.push(`${fighter.raca1.id}_${fighter.raca2.id}`);
    if (fighter.raca2) ids.push(fighter.raca2.id);
    for (let i = 0; i < ids.length; i += 1) {
      if (this.manifest.characters[ids[i]]) {
        const img = this.imagens.get(ids[i]);
        const w = (img && (img.naturalWidth || img.width)) || 0;
        if (img && w > 0) return img;
      }
    }
    return null;
  }

  _chave(fighter) {
    const r1 = fighter.raca1 ? fighter.raca1.id : 'x';
    const r2 = fighter.raca2 ? fighter.raca2.id : '';
    const arma = fighter.arma ? fighter.arma.tipo : 'punhos';
    const armadura = fighter.armadura ? fighter.armadura.id : 'couro';
    const poder = fighter.poder ? fighter.poder.cor : '';
    const estilo = fighter.estilo ? fighter.estilo.id : '';
    const golpe = fighter.golpe ? fighter.golpe.id : '';
    return `${r1}|${r2}|${arma}|${armadura}|${poder}|${estilo}|${golpe}`;
  }

  corAura(fighter) {
    if (fighter.raca1 && fighter.raca1.visual && fighter.raca1.visual.aura) return fighter.raca1.visual.aura;
    if (fighter.raca2 && fighter.raca2.visual && fighter.raca2.visual.aura) return fighter.raca2.visual.aura;
    if (fighter.poder && fighter.poder.id !== 'sem' && fighter.poder.cor) return fighter.poder.cor;
    return '#ffb454';
  }

  _configVisual(fighter) {
    const v1 = (fighter.raca1 && fighter.raca1.visual) || {};
    const v2 = (fighter.raca2 && fighter.raca2.visual) || {};
    const armaduraId = fighter.armadura ? fighter.armadura.id : 'couro';
    const pal = ARMADURAS_VISUAL[armaduraId] || ARMADURAS_VISUAL.ferro;
    const corpo = v1.corpo || 'normal';
    const poderCor = (fighter.poder && fighter.poder.id !== 'sem' && fighter.poder.cor) || pal.glow;
    const armaTipo = fighter.arma ? fighter.arma.tipo : 'punhos';
    const armaCor = (fighter.arma && fighter.arma.cor) || '#cfd6e6';
    const escalas = { esguio: 0.84, normal: 1, atletico: 1.05, parrudo: 1.15, bruto: 1.26, pedra: 1.3, osso: 0.72, esfarrapado: 0.95, slime: 1.0, sombra: 0.95 };
    const coresCorpo = { osso: '#e6e2d6', pedra: '#4b4d57', esfarrapado: '#1a1a22', slime: '#14524a', sombra: '#0d0d15' };
    const neonArmas = armaTipo === 'amaldicoada' || armaTipo === 'cajado' || armaTipo === 'grimorio' || armaTipo === 'sinos' || armaTipo === 'leques';
    const pref = (a, b) => a || b || null;
    const flag = (k) => !!(v1[k] || v2[k]);
    return {
      v1, v2, armaduraId, pal, corpo, poderCor, neon: poderCor,
      corCorpo: coresCorpo[corpo] || '#0d0d15',
      corpoEsc: escalas[corpo] || 1,
      olhos: v1.olhos || v2.olhos || '#ffe9a8',
      cinto: (fighter.estilo && fighter.estilo.cor) || '#e8b25c',
      orelhas: v1.orelhas || v2.orelhas || 'redondas',
      chifres: pref(v1.chifres, v2.chifres),
      asas: pref(v1.asas, v2.asas),
      cauda: pref(v1.cauda, v2.cauda),
      halo: flag('halo'), chapeu: flag('chapeu'), elmoAsas: flag('elmoAsas'),
      ciclope: flag('ciclope'), mascara: flag('mascara'), barba: flag('barba'),
      presas: flag('presas'), escamas: flag('escamas'), pelo: flag('pelo'), capa: flag('capa'),
      cabelo: v1.cabelo || '#4a3423',
      armaTipo, armaCor, armaNeon: neonArmas ? armaCor : poderCor,
      golpe: fighter.golpe ? { cor: fighter.golpe.cor || '#ffd76a', tipo: fighter.golpe.tipo || 'dano' } : null,
      valquiria: !!(v1.valquiria || v2.valquiria)
    };
  }

  // ---------- cache estático: corpo + armadura + detalhes de raça ----------
  _obterSprite(fighter) {
    const chave = this._chave(fighter);
    if (this.cache.has(chave)) return this.cache.get(chave);
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(CW * this.q);
    canvas.height = Math.round(CH * this.q);
    const c = canvas.getContext('2d');
    c.setTransform(this.q, 0, 0, this.q, 0, 0);
    c.translate(AX, AY);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    this._desenharEstatico(c, this._configVisual(fighter));
    this._aplicarVolume(c);
    this.cache.set(chave, canvas);
    if (this.cache.size > this.limiteCache) {
      const primeira = this.cache.keys().next().value;
      this.cache.delete(primeira);
    }
    return canvas;
  }

  // Luz quente à esquerda e sombra à direita/embaixo: dá volume ao sprite sem custo por quadro.
  _aplicarVolume(c) {
    c.save();
    c.globalCompositeOperation = 'source-atop';
    const g = c.createLinearGradient(-150, 0, 150, 0);
    g.addColorStop(0, 'rgba(255, 238, 205, 0.16)');
    g.addColorStop(0.22, 'rgba(255, 238, 205, 0.04)');
    g.addColorStop(0.5, 'rgba(0, 0, 0, 0)');
    g.addColorStop(0.82, 'rgba(14, 8, 30, 0.14)');
    g.addColorStop(1, 'rgba(14, 8, 30, 0.34)');
    c.fillStyle = g;
    c.fillRect(-AX, -AY, CW, CH);
    const gv = c.createLinearGradient(0, -AY, 0, 0);
    gv.addColorStop(0, 'rgba(14, 8, 30, 0)');
    gv.addColorStop(0.72, 'rgba(14, 8, 30, 0)');
    gv.addColorStop(1, 'rgba(14, 8, 30, 0.3)');
    c.fillStyle = gv;
    c.fillRect(-AX, -AY, CW, CH);
    c.restore();
  }

  // Camada escura deslocada atrás do sprite: simula a espessura do corpo (efeito 2.5D).
  _obterSpriteVolume(fighter) {
    const chave = `vol|${this._chave(fighter)}`;
    if (this.cache.has(chave)) return this.cache.get(chave);
    const spr = this._obterSprite(fighter);
    const canvas = document.createElement('canvas');
    canvas.width = spr.width;
    canvas.height = spr.height;
    const c = canvas.getContext('2d');
    c.drawImage(spr, 0, 0);
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = 'rgba(16, 9, 32, 0.96)';
    c.fillRect(0, 0, canvas.width, canvas.height);
    this.cache.set(chave, canvas);
    if (this.cache.size > this.limiteCache) {
      const primeira = this.cache.keys().next().value;
      this.cache.delete(primeira);
    }
    return canvas;
  }

  // ---------- primitivas de desenho (coordenadas locais) ----------
  // Traço com núcleo escuro e contorno neon com brilho.
  _tracoNeon(c, pathFn, larg, cor, neon, blur = 12) {
    c.save();
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.shadowColor = neon;
    c.shadowBlur = blur;
    c.strokeStyle = neon;
    c.lineWidth = larg + 9;
    c.beginPath(); pathFn(c); c.stroke();
    c.shadowBlur = 0;
    c.shadowColor = 'transparent';
    c.strokeStyle = cor;
    c.lineWidth = larg;
    c.beginPath(); pathFn(c); c.stroke();
    c.restore();
  }

  _capsula(c, x1, y1, x2, y2, larg, cfg, cor) {
    this._tracoNeon(c, (g) => { g.moveTo(x1, y1); g.lineTo(x2, y2); }, larg, cor || cfg.corCorpo, cfg.neon);
  }

  _forma(c, pathFn, cfg, o = {}) {
    const neon = o.neon || cfg.neon;
    c.save();
    c.shadowColor = neon;
    c.shadowBlur = o.blur !== undefined ? o.blur : 12;
    c.beginPath(); pathFn(c); c.closePath();
    c.fillStyle = o.cor || cfg.corCorpo;
    c.fill();
    c.shadowBlur = 0;
    c.shadowColor = 'transparent';
    c.strokeStyle = neon;
    c.lineWidth = o.linha !== undefined ? o.linha : 5;
    c.stroke();
    c.restore();
  }

  _rr(c, x, y, w, h, r) {
    const raio = Math.min(r, w / 2, h / 2);
    c.moveTo(x + raio, y);
    c.lineTo(x + w - raio, y);
    c.quadraticCurveTo(x + w, y, x + w, y + raio);
    c.lineTo(x + w, y + h - raio);
    c.quadraticCurveTo(x + w, y + h, x + w - raio, y + h);
    c.lineTo(x + raio, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - raio);
    c.lineTo(x, y + raio);
    c.quadraticCurveTo(x, y, x + raio, y);
  }

  // ---------- camada estática ----------
  _desenharEstatico(c, cfg) {
    const esc = cfg.corpoEsc;
    const neon = cfg.neon;

    // atrás do corpo
    if (cfg.capa) this._capa(c, cfg);
    if (cfg.asas) this._asas(c, cfg);
    if (cfg.cauda) this._cauda(c, cfg);
    if (cfg.halo) this._halo(c, cfg);

    // pescoço
    this._capsula(c, 0, PESCOCO_Y - 6, 0, -152, 13 * esc, cfg);

    // tronco
    if (cfg.corpo === 'slime') {
      this._forma(c, (g) => { g.ellipse(0, -118, 34 * esc, 42 * esc, 0, 0, Math.PI * 2); }, cfg, { cor: cfg.corCorpo });
      // gotas na base
      [-22, 0, 22].forEach((x, i) => {
        const y = -80 - (i === 1 ? 4 : 0);
        this._forma(c, (g) => { g.ellipse(x * esc, y, 7, 9 + (i === 1 ? 4 : 0), 0, 0, Math.PI * 2); }, cfg, { cor: cfg.corCorpo, linha: 3.5, blur: 8 });
      });
    } else {
      this._capsula(c, 0, -138, 0, -98, 30 * esc, cfg);
    }

    // armadura (padrão no tronco)
    if (cfg.corpo !== 'slime') this._desenharArmadura(c, cfg, esc);

    // ombreiras
    if (cfg.armaduraId !== 'semArmadura' && cfg.corpo !== 'slime') {
      [-1, 1].forEach((sx) => {
        this._forma(c, (g) => { g.arc(sx * 19 * esc, -147, 9.5, 0, Math.PI * 2); }, cfg, {
          cor: cfg.pal.base, neon, linha: 3.5, blur: 8, alpha: 1
        });
      });
    }

    // cinto de energia
    c.save();
    c.shadowColor = cfg.cinto;
    c.shadowBlur = 10;
    c.strokeStyle = cfg.cinto;
    c.lineWidth = 5.5;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-20 * esc, -88);
    c.lineTo(20 * esc, -88);
    c.stroke();
    c.restore();

    // detalhes de corpo (raças)
    if (cfg.escamas) {
      c.save();
      c.strokeStyle = hexA(cfg.neon, 0.55);
      c.lineWidth = 2;
      for (let i = 0; i < 3; i += 1) {
        const y = -130 + i * 13;
        c.beginPath();
        c.arc(-6 * esc, y, 8, Math.PI * 0.05, Math.PI * 0.95);
        c.stroke();
        c.beginPath();
        c.arc(6 * esc, y, 8, Math.PI * 0.05, Math.PI * 0.95);
        c.stroke();
      }
      c.restore();
    }
    if (cfg.pelo) {
      c.save();
      c.strokeStyle = escurecer(cfg.cabelo, 0.1);
      c.lineWidth = 2.4;
      c.lineCap = 'round';
      [-1, 1].forEach((sx) => {
        for (let i = 0; i < 3; i += 1) {
          const y = -134 + i * 10;
          c.beginPath();
          c.moveTo(sx * 12 * esc, y);
          c.lineTo(sx * 22 * esc, y + 4);
          c.stroke();
        }
      });
      c.restore();
    }
    if (cfg.corpo === 'esfarrapado') {
      // barra rasgada do tronco
      [-16, -4, 8].forEach((x, i) => {
        this._forma(c, (g) => {
          g.moveTo(x * esc, -86);
          g.lineTo((x + 7) * esc, -86);
          g.lineTo((x + 2) * esc, -70 - (i % 2) * 5);
        }, cfg, { blur: 6, linha: 3 });
      });
    }

    // cabeça
    this._forma(c, (g) => { g.arc(0, CAB_Y, CAB_R * (cfg.corpo === 'slime' ? 1.08 : 1), 0, Math.PI * 2); }, cfg);

    // detalhes de raça (em silhueta preta com contorno neon)
    this._detalhesCabeca(c, cfg);
  }

  _detalhesCabeca(c, cfg) {
    const neon = cfg.neon;
    const o = { cor: cfg.corCorpo, neon, linha: 4.5, blur: 10 };

    // orelhas
    [-1, 1].forEach((sx) => {
      const t = cfg.orelhas;
      if (t === 'pontudas') {
        this._forma(c, (g) => { g.moveTo(sx * 31, CAB_Y - 8); g.lineTo(sx * 33, CAB_Y + 8); g.lineTo(sx * 55, CAB_Y - 20); }, cfg, o);
      } else if (t === 'compridas') {
        this._forma(c, (g) => { g.moveTo(sx * 31, CAB_Y - 6); g.lineTo(sx * 35, CAB_Y + 12); g.lineTo(sx * 68, CAB_Y - 32); }, cfg, o);
      } else if (t === 'lobo' || t === 'raposa') {
        this._forma(c, (g) => { g.moveTo(sx * 10, CAB_Y - 30); g.lineTo(sx * 25, CAB_Y - 28); g.lineTo(sx * 22, CAB_Y - 60); }, cfg, o);
      } else if (t === 'barbatanas') {
        this._forma(c, (g) => { g.moveTo(sx * 29, CAB_Y - 4); g.lineTo(sx * 33, CAB_Y + 18); g.lineTo(sx * 62, CAB_Y + 6); }, cfg, o);
      }
    });

    // chifres
    if (cfg.chifres) {
      const tipo = cfg.chifres;
      [-1, 1].forEach((sx) => {
        if (tipo === 'curvos') {
          this._forma(c, (g) => {
            g.moveTo(sx * 12, CAB_Y - 30);
            g.quadraticCurveTo(sx * 24, CAB_Y - 52, sx * 44, CAB_Y - 64);
            g.quadraticCurveTo(sx * 28, CAB_Y - 44, sx * 26, CAB_Y - 30);
          }, cfg, o);
        } else {
          const alto = tipo === 'grandes' ? 50 : 26;
          const fora = tipo === 'grandes' ? 46 : 24;
          this._forma(c, (g) => {
            g.moveTo(sx * 8, CAB_Y - 30);
            g.lineTo(sx * 26, CAB_Y - 30);
            g.lineTo(sx * fora, CAB_Y - 30 - alto);
          }, cfg, o);
        }
      });
    }

    // chapéu de bruxa
    if (cfg.chapeu) {
      this._forma(c, (g) => { g.ellipse(0, CAB_Y - 26, 52, 9, 0, 0, Math.PI * 2); }, cfg, { cor: '#1a1024', neon, linha: 4, blur: 10 });
      this._forma(c, (g) => {
        g.moveTo(-40, CAB_Y - 28);
        g.lineTo(14, CAB_Y - 96);
        g.lineTo(40, CAB_Y - 28);
      }, cfg, { cor: '#1a1024', neon, linha: 4.5, blur: 10 });
    }

    // elmo com asas (Valquíria)
    if (cfg.elmoAsas) {
      [-1, 1].forEach((sx) => {
        this._forma(c, (g) => {
          g.moveTo(sx * 32, CAB_Y - 20);
          g.lineTo(sx * 60, CAB_Y - 56);
          g.lineTo(sx * 50, CAB_Y - 22);
          g.lineTo(sx * 60, CAB_Y - 6);
        }, cfg, { cor: '#e3e6f2', neon, linha: 4, blur: 10 });
      });
      this._forma(c, (g) => {
        g.arc(0, CAB_Y - 4, 37, Math.PI * 1.02, Math.PI * 1.98);
        g.lineTo(30, CAB_Y - 16);
        g.lineTo(-30, CAB_Y - 16);
      }, cfg, { cor: '#8a8fa6', neon, linha: 4.5, blur: 10 });
    }

    // máscara ninja
    if (cfg.mascara) {
      this._forma(c, (g) => this._rr(g, -35, CAB_Y - 2, 70, 22, 7), cfg, { cor: '#0a0a12', neon, linha: 3, blur: 8 });
      this._tracoNeon(c, (g) => { g.moveTo(33, CAB_Y + 8); g.lineTo(60, CAB_Y + 2); g.lineTo(72, CAB_Y + 8); }, 4, '#0a0a12', neon, 8);
    }

    // barba (anão)
    if (cfg.barba) {
      this._forma(c, (g) => {
        g.moveTo(-22, CAB_Y + 16);
        g.quadraticCurveTo(-20, CAB_Y + 50, 0, CAB_Y + 56);
        g.quadraticCurveTo(20, CAB_Y + 50, 22, CAB_Y + 16);
      }, cfg, { cor: cfg.cabelo, neon, linha: 3.5, blur: 8 });
    }
  }

  _desenharArmadura(c, cfg, esc) {
    if (cfg.armaduraId === 'semArmadura') return;
    const pal = cfg.pal;
    const neon = cfg.neon;
    const id = cfg.armaduraId;
    const meia = 15 * esc;
    const topo = -153;
    const base = -81;

    c.save();
    c.beginPath();
    this._rr(c, -meia, topo, meia * 2, base - topo, 12 * esc);
    c.clip();

    const linha = (x1, y1, x2, y2, cor, w = 2.6, brilho = 0) => {
      c.save();
      if (brilho) { c.shadowColor = cor; c.shadowBlur = brilho; }
      c.strokeStyle = cor;
      c.lineWidth = w;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(x1, y1);
      c.lineTo(x2, y2);
      c.stroke();
      c.restore();
    };

    if (id === 'couro') {
      linha(-meia, -132, meia, -128, pal.light, 2.6);
      linha(-meia, -114, meia, -110, pal.light, 2.6);
    } else if (id === 'ferro' || id === 'aco') {
      linha(-meia, -140, meia, -136, pal.light, 2.8);
      linha(-meia, -122, meia, -118, pal.light, 2.8);
      linha(0, -150, 0, -84, pal.light, 3);
    } else if (id === 'cristal') {
      linha(-meia, -140, meia, -126, pal.light, 2.6, 8);
      linha(-meia, -122, meia, -108, pal.light, 2.6, 8);
      linha(-meia, -104, meia, -90, pal.light, 2.6, 8);
      this._forma(c, (g) => { g.moveTo(0, -138); g.lineTo(7, -126); g.lineTo(0, -114); g.lineTo(-7, -126); }, cfg, { cor: 'transparent', neon: pal.glow, linha: 2.4, blur: 10 });
    } else if (id === 'dourada') {
      linha(-meia, -138, meia, -134, pal.light, 2.8, 8);
      linha(-meia, -104, meia, -100, pal.light, 2.8, 8);
      [-6, 0, 6].forEach((x) => { this._forma(c, (g) => { g.arc(x, -120, 3.4, 0, Math.PI * 2); }, cfg, { cor: pal.light, neon: pal.glow, linha: 2, blur: 8 }); });
    } else if (id === 'obsidiana') {
      linha(-meia, -128, 0, -140, pal.light, 3, 6);
      linha(0, -140, meia, -128, pal.light, 3, 6);
      linha(-meia, -108, 0, -120, pal.light, 3, 6);
      linha(0, -120, meia, -108, pal.light, 3, 6);
    } else if (id === 'runas' || id === 'mitica') {
      [-142, -124, -106].forEach((y, i) => {
        this._forma(c, (g) => { g.moveTo(0, y - 7); g.lineTo(6, y); g.lineTo(0, y + 7); g.lineTo(-6, y); }, cfg, { cor: 'transparent', neon: pal.glow, linha: 2.4, blur: 10 });
        if (id === 'mitica') { linha(-meia, y + (i === 0 ? 4 : 6), -8, y + 2, pal.glow, 1.6, 6); linha(8, y + 2, meia, y + 4, pal.glow, 1.6, 6); }
      });
    } else if (id === 'valquiria') {
      linha(-meia, -140, 0, -130, pal.light, 2.6, 8);
      linha(0, -130, meia, -140, pal.light, 2.6, 8);
      linha(-meia, -112, 0, -102, pal.light, 2.6, 8);
      linha(0, -102, meia, -112, pal.light, 2.6, 8);
      linha(0, -146, 0, -88, pal.light, 2.4, 8);
    } else {
      linha(-meia, -132, meia, -128, pal.light, 2.6);
    }
    c.restore();
  }

  _capa(c, cfg) {
    const neon = cfg.neon;
    [-1, 1].forEach((sx) => {
      this._forma(c, (g) => {
        g.moveTo(sx * 24, -150);
        g.quadraticCurveTo(sx * 44, -100, sx * 54, -36);
        g.lineTo(sx * 34, -48);
        g.lineTo(sx * 30, -30);
        g.lineTo(sx * 18, -50);
        g.quadraticCurveTo(sx * 20, -100, sx * 12, -146);
      }, cfg, { cor: '#150f22', neon, linha: 3.5, blur: 8 });
    });
  }

  _asas(c, cfg) {
    const tipo = cfg.asas;
    const neon = cfg.neon;
    const cor = tipo === 'fada' ? hexA(neon, 0.22) : '#191024';
    const linha = tipo === 'fada' ? 3.5 : 4.5;
    [-1, 1].forEach((sx) => {
      if (tipo === 'morcego' || tipo === 'dragao') {
        this._forma(c, (g) => {
          g.moveTo(sx * 20, -140);
          g.lineTo(sx * 92, -190);
          g.lineTo(sx * 76, -150);
          g.lineTo(sx * 100, -130);
          g.lineTo(sx * 66, -116);
          g.lineTo(sx * 82, -92);
          g.lineTo(sx * 22, -102);
        }, cfg, { cor, neon, linha, blur: 10 });
        if (tipo === 'dragao') {
          this._tracoNeon(c, (g) => { g.moveTo(sx * 26, -132); g.lineTo(sx * 86, -180); }, 2, cor, hexA(neon, 0.7), 4);
          this._tracoNeon(c, (g) => { g.moveTo(sx * 28, -122); g.lineTo(sx * 92, -132); }, 2, cor, hexA(neon, 0.7), 4);
        }
      } else {
        const k = tipo === 'fada' ? 0.82 : 1;
        this._forma(c, (g) => {
          g.moveTo(sx * 20 * k, -146 * k);
          g.quadraticCurveTo(sx * 60 * k, -196 * k, sx * 96 * k, -170 * k);
          g.quadraticCurveTo(sx * 78 * k, -150 * k, sx * 88 * k, -120 * k);
          g.quadraticCurveTo(sx * 60 * k, -132 * k, sx * 62 * k, -102 * k);
          g.quadraticCurveTo(sx * 38 * k, -118 * k, sx * 22 * k, -104 * k);
        }, cfg, { cor, neon, linha, blur: 10 });
      }
    });
  }

  _cauda(c, cfg) {
    const neon = cfg.neon;
    const n = cfg.cauda === 'multi' ? 3 : 1;
    for (let i = 0; i < n; i += 1) {
      const off = n === 1 ? 0 : (i - 1) * 14;
      this._tracoNeon(c, (g) => {
        g.moveTo(12, -96 + off * 0.3);
        g.quadraticCurveTo(46, -92 + off, 56 + off * 0.6, -138 - off * 0.8);
      }, 8, cfg.corpo === 'sombra' ? '#0d0d15' : cfg.cabelo, neon, 10);
    }
  }

  _halo(c, cfg) {
    c.save();
    c.shadowColor = '#ffe9a8';
    c.shadowBlur = 14;
    c.strokeStyle = '#ffe9a8';
    c.lineWidth = 5;
    c.beginPath();
    c.ellipse(0, CAB_Y - 62, 32, 9, 0, 0, Math.PI * 2);
    c.stroke();
    c.restore();
  }

  // Pose ao vivo: escolhe a animação pela prioridade (golpe/especial > dano > esquiva > repouso).
  // Devolve ângulos dos braços, da arma, flexão das pernas, inclinação do corpo e agachamento.
  _pose(cfg, opts) {
    const repouso = 0.42;
    const phiRest = this._phiRepouso(cfg.armaTipo);
    const t = opts.t || 0;
    const seed = opts.seed || 0;
    const atk = opts.ataque || 0;
    const fa = atk > 0 ? Math.max(0, Math.min(1, opts.ataqueFase !== undefined ? opts.ataqueFase : 1 - atk / 0.5)) : 0;
    const fadiga = Math.max(0, Math.min(1, opts.fadiga || 0));
    const resp = Math.sin(t * (2.6 + fadiga * 3.0) + seed);
    const passo = opts.andando ? Math.sin(t * 16 + seed) : 0;
    const dano = opts.dano || 0;
    const esq = opts.esquiva || 0;
    const dir = opts.dir || 1;
    const tipo = cfg.armaTipo;
    const aDistancia = tipo === 'arco' || tipo === 'besta' || tipo === 'cajado' || tipo === 'grimorio';

    if (atk > 0) {
      let g;
      if (opts.especial > 0) g = this._poseEspecial(fa, phiRest);
      else if (aDistancia) g = this._poseDistancia(tipo, fa, phiRest);
      else g = this._angulosGolpe(fa, phiRest);
      return { angR: g.angR, angL: g.angL, phi: g.phi, flex: g.flex, corpo: g.corpo * dir, crouch: g.crouch, resp, fadiga };
    }
    if (dano > 0.05) {
      const k = Math.min(1, dano);
      return {
        angR: repouso + 1.05 * k, angL: -repouso - 1.15 * k, phi: phiRest - 0.55 * k,
        flex: 0.34 * k, corpo: -0.05 * k * dir, crouch: 5 * k, resp, fadiga
      };
    }
    if (esq > 0.05) {
      const k = Math.min(1, esq / 0.4);
      return {
        angR: repouso + 0.55 * k, angL: -1.25 - 0.25 * k, phi: phiRest - 0.4 * k,
        flex: 0.42 * k, corpo: 0, crouch: 12 * k, resp, fadiga
      };
    }
    // Guarda em repouso: braço da arma um pouco à frente, outra mão protegendo o peito.
    const amp = 0.04 + 0.05 * fadiga;
    const guarda = opts.pose === 'dead' ? 0 : 1;
    return {
      angR: repouso + 0.08 * guarda + resp * amp - passo * 0.4 + fadiga * 0.12,
      angL: -repouso - 0.14 * guarda - resp * amp + passo * 0.4 - fadiga * 0.12,
      phi: phiRest + fadiga * 0.2,
      flex: 0.04 + 0.05 * guarda + fadiga * 0.14 - Math.abs(passo) * 0.12,
      corpo: (opts.andando ? (opts.andandoDir || 0) * 0.14 : 0) + fadiga * 0.05 * dir,
      crouch: 0, resp, fadiga
    };
  }

  // Pose de ataque à distância (arco, besta, cajado e grimório).
  // fa 0,00-0,30: mira / carrega; 0,30-0,44: disparo com recuo; 0,44-1,00: volta ao repouso.
  _poseDistancia(tipo, fa, phiRest = 0.35) {
    const R = 0.42;
    const arco = tipo === 'arco';
    const besta = tipo === 'besta';
    const cajado = tipo === 'cajado';
    if (fa < 0.30) {
      const k = 1 - Math.pow(1 - fa / 0.30, 2.4);
      if (arco) return { angR: R + 0.66 * k, angL: -R + 2.0 * k, phi: phiRest, flex: 0.2 * k, corpo: -0.08 * k, crouch: 5 * k };
      if (besta) return { angR: R + 0.75 * k, angL: -R + 1.95 * k, phi: phiRest, flex: 0.17 * k, corpo: -0.06 * k, crouch: 4 * k };
      if (cajado) return { angR: R + 1.45 * k, angL: -R - 0.45 * k, phi: phiRest - 0.18 * k, flex: 0.22 * k, corpo: -0.1 * k, crouch: 6 * k };
      return { angR: R - 0.16 * k, angL: -R + 1.82 * k, phi: phiRest, flex: 0.18 * k, corpo: -0.07 * k, crouch: 4 * k };
    }
    let fim;
    if (arco) fim = { angR: 0.12, angL: 1.6, phi: phiRest, flex: 0.08, corpo: 0.12, crouch: 1 };
    else if (besta) fim = { angR: 0.98, angL: 1.28, phi: phiRest, flex: 0.12, corpo: 0.14, crouch: 0 };
    else if (cajado) fim = { angR: 1.42, angL: -0.9, phi: 1.5, flex: 0.1, corpo: 0.17, crouch: 0 };
    else fim = { angR: 1.48, angL: 1.32, phi: phiRest, flex: 0.1, corpo: 0.15, crouch: 0 };
    // valores no fim da mira (k = 1 do trecho anterior)
    const ini = arco ? { angR: R + 0.66, angL: -R + 2.0, phi: phiRest, flex: 0.2, corpo: -0.08, crouch: 5 }
      : besta ? { angR: R + 0.75, angL: -R + 1.95, phi: phiRest, flex: 0.17, corpo: -0.06, crouch: 4 }
        : cajado ? { angR: R + 1.45, angL: -R - 0.45, phi: phiRest - 0.18, flex: 0.22, corpo: -0.1, crouch: 6 }
          : { angR: R - 0.16, angL: -R + 1.82, phi: phiRest, flex: 0.18, corpo: -0.07, crouch: 4 };
    if (fa < 0.44) {
      const k = Math.pow((fa - 0.30) / 0.14, 1.7);
      return {
        angR: ini.angR + (fim.angR - ini.angR) * k, angL: ini.angL + (fim.angL - ini.angL) * k,
        phi: ini.phi + (fim.phi - ini.phi) * k, flex: ini.flex + (fim.flex - ini.flex) * k,
        corpo: ini.corpo + (fim.corpo - ini.corpo) * k, crouch: ini.crouch + (fim.crouch - ini.crouch) * k
      };
    }
    const volta = easeOutBack(Math.min(1, (fa - 0.44) / 0.56));
    const v = (a, b) => a + (b - a) * volta;
    return {
      angR: v(fim.angR, R), angL: v(fim.angL, -R), phi: v(fim.phi, phiRest),
      flex: v(fim.flex, 0.04), corpo: v(fim.corpo, 0), crouch: v(fim.crouch, 0)
    };
  }

  // ---------- camada ao vivo: pernas, braços, arma ----------
  _desenharMembros(c, cfg, opts) {
    const t = opts.t || 0;
    const seed = opts.seed || 0;
    const esc = cfg.corpoEsc;
    const pose = this._pose(cfg, opts);
    const passo = opts.andando ? Math.sin(t * 16 + seed) : 0;
    const balancoPeso = Math.sin(t * 1.25 + seed) * 0.035;

    // ----- pernas -----
    if (cfg.corpo === 'sombra') {
      // sem pernas: cauda de fumaça
      [-1, 0, 1].forEach((k) => {
        c.save();
        c.globalAlpha *= 0.75;
        this._tracoNeon(c, (g) => {
          g.moveTo(k * 11, -82);
          g.quadraticCurveTo(k * 16 + Math.sin(t * 3 + k) * 6, -44, k * 22 + Math.sin(t * 2.4 + k) * 8, -6);
        }, 8, '#0d0d15', cfg.neon, 10);
        c.restore();
      });
    } else {
      const curta = cfg.corpo === 'slime';
      const la = curta ? 22 : 38;
      const quadril = curta ? -72 : QUADRIL_Y;
      const perna = (sx, ang) => {
        const hx = sx * 16 * esc;
        const kx = hx + Math.sin(ang) * la;
        const ky = quadril + Math.cos(ang) * la;
        const a2 = ang - 0.18;
        const fx = kx + Math.sin(a2) * la;
        const fy = ky + Math.cos(a2) * la;
        this._capsula(c, hx, quadril, kx, ky, 12 * esc, cfg);
        this._capsula(c, kx, ky, fx, fy, 11 * esc, cfg);
      };
      perna(-1, -0.06 - passo * 0.5 - balancoPeso - pose.flex);
      perna(1, 0.06 + passo * 0.5 - balancoPeso + pose.flex);
    }

    // ----- braços -----
    const angR = pose.angR;
    const angL = pose.angL;
    const phi = pose.phi;

    const braco = (sx, ang) => {
      const x0 = sx * 30 * esc;
      const y0 = OMBRO_Y;
      const L1 = 24;
      const L2 = 26;
      const ex = x0 + Math.sin(ang) * L1;
      const ey = y0 + Math.cos(ang) * L1;
      const a2 = ang + sx * 0.22;
      const mx = ex + Math.sin(a2) * L2;
      const my = ey + Math.cos(a2) * L2;
      this._capsula(c, x0, y0, ex, ey, 10 * esc, cfg);
      this._capsula(c, ex, ey, mx, my, 9 * esc, cfg);
      return { x: mx, y: my };
    };

    const tipo = cfg.armaTipo;
    const naEsquerda = tipo === 'arco' || tipo === 'besta' || tipo === 'escudo' || tipo === 'grimorio';
    const dupla = tipo === 'espadaDupla' || tipo === 'espadasCurvas' || tipo === 'adagas' || tipo === 'garras';

    const maoL = braco(-1, angL);
    const maoR = braco(1, angR);

    if (tipo !== 'punhos') {
      if (naEsquerda) {
        c.save();
        c.translate(maoL.x, maoL.y);
        // besta aponta para fora do corpo (para a esquerda), não atravessa o peito
        if (tipo === 'besta') c.scale(-1, 1);
        this._arma(c, cfg, 0);
        c.restore();
        if (dupla) {
          c.save();
          c.translate(maoR.x, maoR.y);
          c.rotate(phi);
          this._arma(c, cfg, 0);
          c.restore();
        }
      } else {
        // arma da mão direita (segue o golpe)
        c.save();
        c.translate(maoR.x, maoR.y);
        c.rotate(phi);
        this._arma(c, cfg, 0);
        c.restore();
        if (dupla) {
          c.save();
          c.translate(maoL.x, maoL.y);
          c.scale(-1, 1);
          c.rotate(phi * 0.7 + 0.2);
          this._arma(c, cfg, 0);
          c.restore();
        }
      }
    }
  }

  // Inclinação da arma em repouso: armas pesadas ou compridas ficam mais afastadas da cabeça.
  _phiRepouso(tipo) {
    return {
      machado: 0.62, machadoDuplo: 0.62, martelo: 0.58, foice: 0.5,
      lanca: 0.4, tridente: 0.4, cajado: 0.5, correntes: 0.45, sinos: 0.45, chicote: 0.45
    }[tipo] || 0.35;
  }

  // Ângulos do braço direito/arma nas fases do golpe (0 a 1).
  // Preparo: o corpo inclina para trás, agacha e ergue a arma; o braço esquerdo aponta o alvo.
  // Corte: chicote acelera até o contato (termina em fa = 0.62, no mesmo instante do dano em 0,30 s).
  // Volta: a arma retorna com leve excesso e assenta.
  _angulosGolpe(fa, phiRest = 0.35) {
    const repouso = 0.42;
    const phi0 = phiRest - 1.15;
    if (fa < 0.30) {
      const k = 1 - Math.pow(1 - fa / 0.30, 2.6);
      return {
        angR: repouso + 1.75 * k, angL: -0.55 - 0.95 * k, phi: phiRest - 1.15 * k,
        flex: 0.34 * k, corpo: -0.15 * k, crouch: 8 * k
      };
    }
    if (fa < 0.64) {
      const k = Math.pow((fa - 0.30) / 0.34, 1.8);
      return {
        angR: repouso + 1.75 - 2.25 * k, angL: -1.5 + 0.95 * k, phi: phi0 + (2.15 - phi0) * k,
        flex: 0.34 - 0.42 * k, corpo: -0.15 + 0.33 * k, crouch: 8 - 13 * k
      };
    }
    const k = Math.min(1, (fa - 0.64) / 0.36);
    const volta = easeOutBack(k);
    const sobra = Math.sin(k * Math.PI);
    return {
      angR: repouso - 0.45 * (1 - volta), angL: -0.55 + 0.13 * volta, phi: 2.15 + (phiRest - 2.15) * volta,
      flex: 0.06 * sobra, corpo: 0.18 * Math.max(0, 1 - volta), crouch: 0
    };
  }

  // Pose do golpe especial (duração 0,9 s): carrega com as duas armas erguidas e agacha;
  // desce as duas armas no contato (fa = 0.94, que cai em 0,85 s = dano do especial).
  _poseEspecial(fa, phiRest = 0.35) {
    const repouso = 0.42;
    const phi0 = phiRest - 1.45;
    if (fa < 0.68) {
      const k = 1 - Math.pow(1 - fa / 0.68, 2.2);
      return {
        angR: repouso + 1.85 * k, angL: -repouso - 1.55 * k, phi: phiRest - 1.45 * k,
        flex: 0.42 * k, corpo: -0.15 * k, crouch: 11 * k
      };
    }
    if (fa < 0.94) {
      const k = Math.pow((fa - 0.68) / 0.26, 1.8);
      return {
        angR: repouso + 1.85 - 2.3 * k, angL: -repouso - 1.55 + 1.25 * k, phi: phi0 + (2.35 - phi0) * k,
        flex: 0.42 - 0.5 * k, corpo: -0.15 + 0.32 * k, crouch: 11 - 17 * k
      };
    }
    const k = Math.min(1, (fa - 0.94) / 0.06);
    return {
      angR: repouso - 0.45 * (1 - k), angL: -repouso - 0.3 * (1 - k), phi: 2.35 + (phiRest - 2.35) * k,
      flex: 0.08 * (1 - k), corpo: 0.17 * (1 - k), crouch: -6 * (1 - k)
    };
  }

  // Rastro luminoso da arma durante o golpe (só armas de corpo a corpo na mão direita).
  _rastroGolpe(c, cfg, opts) {
    const atk = opts.ataque || 0;
    if (atk <= 0) return;
    const tipo = cfg.armaTipo;
    if (tipo === 'arco' || tipo === 'besta' || tipo === 'cajado' || tipo === 'grimorio' || tipo === 'punhos' || tipo === 'escudo') return;
    const fa = Math.max(0, Math.min(1, opts.ataqueFase !== undefined ? opts.ataqueFase : 1 - atk / 0.5));
    const especial = opts.especial > 0;
    const inicio = especial ? 0.68 : 0.30;
    if (fa <= inicio) return;
    const phiRest = this._phiRepouso(tipo);
    const FIM = especial ? 0.94 : 0.64;
    const teto = Math.min(fa, FIM);
    const comp = {
      espada: 96, katana: 96, espadasCurvas: 96, amaldicoada: 100, adagas: 46,
      machado: 62, machadoDuplo: 62, martelo: 80, lanca: 120, tridente: 120, foice: 84,
      chicote: 80, correntes: 56, garras: 40, leques: 56, sinos: 40
    }[tipo] || 80;
    const esc = cfg.corpoEsc;
    const n = 8;
    const pts = [];
    for (let i = 0; i <= n; i += 1) {
      const f = inicio + (teto - inicio) * (i / n);
      const g = especial ? this._poseEspecial(f, phiRest) : this._angulosGolpe(f, phiRest);
      const a2 = g.angR + 0.22;
      const hx = 30 * esc + Math.sin(g.angR) * 24 + Math.sin(a2) * 26;
      const hy = OMBRO_Y + Math.cos(g.angR) * 24 + Math.cos(a2) * 26;
      pts.push([hx + Math.sin(g.phi) * comp, hy - Math.cos(g.phi) * comp]);
    }
    const fade = fa > FIM ? Math.max(0, 1 - (fa - FIM) / (especial ? 0.06 : 0.38)) : 1;
    if (fade <= 0.02) return;
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.shadowColor = cfg.armaNeon;
    c.shadowBlur = 18;

    c.strokeStyle = hexA(cfg.armaNeon, 0.5 * fade);
    c.lineWidth = especial ? 14 : 10;
    c.beginPath();
    c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i += 1) c.lineTo(pts[i][0], pts[i][1]);
    c.stroke();
    c.shadowBlur = 0;
    c.strokeStyle = hexA('#ffffff', 0.7 * fade);
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i += 1) c.lineTo(pts[i][0], pts[i][1]);
    c.stroke();
    c.restore();
  }

  // Arma na origem (punho em 0,0), lâmina apontando para cima (-y).
  _arma(c, cfg) {
    const tipo = cfg.armaTipo;
    const neon = cfg.armaNeon;
    const o = { cor: '#0d0d15', neon, linha: 4.5, blur: 12 };
    const haste = (x1, y1, x2, y2, w = 6, cor = '#0d0d15') => this._tracoNeon(c, (g) => { g.moveTo(x1, y1); g.lineTo(x2, y2); }, w, cor, neon, 10);
    const lamina = (comp, larg) => this._forma(c, (g) => {
      g.moveTo(-larg, 0);
      g.lineTo(-larg, -comp + 14);
      g.lineTo(0, -comp);
      g.lineTo(larg, -comp + 14);
      g.lineTo(larg, 0);
    }, cfg, o);

    switch (tipo) {
      case 'espada':
        lamina(100, 5);
        haste(-14, -1, 14, -1, 5);
        break;
      case 'katana':
        this._forma(c, (g) => {
          g.moveTo(-4.5, 0);
          g.quadraticCurveTo(-6, -62, 6, -100);
          g.quadraticCurveTo(3, -58, 4.5, 0);
        }, cfg, o);
        haste(-9, -2, 9, -2, 4.5);
        break;
      case 'espadasCurvas':
        this._forma(c, (g) => {
          g.moveTo(-4.5, 0);
          g.quadraticCurveTo(-10, -54, 2, -94);
          g.quadraticCurveTo(2, -52, 4.5, 0);
        }, cfg, o);
        haste(-9, -2, 9, -2, 4.5);
        break;
      case 'amaldicoada':
        this._forma(c, (g) => {
          g.moveTo(-5, 0);
          g.lineTo(-7, -38);
          g.lineTo(-2, -50);
          g.lineTo(-7, -64);
          g.lineTo(-2, -80);
          g.lineTo(0, -104);
          g.lineTo(4, -80);
          g.lineTo(-1, -64);
          g.lineTo(5, -50);
          g.lineTo(1, -38);
          g.lineTo(5, 0);
        }, cfg, o);
        haste(-11, -2, 11, -2, 5);
        break;
      case 'adagas':
        lamina(46, 4);
        haste(-8, -1, 8, -1, 4);
        break;
      case 'machado':
        haste(0, 0, 0, -62, 6);
        this._forma(c, (g) => { g.moveTo(-4, -52); g.lineTo(-38, -44); g.quadraticCurveTo(-34, -72, -8, -78); }, cfg, o);
        break;
      case 'machadoDuplo':
        haste(0, 0, 0, -62, 6);
        [-1, 1].forEach((sx) => {
          this._forma(c, (g) => { g.moveTo(sx * 4, -52); g.lineTo(sx * 38, -44); g.quadraticCurveTo(sx * 34, -72, sx * 8, -78); }, cfg, o);
        });
        break;
      case 'martelo':
        haste(0, 0, 0, -64, 6);
        this._forma(c, (g) => this._rr(g, -19, -90, 38, 26, 5), cfg, o);
        break;
      case 'lanca':
        haste(0, 0, 0, -102, 5);
        this._forma(c, (g) => { g.moveTo(-7, -98); g.lineTo(0, -128); g.lineTo(7, -98); }, cfg, o);
        break;
      case 'tridente':
        haste(0, 0, 0, -98, 5.5);
        haste(-15, -98, 15, -98, 5);
        [-15, 0, 15].forEach((x) => {
          const topo = x === 0 ? -130 : -120;
          haste(x, -98, x, topo, 4.5);
          this._forma(c, (g) => { g.moveTo(x - 5, topo + 8); g.lineTo(x, topo - 8); g.lineTo(x + 5, topo + 8); }, cfg, o);
        });
        break;
      case 'foice':
        haste(0, 0, 0, -82, 6);
        this._forma(c, (g) => {
          g.moveTo(-3, -84);
          g.quadraticCurveTo(36, -92, 46, -58);
          g.quadraticCurveTo(24, -70, -1, -74);
        }, cfg, o);
        break;
      case 'arco':
        this._tracoNeon(c, (g) => { g.moveTo(-4, -54); g.quadraticCurveTo(28, 0, -4, 54); }, 4.5, '#0d0d15', neon, 10);
        this._tracoNeon(c, (g) => { g.moveTo(-4, -54); g.lineTo(-4, 54); }, 1.6, hexA(neon, 0.9), neon, 6);
        break;
      case 'besta':
        this._forma(c, (g) => this._rr(g, -8, -6, 42, 12, 4), cfg, o);
        this._tracoNeon(c, (g) => { g.moveTo(32, -26); g.quadraticCurveTo(48, 0, 32, 26); }, 4, '#0d0d15', neon, 10);
        this._tracoNeon(c, (g) => { g.moveTo(32, -26); g.lineTo(32, 26); }, 1.4, hexA(neon, 0.9), neon, 6);
        this._tracoNeon(c, (g) => { g.moveTo(0, 0); g.lineTo(52, 0); }, 3, '#0d0d15', neon, 8);
        break;
      case 'chicote':
        haste(0, 0, 0, -14, 6);
        this._tracoNeon(c, (g) => {
          g.moveTo(0, -14);
          g.quadraticCurveTo(26, -52, 46, -22);
          g.quadraticCurveTo(62, 2, 80, -18);
        }, 3.5, '#0d0d15', neon, 8);
        break;
      case 'correntes':
        for (let i = 0; i < 5; i += 1) {
          const x = 6 + i * 10;
          const y = -8 - i * 9 - Math.sin(i * 1.2) * 4;
          this._forma(c, (g) => { g.arc(x, y, 5.6, 0, Math.PI * 2); }, cfg, { cor: '#0d0d15', neon, linha: 3, blur: 8 });
        }
        break;
      case 'garras':
        [-1, 0, 1].forEach((k) => {
          this._forma(c, (g) => { g.moveTo(k * 6 - 2, -2); g.lineTo(k * 10 + 8, -40); g.lineTo(k * 6 + 2, -2); }, cfg, o);
        });
        break;
      case 'leques':
        this._forma(c, (g) => {
          g.moveTo(0, 0);
          g.lineTo(-38, -48);
          g.quadraticCurveTo(0, -62, 38, -48);
        }, cfg, o);
        [-1, 0, 1].forEach((k) => {
          this._tracoNeon(c, (g) => { g.moveTo(0, 0); g.lineTo(k * 30, -50); }, 1.8, '#0d0d15', hexA(neon, 0.8), 6);
        });
        break;
      case 'sinos':
        haste(0, 0, 0, -24, 6);
        [-12, 0, 12].forEach((x, i) => {
          this._forma(c, (g) => { g.arc(x, -32 - (i === 1 ? 8 : 0), 6.5, 0, Math.PI * 2); }, cfg, { cor: '#0d0d15', neon, linha: 3.5, blur: 10 });
        });
        break;
      case 'escudo':
        this._forma(c, (g) => {
          g.moveTo(-19, -32);
          g.quadraticCurveTo(-19, -42, 0, -42);
          g.quadraticCurveTo(19, -42, 19, -32);
          g.lineTo(19, -2);
          g.quadraticCurveTo(15, 18, 0, 28);
          g.quadraticCurveTo(-15, 18, -19, -2);
        }, cfg, o);
        this._forma(c, (g) => { g.arc(0, -8, 6, 0, Math.PI * 2); }, cfg, { cor: cfg.pal.base, neon, linha: 3, blur: 8 });
        break;
      case 'grimorio':
        this._forma(c, (g) => this._rr(g, -13, -36, 26, 34, 3), cfg, o);
        haste(0, -34, 0, -4, 1.8, hexA(neon, 0.8));
        break;
      case 'cajado':
        haste(0, 0, 0, -92, 6);
        this._forma(c, (g) => { g.arc(0, -104, 9.5, 0, Math.PI * 2); }, cfg, { cor: neon, neon, linha: 3, blur: 16 });
        break;
      default:
        break;
    }
  }

  // ---------- núcleo, rosto e símbolo do golpe (ao vivo) ----------
  _desenharNucleo(c, cfg, opts) {
    const t = opts.t || 0;
    const pulso = 1 + Math.sin(t * 4) * 0.14;
    c.save();
    c.translate(0, -120);
    c.rotate(Math.PI / 4);
    const r = 8.5 * pulso;
    c.shadowColor = cfg.neon;
    c.shadowBlur = 16;
    c.fillStyle = cfg.neon;
    c.fillRect(-r, -r, r * 2, r * 2);
    c.restore();
  }

  _desenharRosto(c, cfg, expressao, opts) {
    const cor = (opts && opts.corOlhar) || cfg.olhos || '#ffe9a8';
    const tOlho = (opts && opts.t) || 0;
    const seedOlho = (opts && opts.seed) || 0;
    const periodoOlho = 3.1 + ((Math.abs(seedOlho * 3.7) % 1) * 1.6);
    const faseOlho = ((tOlho + seedOlho * 1.9) % periodoOlho + periodoOlho) % periodoOlho;
    const piscando = expressao !== 'vitoria' && faseOlho > periodoOlho - 0.14;
    const slime = cfg.corpo === 'slime';
    const X = slime ? 15 : 13;
    const Y = CAB_Y - 2;
    const rx = slime ? 8 : 5.5;
    const ry = slime ? 9.5 : 7;

    c.save();
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.shadowColor = cor;
    c.shadowBlur = expressao === 'raiva' ? 18 : 13;
    c.fillStyle = cor;
    c.strokeStyle = cor;

    const olho = (x, y, r1, r2) => { elipse(c, x, y, r1, r2); c.fill(); };
    const fecharOlhos = () => {
      c.lineWidth = 3.2;
      [-1, 1].forEach((sx) => { c.beginPath(); c.moveTo(sx * X - 6, Y + 1); c.lineTo(sx * X + 6, Y - 1); c.stroke(); });
    };
    const olhosX = () => {
      c.lineWidth = 3.2;
      [-1, 1].forEach((sx) => {
        c.beginPath(); c.moveTo(sx * X - 6, Y - 6); c.lineTo(sx * X + 6, Y + 6); c.stroke();
        c.beginPath(); c.moveTo(sx * X + 6, Y - 6); c.lineTo(sx * X - 6, Y + 6); c.stroke();
      });
    };
    const olhosArco = () => {
      c.lineWidth = 3.4;
      [-1, 1].forEach((sx) => {
        c.beginPath();
        c.arc(sx * X, Y + 3, 7, Math.PI * 1.12, Math.PI * 1.88);
        c.stroke();
      });
    };

    if (cfg.ciclope) {
      if (expressao === 'ataque' || expressao === 'dano' || piscando) fecharOlhos();
      else olho(0, Y, rx + 4, ry + 4);
    } else if (expressao === 'ataque' || expressao === 'dano') {
      if (expressao === 'dano') olhosX(); else fecharOlhos();
    } else if (expressao === 'vitoria') {
      olhosArco();
    } else if (piscando) {
      fecharOlhos();
    } else if (expressao === 'raiva') {
      c.shadowBlur = 18;
      [-1, 1].forEach((sx) => olho(sx * X, Y, rx - 1, ry + 2));
    } else {
      [-1, 1].forEach((sx) => olho(sx * X, Y, rx, ry));
    }

    // boca (não aparece com máscara ninja)
    if (!cfg.mascara) {
      const by = CAB_Y + 22;
      if (expressao === 'ataque' || expressao === 'dano') {
        c.shadowBlur = 10;
        c.fillStyle = '#0d0d15';
        elipse(c, 0, by, 7, 9);
        c.fill();
        c.lineWidth = 2.6;
        c.strokeStyle = cor;
        c.beginPath(); c.ellipse(0, by, 7, 9, 0, 0, Math.PI * 2); c.stroke();
      } else if (expressao === 'vitoria') {
        c.lineWidth = 3.2;
        c.beginPath();
        c.arc(0, by - 4, 8, Math.PI * 0.15, Math.PI * 0.85);
        c.stroke();
      }
    }

    // presas (orc, ogro, vampiro)
    if (cfg.presas) {
      c.shadowBlur = 0;
      c.fillStyle = '#ffffff';
      [-1, 1].forEach((sx) => {
        c.beginPath();
        c.moveTo(sx * 11 - 3, CAB_Y + 26);
        c.lineTo(sx * 11 + 3, CAB_Y + 26);
        c.lineTo(sx * 11, CAB_Y + 15);
        c.closePath();
        c.fill();
      });
    }
    c.restore();
  }

  _desenharSimbolo(c, cfg, opts) {
    if (!cfg.golpe) return;
    const t = opts.t || 0;
    const cor = cfg.golpe.cor;
    const pulso = 1 + Math.sin(t * 4) * 0.12;
    c.save();
    c.translate(-66, -222);
    c.scale(pulso, pulso);
    c.shadowColor = cor;
    c.shadowBlur = 14;
    c.fillStyle = hexA(cor, 0.28);
    c.strokeStyle = cor;
    c.lineWidth = 3;
    c.beginPath();
    if (cfg.golpe.tipo === 'cura') {
      c.moveTo(-4, -13); c.lineTo(4, -13); c.lineTo(4, -4); c.lineTo(13, -4); c.lineTo(13, 4); c.lineTo(4, 4);
      c.lineTo(4, 13); c.lineTo(-4, 13); c.lineTo(-4, 4); c.lineTo(-13, 4); c.lineTo(-13, -4); c.lineTo(-4, -4);
      c.closePath();
    } else if (cfg.golpe.tipo === 'buff') {
      c.moveTo(0, -15);
      c.quadraticCurveTo(12, -4, 8, 4);
      c.quadraticCurveTo(7, 12, 0, 13);
      c.quadraticCurveTo(-7, 12, -8, 4);
      c.quadraticCurveTo(-12, -4, 0, -15);
      c.closePath();
    } else if (cfg.golpe.tipo === 'defesa') {
      c.moveTo(-11, -12); c.lineTo(11, -12); c.lineTo(11, 2); c.quadraticCurveTo(8, 11, 0, 15);
      c.quadraticCurveTo(-8, 11, -11, 2);
      c.closePath();
    } else {
      c.moveTo(0, -15); c.lineTo(11, 0); c.lineTo(0, 15); c.lineTo(-11, 0);
      c.closePath();
    }
    c.fill();
    c.shadowBlur = 0;
    c.stroke();
    c.restore();
  }

  // Compõe o lutador completo no quadro temporário (coordenadas locais, pés em 0,0).
  _compor(fighter, opts) {
    const cfg = this._configVisual(fighter);
    const s = this.tmp.getContext('2d');
    s.setTransform(1, 0, 0, 1, 0, 0);
    s.globalCompositeOperation = 'source-over';
    s.clearRect(0, 0, this.tmp.width, this.tmp.height);
    s.setTransform(this.q, 0, 0, this.q, AX * this.q, AY * this.q);
    s.lineJoin = 'round';
    s.lineCap = 'round';

    // camada estática em cache (corpo, armadura, raça, asas...)
    s.drawImage(this._obterSprite(fighter), -AX, -AY, CW, CH);
    // membros e arma ao vivo (pose, andar, golpe)
    this._desenharMembros(s, cfg, opts);
    // rastro do golpe por cima da arma
    this._rastroGolpe(s, cfg, opts);
    // núcleo pulsa
    this._desenharNucleo(s, cfg, opts);

    // silhueta da Forja e flash de dano
    const silhouette = opts.silhouette || 0;
    const flash = opts.flash || 0;
    if (silhouette > 0.01 || flash > 0.01) {
      s.setTransform(1, 0, 0, 1, 0, 0);
      s.globalCompositeOperation = 'source-atop';
      if (silhouette > 0.01) {
        s.fillStyle = `rgba(9,7,22,${Math.min(1, silhouette)})`;
        s.fillRect(0, 0, this.tmp.width, this.tmp.height);
      }
      if (flash > 0.01) {
        s.fillStyle = `rgba(255,255,255,${Math.min(1, flash) * 0.88})`;
        s.fillRect(0, 0, this.tmp.width, this.tmp.height);
      }
      s.globalCompositeOperation = 'source-over';
      s.setTransform(this.q, 0, 0, this.q, AX * this.q, AY * this.q);
    }

    // rosto e símbolo do golpe ficam por cima da silhueta (olhos brilham no escuro)
    this._desenharRosto(s, cfg, opts.expressao || 'normal', opts);
    this._desenharSimbolo(s, cfg, opts);
    return this.tmp;
  }

  // ---------- API pública de desenho ----------
  desenharAura(ctx, cx, groundY, heightPx, cor, t, fighter, opts = {}) {
    const seed = opts.seed || 0;
    const poder = fighter.poder && fighter.poder.id !== 'sem';
    const racaAura = !!(fighter.raca1 && fighter.raca1.visual && fighter.raca1.visual.aura) ||
      !!(fighter.raca2 && fighter.raca2.visual && fighter.raca2.visual.aura);
    const forca = poder || (fighter.raca1 && fighter.raca1.visual && fighter.raca1.visual.valquiria) ? 1 : (racaAura ? 0.72 : 0.32);
    const r = heightPx * 0.5;
    const pulso = 0.85 + Math.sin(t * 3 + seed) * 0.15;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    // halo no chão
    const g = ctx.createRadialGradient(cx, groundY + 4, 2, cx, groundY + 4, r);
    g.addColorStop(0, hexA(cor, 0.45 * forca * pulso));
    g.addColorStop(0.5, hexA(cor, 0.18 * forca));
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    elipse(ctx, cx, groundY + 4, r, r * 0.3);
    ctx.fill();
    // anel de energia
    ctx.strokeStyle = hexA(cor, 0.4 * forca);
    ctx.lineWidth = 2;
    elipse(ctx, cx, groundY + 4, r * 0.82, r * 0.24);
    ctx.stroke();
    // partículas subindo
    const qtd = poder ? 10 : 5;
    for (let i = 0; i < qtd; i += 1) {
      const ph = ((t * 0.55 + i / qtd + seed * 0.13) % 1);
      const px = cx + Math.sin(i * 2.3 + t * 1.7 + seed) * r * 0.5;
      const py = groundY - ph * heightPx * 0.95;
      const alfa = (1 - ph) * 0.75 * forca;
      ctx.fillStyle = hexA(cor, alfa);
      ctx.beginPath();
      ctx.arc(px, py, 2.8 * (1 - ph * 0.6), 0, Math.PI * 2);
      ctx.fill();
    }
    // aura atrás do corpo
    const gb = ctx.createRadialGradient(cx, groundY - heightPx * 0.5, 6, cx, groundY - heightPx * 0.5, heightPx * 0.8);
    gb.addColorStop(0, hexA(cor, 0.16 * forca * pulso));
    gb.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gb;
    ctx.fillRect(cx - heightPx, groundY - heightPx * 1.4, heightPx * 2, heightPx * 1.6);
    ctx.restore();
  }

  draw(ctx, fighter, cx, groundY, heightPx, opts = {}) {
    if (!fighter) return;
    const t = opts.t || 0;
    const alpha = opts.alpha !== undefined ? opts.alpha : 1;
    const silhouette = opts.silhouette || 0;
    if (alpha <= 0.01) return;

    const cor = this.corAura(fighter);
    if (silhouette < 0.6) {
      this.desenharAura(ctx, cx, groundY, heightPx, cor, t, fighter, opts);
    }

    const s = heightPx / ALTURA_BASE;
    const lunge = opts.lunge || 0;
    const tilt = opts.tilt || 0;
    const jump = opts.jump || 0;
    const seed = opts.seed || 0;
    const fadiga = opts.pose === 'dead' ? 0 : Math.max(0, Math.min(1, opts.fadiga || 0));
    const respiro = opts.pose === 'dead' ? 0 : Math.sin(t * (2.6 + fadiga * 3.0) + seed);
    const respira = respiro * (2.0 + fadiga * 1.8) * s;
    const balanco = opts.pose === 'dead' ? 0 : Math.sin(t * 1.9 + seed) * 0.014;
    const pose = opts.pose === 'dead' ? null : this._pose(this._configVisual(fighter), opts);

    // PNG opcional via manifest.json
    const imagem = this._imagemDoLutador(fighter);
    if (imagem) {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(cx + lunge, groundY + jump);
      if (opts.pose === 'dead') ctx.rotate(opts.deadRot !== undefined ? opts.deadRot : 1.4);
      else ctx.rotate(tilt + balanco);
      const alt = heightPx * 1.2;
      const iw = imagem.naturalWidth || imagem.width;
      const ih = imagem.naturalHeight || imagem.height;
      const larg = alt * (iw / Math.max(1, ih));
      ctx.drawImage(imagem, -larg / 2, -alt + 2, larg, alt);
      ctx.restore();
      return;
    }

    const spr = this._compor(fighter, opts);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(cx + lunge, groundY + jump);
    if (opts.pose === 'dead') {
      // corpo caído mantém a escala do tamanho do lutador (antes ficava sempre no tamanho base)
      ctx.rotate(opts.deadRot !== undefined ? opts.deadRot : 1.4);
      ctx.scale(s, s);
    } else {
      // corpo inteiro acompanha o movimento: inclina no golpe/dano, agacha e balança o peso
      const peso = Math.sin(t * 1.25 + seed) * 1.8 * s;
      const dirOlhar = opts.dir === -1 ? -1 : 1;
      ctx.rotate(tilt + balanco + (pose ? pose.corpo : 0));
      ctx.translate(peso * dirOlhar, respira + (pose ? pose.crouch * s : 0));
      // respiração: o tronco estica e afina de leve (mais forte com pouca vida)
      const squash = 0.006 + fadiga * 0.007;
      // espelha o lutador para ele sempre encarar e atacar o oponente
      ctx.scale(dirOlhar * s * (1 - respiro * squash), s * (1 + respiro * squash * 2));
    }

    // espessura 2.5D: cópia escura atrás, deslocada
    if (silhouette < 0.55) {
      ctx.save();
      ctx.globalAlpha = alpha * (1 - silhouette) * 0.92;
      ctx.drawImage(this._obterSpriteVolume(fighter), -AX + 5.5, -AY - 2, CW, CH);
      ctx.restore();
    }
    ctx.drawImage(spr, 0, 0, spr.width, spr.height, -AX, -AY, CW, CH);
    ctx.restore();
  }

  // Retrato para HUD (64x64) e revelação da Forja (148x148).
  // silhueta=true escurece o lutador (olhos brilhantes ficam visíveis).
  desenharRetrato(canvas, fighter, tamanho = 64, zoom = 1, silhueta = false) {
    if (!canvas || !fighter) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(tamanho * dpr)) {
      canvas.width = Math.round(tamanho * dpr);
      canvas.height = Math.round(tamanho * dpr);
    }
    const c = canvas.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, tamanho, tamanho);

    const imagem = this._imagemDoLutador(fighter);
    if (imagem) {
      const alt = tamanho * 1.05;
      const larg = alt * (imagem.naturalWidth / Math.max(1, imagem.naturalHeight));
      c.drawImage(imagem, (tamanho - larg) / 2, tamanho * 0.5 - alt * 0.55, larg, alt);
      return;
    }

    const spr = this._compor(fighter, {
      t: 0,
      expressao: 'normal',
      silhouette: silhueta ? 0.85 : 0
    });
    const s = (tamanho / 95) * zoom; // enquadra cabeça + tronco + braços
    c.save();
    c.translate(tamanho / 2, tamanho * 0.42);
    c.scale(s, s);
    c.translate(0, 196); // centro da cabeça (CAB_Y = -194) para o ponto focal
    c.drawImage(spr, 0, 0, spr.width, spr.height, -AX, -AY, CW, CH);
    c.restore();
  }
}
