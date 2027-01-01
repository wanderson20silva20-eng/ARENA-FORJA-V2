// Compositor Modular 2.5D Chibi.
// Desenha cada lutador em camadas de alta resolução (Canvas offscreen com cache):
// asas/cauda -> pernas -> braço de trás -> armadura/torso -> cabeça -> braço da frente -> armas.
// Volume 2.5D: luz/sombra assada no sprite e camada escura deslocada atrás (espessura).
// Também aceita PNGs opcionais via assets/manifest.json (sem quebrar se faltarem).

import { ARMADURAS_VISUAL } from '../data/catalog.js';

const CW = 360;   // largura lógica do sprite
const CH = 390;   // altura lógica do sprite
const AX = 180;   // âncora X (centro dos pés)
const AY = 372;   // âncora Y (linha dos pés)
const ALTURA_BASE = 230; // altura do personagem médio no sprite

// Pivôs do rig em coordenadas locais do sprite (âncora nos pés em 0,0).
// Joelhos e cotovelos são filhos do quadril e do ombro: giram junto com o pai.
const PIVOS_RIG = {
  costa: [0, -110],
  coxaEsq: [-12.5, -62],
  canelaEsq: [-12.5, -32],
  coxaDir: [12.5, -62],
  canelaDir: [12.5, -32],
  bracoTras: [-30, -110],
  antebracoTras: [-40, -94],
  tronco: [0, -64],
  cabeca: [0, -122],
  capa: [0, -112],
  bracoFrente: [30, -110],
  antebracoFrente: [40, -94],
  sigilo: [0, 0]
};

// Gira um ponto em torno de um centro (usado para posicionar o pivô filho).
function girarPonto(p, centro, ang) {
  const dx = p[0] - centro[0];
  const dy = p[1] - centro[1];
  const c = Math.cos(ang);
  const sn = Math.sin(ang);
  return [centro[0] + dx * c - dy * sn, centro[1] + dx * sn + dy * c];
}

// ---------- utilitários de cor e forma ----------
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
const clarear = (hex, f) => misturar(hex, '#ffffff', f);

function rr(ctx, x, y, w, h, r) {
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
}
function elipse(ctx, x, y, rx, ry, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, Math.PI * 2);
}
function contorno(ctx, cor = '#120d1e', largura = 2.6) {
  ctx.strokeStyle = cor;
  ctx.lineWidth = largura;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke();
}
function gradMetal(ctx, x0, x1, pal) {
  const g = ctx.createLinearGradient(x0, 0, x1, 0);
  g.addColorStop(0, pal.light);
  g.addColorStop(0.45, pal.base);
  g.addColorStop(1, pal.dark);
  return g;
}
function gradVertical(ctx, y0, y1, c0, c1, c2) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, c0);
  if (c2) { g.addColorStop(0.55, c1); g.addColorStop(1, c2); } else g.addColorStop(1, c1);
  return g;
}
function brilho(ctx, cor, raio) {
  ctx.shadowColor = cor;
  ctx.shadowBlur = raio;
}
function semBrilho(ctx) {
  ctx.shadowBlur = 0;
  ctx.shadowColor = 'transparent';
}

// Paletas de armas.
const ACO = { light: '#f8fafc', base: '#cbd5e1', dark: '#64748b' };
const OURO = '#fbbf24';
const OURO_ESCURO = '#b45309';
const CABO = '#5b3a1e';
const MADEIRA = '#7a4f28';
const MADEIRA_ESCURA = '#4a2f18';
const VIOLETA = '#b45cff';

// ============================================================
// ARMAS (desenhadas com a âncora na mão, lâmina para cima)
// ============================================================

function laminaReta(ctx, comp, semi, pal, edge, baseY = -14) {
  const topo = baseY - comp;
  ctx.beginPath();
  ctx.moveTo(-semi, baseY);
  ctx.lineTo(-semi * 0.82, topo + comp * 0.12);
  ctx.lineTo(0, topo);
  ctx.lineTo(semi * 0.82, topo + comp * 0.12);
  ctx.lineTo(semi, baseY);
  ctx.closePath();
  ctx.fillStyle = gradMetal(ctx, -semi, semi, pal);
  ctx.fill();
  contorno(ctx, 'rgba(8,10,22,0.95)', 2.6);
  ctx.save();
  ctx.strokeStyle = edge;
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  brilho(ctx, edge, 16);
  ctx.beginPath();
  ctx.moveTo(-semi, baseY);
  ctx.lineTo(-semi * 0.82, topo + comp * 0.12);
  ctx.lineTo(0, topo);
  ctx.stroke();
  ctx.restore();
  // fio de luz central
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, baseY - 6);
  ctx.lineTo(0, topo + comp * 0.16);
  ctx.stroke();
  semBrilho(ctx);
  ctx.strokeStyle = 'rgba(15,20,35,0.35)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, baseY - 4);
  ctx.lineTo(0, topo + comp * 0.16);
  ctx.stroke();
}

function caboEspada(ctx, corCabo = CABO, corGuarda = OURO) {
  // cabo
  ctx.fillStyle = gradVertical(ctx, -12, 16, corCabo, escurecer(corCabo, 0.35));
  rr(ctx, -3.6, -12, 7.2, 28, 3);
  ctx.fill();
  contorno(ctx, 'rgba(10,8,16,0.6)', 1.5);
  // pomo
  ctx.fillStyle = corGuarda;
  elipse(ctx, 0, 17, 5.5, 5.5);
  ctx.fill();
  contorno(ctx, 'rgba(10,8,16,0.6)', 1.5);
  // guarda
  ctx.fillStyle = corGuarda;
  rr(ctx, -15, -16, 30, 6, 3);
  ctx.fill();
  contorno(ctx, 'rgba(10,8,16,0.6)', 1.5);
}

function laminaCurva(ctx, edge) {
  const g = ctx.createLinearGradient(-12, 0, 30, 0);
  g.addColorStop(0, '#3c3652');
  g.addColorStop(0.5, '#e6e9f7');
  g.addColorStop(1, '#8f93b8');
  ctx.beginPath();
  ctx.moveTo(-4, -12);
  ctx.quadraticCurveTo(4, -52, 22, -98);
  ctx.quadraticCurveTo(28, -114, 15, -126);
  ctx.quadraticCurveTo(10, -100, 1, -70);
  ctx.quadraticCurveTo(-7, -42, -11, -12);
  ctx.closePath();
  ctx.fillStyle = g;
  ctx.fill();
  contorno(ctx, 'rgba(8,6,22,0.95)', 2.6);
  // fio violeta emissivo
  ctx.save();
  ctx.strokeStyle = edge;
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  brilho(ctx, edge, 20);
  ctx.beginPath();
  ctx.moveTo(22, -98);
  ctx.quadraticCurveTo(28, -114, 15, -126);
  ctx.quadraticCurveTo(10, -100, 1, -70);
  ctx.stroke();
  ctx.restore();
  // runa central
  ctx.lineWidth = 1.7;
  brilho(ctx, edge, 7);
  ctx.beginPath();
  ctx.moveTo(3, -38);
  ctx.lineTo(8, -48);
  ctx.lineTo(2, -55);
  ctx.lineTo(10, -66);
  ctx.stroke();
  semBrilho(ctx);
  // guarda e cabo
  ctx.fillStyle = '#c3c7dd';
  rr(ctx, -13, -16, 24, 6, 3);
  ctx.fill();
  contorno(ctx, 'rgba(10,8,24,0.6)', 1.4);
  ctx.fillStyle = gradVertical(ctx, -12, 16, '#2c2438', '#17121f');
  rr(ctx, -3.6, -12, 7.2, 28, 3);
  ctx.fill();
  ctx.fillStyle = edge;
  elipse(ctx, 0, 17, 4.5, 4.5);
  ctx.fill();
}

function desenharArmaUnica(ctx, arma, poderCor) {
  const tipo = arma ? arma.tipo : 'punhos';
  const edge = poderCor || '#fff2b0';
  switch (tipo) {
    case 'espada': {
      laminaReta(ctx, 108, 9, ACO, edge);
      caboEspada(ctx);
      break;
    }
    case 'katana': {
      // lâmina longa levemente curvada
      ctx.save();
      ctx.rotate(0.08);
      ctx.beginPath();
      ctx.moveTo(-4, -14);
      ctx.quadraticCurveTo(6, -70, 2, -132);
      ctx.lineTo(8, -124);
      ctx.quadraticCurveTo(13, -70, 4, -14);
      ctx.closePath();
      ctx.fillStyle = gradMetal(ctx, -4, 12, { light: '#ffffff', base: '#dbe3ee', dark: '#8b97ab' });
      ctx.fill();
      contorno(ctx, 'rgba(10,12,24,0.6)', 1.6);
      ctx.strokeStyle = edge;
      ctx.lineWidth = 1.8;
      brilho(ctx, edge, 9);
      ctx.beginPath();
      ctx.moveTo(-4, -14);
      ctx.quadraticCurveTo(6, -70, 2, -132);
      ctx.stroke();
      semBrilho(ctx);
      ctx.restore();
      ctx.fillStyle = '#2a1f3d';
      rr(ctx, -14, -16, 28, 5, 2.5);
      ctx.fill();
      ctx.fillStyle = gradVertical(ctx, -12, 20, '#3b2a5c', '#1d1230');
      rr(ctx, -4, -12, 8, 32, 3);
      ctx.fill();
      for (let i = 0; i < 4; i += 1) {
        ctx.strokeStyle = 'rgba(255,255,255,0.35)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-4, -8 + i * 7);
        ctx.lineTo(4, -4 + i * 7);
        ctx.stroke();
      }
      break;
    }
    case 'machado': {
      ctx.fillStyle = gradVertical(ctx, 0, 1, MADEIRA, MADEIRA_ESCURA);
      rr(ctx, -3.5, -118, 7, 140, 3);
      ctx.fill();
      contorno(ctx, 'rgba(10,8,16,0.6)', 1.5);
      // cabeça do machado
      ctx.beginPath();
      ctx.moveTo(-4, -112);
      ctx.quadraticCurveTo(-40, -124, -38, -92);
      ctx.quadraticCurveTo(-36, -76, -4, -84);
      ctx.closePath();
      ctx.fillStyle = gradMetal(ctx, -40, 0, ACO);
      ctx.fill();
      contorno(ctx, 'rgba(10,12,24,0.65)', 1.9);
      ctx.strokeStyle = edge;
      ctx.lineWidth = 2;
      brilho(ctx, edge, 8);
      ctx.beginPath();
      ctx.moveTo(-4, -112);
      ctx.quadraticCurveTo(-40, -124, -38, -92);
      ctx.stroke();
      semBrilho(ctx);
      // ponta traseira
      ctx.beginPath();
      ctx.moveTo(3, -110);
      ctx.lineTo(16, -104);
      ctx.lineTo(3, -88);
      ctx.closePath();
      ctx.fillStyle = ACO.dark;
      ctx.fill();
      break;
    }
    case 'machadoDuplo': {
      ctx.fillStyle = gradVertical(ctx, 0, 1, MADEIRA, MADEIRA_ESCURA);
      rr(ctx, -3.5, -112, 7, 134, 3);
      ctx.fill();
      contorno(ctx, 'rgba(10,8,16,0.6)', 1.5);
      [-1, 1].forEach((lado) => {
        ctx.beginPath();
        ctx.moveTo(lado * 4, -106);
        ctx.quadraticCurveTo(lado * 44, -120, lado * 42, -86);
        ctx.quadraticCurveTo(lado * 40, -70, lado * 4, -78);
        ctx.closePath();
        ctx.fillStyle = gradMetal(ctx, lado > 0 ? 4 : -42, lado > 0 ? 42 : 4, ACO);
        ctx.fill();
        contorno(ctx, 'rgba(10,12,24,0.65)', 1.9);
        ctx.strokeStyle = '#ff6b4a';
        ctx.lineWidth = 2;
        brilho(ctx, '#ff6b4a', 8);
        ctx.beginPath();
        ctx.moveTo(lado * 4, -106);
        ctx.quadraticCurveTo(lado * 44, -120, lado * 42, -86);
        ctx.stroke();
        semBrilho(ctx);
      });
      break;
    }
    case 'adagas': {
      laminaReta(ctx, 46, 6, ACO, edge);
      ctx.fillStyle = gradVertical(ctx, -12, 16, '#3a2b4d', '#1d1430');
      rr(ctx, -3.2, -12, 6.4, 26, 3);
      ctx.fill();
      contorno(ctx, 'rgba(10,8,16,0.6)', 1.4);
      ctx.fillStyle = OURO;
      rr(ctx, -8, -15, 16, 5, 2);
      ctx.fill();
      break;
    }
    case 'foice': {
      // cabo comprido
      ctx.fillStyle = gradVertical(ctx, 0, 1, '#43304f', '#1d1428');
      rr(ctx, -4, -136, 8, 160, 3);
      ctx.fill();
      contorno(ctx, 'rgba(8,6,14,0.95)', 2.4);
      ctx.fillStyle = OURO;
      rr(ctx, -7, -14, 14, 8, 3);
      ctx.fill();
      // lâmina em meia-lua bem aberta
      ctx.beginPath();
      ctx.moveTo(4, -134);
      ctx.quadraticCurveTo(-42, -162, -88, -112);
      ctx.quadraticCurveTo(-48, -128, -2, -104);
      ctx.closePath();
      ctx.fillStyle = gradMetal(ctx, -88, 0, { light: '#ffffff', base: '#d5c9f5', dark: '#5b4b8a' });
      ctx.fill();
      contorno(ctx, 'rgba(8,6,22,0.95)', 2.8);
      // fio emissivo
      ctx.save();
      ctx.strokeStyle = edge;
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      brilho(ctx, edge, 18);
      ctx.beginPath();
      ctx.moveTo(4, -134);
      ctx.quadraticCurveTo(-42, -162, -88, -112);
      ctx.stroke();
      ctx.restore();
      // ponta afiada
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(-88, -112);
      ctx.lineTo(-102, -96);
      ctx.lineTo(-72, -107);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = edge;
      elipse(ctx, 4, -134, 5, 5);
      ctx.fill();
      break;
    }
    case 'lanca': {
      ctx.fillStyle = gradVertical(ctx, 0, 1, '#b08752', MADEIRA_ESCURA);
      rr(ctx, -3, -150, 6, 172, 3);
      ctx.fill();
      contorno(ctx, 'rgba(10,8,16,0.6)', 1.4);
      ctx.beginPath();
      ctx.moveTo(0, -192);
      ctx.lineTo(11, -160);
      ctx.lineTo(0, -146);
      ctx.lineTo(-11, -160);
      ctx.closePath();
      ctx.fillStyle = gradMetal(ctx, -11, 11, ACO);
      ctx.fill();
      contorno(ctx, 'rgba(10,12,24,0.65)', 1.8);
      ctx.strokeStyle = edge;
      ctx.lineWidth = 1.6;
      brilho(ctx, edge, 8);
      ctx.beginPath();
      ctx.moveTo(-11, -160);
      ctx.lineTo(0, -192);
      ctx.stroke();
      semBrilho(ctx);
      // faixa
      ctx.fillStyle = '#c084fc';
      rr(ctx, -6, -142, 12, 8, 2);
      ctx.fill();
      break;
    }
    case 'tridente': {
      ctx.fillStyle = gradVertical(ctx, 0, 1, '#1e7f96', '#0d3f52');
      rr(ctx, -3.2, -138, 6.4, 160, 3);
      ctx.fill();
      contorno(ctx, 'rgba(8,12,20,0.6)', 1.4);
      ctx.strokeStyle = '#8ee8ff';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      brilho(ctx, '#4fd3e8', 10);
      ctx.beginPath();
      ctx.moveTo(0, -136);
      ctx.lineTo(0, -186);
      ctx.moveTo(-18, -136);
      ctx.quadraticCurveTo(-22, -160, -16, -176);
      ctx.moveTo(18, -136);
      ctx.quadraticCurveTo(22, -160, 16, -176);
      ctx.stroke();
      // barra
      ctx.beginPath();
      ctx.moveTo(-18, -138);
      ctx.lineTo(18, -138);
      ctx.stroke();
      semBrilho(ctx);
      break;
    }
    case 'martelo': {
      ctx.fillStyle = gradVertical(ctx, 0, 1, MADEIRA, MADEIRA_ESCURA);
      rr(ctx, -4, -112, 8, 134, 3);
      ctx.fill();
      contorno(ctx, 'rgba(10,8,16,0.6)', 1.5);
      ctx.fillStyle = gradVertical(ctx, -132, -84, ACO.light, ACO.base, ACO.dark);
      rr(ctx, -32, -132, 64, 40, 8);
      ctx.fill();
      contorno(ctx, 'rgba(10,12,24,0.7)', 2);
      ctx.fillStyle = OURO;
      rr(ctx, -32, -116, 64, 8, 3);
      ctx.fill();
      ctx.strokeStyle = edge;
      ctx.lineWidth = 2;
      brilho(ctx, edge, 8);
      ctx.beginPath();
      ctx.moveTo(-28, -128);
      ctx.lineTo(28, -128);
      ctx.stroke();
      semBrilho(ctx);
      break;
    }
    case 'chicote': {
      ctx.fillStyle = gradVertical(ctx, -8, 20, '#5b3a1e', '#2f1c0c');
      rr(ctx, -4, -10, 8, 30, 3);
      ctx.fill();
      contorno(ctx, 'rgba(10,8,16,0.6)', 1.4);
      ctx.strokeStyle = '#a9713c';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 18);
      ctx.bezierCurveTo(40, 30, 62, 4, 48, -26);
      ctx.bezierCurveTo(38, -48, 16, -44, 20, -24);
      ctx.stroke();
      ctx.strokeStyle = '#e2b077';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 18);
      ctx.bezierCurveTo(40, 30, 62, 4, 48, -26);
      ctx.stroke();
      ctx.fillStyle = edge;
      elipse(ctx, 20, -24, 4, 4);
      ctx.fill();
      break;
    }
    case 'cajado': {
      ctx.fillStyle = gradVertical(ctx, 0, 1, '#6b4a8a', '#2f1d45');
      rr(ctx, -3.6, -124, 7.2, 148, 3);
      ctx.fill();
      contorno(ctx, 'rgba(10,8,20,0.6)', 1.5);
      // ornamento
      ctx.strokeStyle = OURO;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, -140, 16, Math.PI * 0.15, Math.PI * 0.85, true);
      ctx.stroke();
      brilho(ctx, edge, 16);
      ctx.fillStyle = gradVertical(ctx, -152, -128, '#ffffff', edge, escurecer(edge, 0.4));
      elipse(ctx, 0, -140, 10, 10);
      ctx.fill();
      semBrilho(ctx);
      ctx.strokeStyle = hexA(edge, 0.7);
      ctx.lineWidth = 1.4;
      elipse(ctx, 0, -140, 17, 17);
      ctx.stroke();
      break;
    }
    case 'grimorio': {
      // livro flutuante ao lado da mão
      ctx.save();
      ctx.translate(26, -112);
      ctx.rotate(-0.14);
      brilho(ctx, edge, 14);
      ctx.fillStyle = gradVertical(ctx, -32, 32, '#5b3b8f', '#2a1747');
      rr(ctx, -24, -32, 48, 64, 5);
      ctx.fill();
      semBrilho(ctx);
      contorno(ctx, 'rgba(10,8,20,0.7)', 2);
      ctx.fillStyle = '#f3e8c8';
      rr(ctx, -16, -27, 32, 54, 3);
      ctx.fill();
      ctx.strokeStyle = 'rgba(120,90,40,0.55)';
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 4; i += 1) {
        ctx.beginPath();
        ctx.moveTo(-12, -18 + i * 10);
        ctx.lineTo(12, -18 + i * 10);
        ctx.stroke();
      }
      ctx.strokeStyle = OURO;
      ctx.lineWidth = 3;
      rr(ctx, -24, -32, 48, 64, 5);
      ctx.stroke();
      ctx.fillStyle = edge;
      brilho(ctx, edge, 10);
      ctx.beginPath();
      ctx.moveTo(0, 6);
      ctx.lineTo(6, 16);
      ctx.lineTo(0, 26);
      ctx.lineTo(-6, 16);
      ctx.closePath();
      ctx.fill();
      semBrilho(ctx);
      ctx.restore();
      break;
    }
    case 'correntes': {
      // elo na mão
      const pts = [];
      for (let i = 0; i < 8; i += 1) {
        const f = i / 7;
        pts.push({ x: 10 + Math.sin(f * 2.6) * 26 + f * 14, y: 14 + f * 74 });
      }
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      pts.forEach((p, i) => {
        ctx.strokeStyle = i % 2 === 0 ? '#cbd5e1' : '#64748b';
        ctx.beginPath();
        ctx.moveTo(p.x - 4, p.y - 3);
        ctx.lineTo(p.x + 4, p.y + 3);
        ctx.stroke();
      });
      const last = pts[pts.length - 1];
      brilho(ctx, '#ff5d3a', 10);
      ctx.fillStyle = gradVertical(ctx, last.y - 14, last.y + 14, '#e2e8f0', '#64748b');
      elipse(ctx, last.x, last.y + 8, 13, 13);
      ctx.fill();
      semBrilho(ctx);
      contorno(ctx, 'rgba(10,12,24,0.65)', 1.8);
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 3;
      for (let a = 0; a < 6; a += 1) {
        const ang = (a / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(last.x + Math.cos(ang) * 11, last.y + 8 + Math.sin(ang) * 11);
        ctx.lineTo(last.x + Math.cos(ang) * 19, last.y + 8 + Math.sin(ang) * 19);
        ctx.stroke();
      }
      break;
    }
    case 'garras': {
      const dedos = [-19, -6.5, 6.5, 19];
      dedos.forEach((dx, i) => {
        const lado = dx < 0 ? -1 : 1;
        const comp = 68 + (i === 1 || i === 2 ? 14 : 0);
        const pontaX = dx + lado * 12;
        ctx.beginPath();
        ctx.moveTo(dx - 6, -2);
        ctx.quadraticCurveTo(dx + lado * 16, -comp * 0.55, pontaX, -comp);
        ctx.quadraticCurveTo(dx + lado * 2, -comp * 0.45, dx + 6, -2);
        ctx.closePath();
        ctx.fillStyle = gradMetal(ctx, dx - 6, dx + 6, { light: '#ffffff', base: '#e2e8f0', dark: '#64748b' });
        ctx.fill();
        contorno(ctx, 'rgba(8,10,20,0.95)', 2.4);
        ctx.save();
        ctx.strokeStyle = edge;
        ctx.lineWidth = 2.8;
        ctx.lineCap = 'round';
        brilho(ctx, edge, 14);
        ctx.beginPath();
        ctx.moveTo(dx + lado * 4, -10);
        ctx.quadraticCurveTo(dx + lado * 16, -comp * 0.55, pontaX, -comp);
        ctx.stroke();
        ctx.restore();
      });
      // base metálica na mão
      ctx.fillStyle = gradMetal(ctx, -18, 18, ACO);
      rr(ctx, -19, -10, 38, 17, 6);
      ctx.fill();
      contorno(ctx, 'rgba(8,10,20,0.95)', 2.4);
      ctx.fillStyle = edge;
      elipse(ctx, 0, -1, 4, 4);
      ctx.fill();
      break;
    }
    case 'amaldicoada': {
      const edgeR = '#ff3355';
      ctx.beginPath();
      ctx.moveTo(-10, -14);
      ctx.lineTo(-13, -40);
      ctx.lineTo(-7, -42);
      ctx.lineTo(-10, -74);
      ctx.lineTo(-5, -76);
      ctx.lineTo(-6, -102);
      ctx.lineTo(0, -118);
      ctx.lineTo(6, -100);
      ctx.lineTo(4, -74);
      ctx.lineTo(9, -72);
      ctx.lineTo(7, -40);
      ctx.lineTo(12, -38);
      ctx.lineTo(10, -14);
      ctx.closePath();
      ctx.fillStyle = gradVertical(ctx, -118, -14, '#3a2a55', '#160f24', '#0d0816');
      ctx.fill();
      contorno(ctx, 'rgba(255,60,90,0.75)', 2);
      ctx.strokeStyle = edgeR;
      ctx.lineWidth = 2.2;
      brilho(ctx, edgeR, 14);
      ctx.beginPath();
      ctx.moveTo(-6, -102);
      ctx.lineTo(0, -118);
      ctx.lineTo(6, -100);
      ctx.stroke();
      // runas vermelhas
      ctx.lineWidth = 1.7;
      brilho(ctx, edgeR, 8);
      [[-2, -88, 3, -74], [3, -64, -2, -52], [-1, -46, 3, -34]].forEach((s) => {
        ctx.beginPath();
        ctx.moveTo(s[0] - 2, s[1]);
        ctx.lineTo(s[2], (s[1] + s[3]) / 2);
        ctx.lineTo(s[0] + 1, s[3]);
        ctx.stroke();
      });
      semBrilho(ctx);
      ctx.fillStyle = gradVertical(ctx, -12, 18, '#2a1630', '#100814');
      rr(ctx, -4, -12, 8, 30, 3);
      ctx.fill();
      ctx.fillStyle = edgeR;
      rr(ctx, -16, -17, 32, 6, 3);
      ctx.fill();
      break;
    }
    case 'leques': {
      ctx.save();
      ctx.translate(0, -18);
      ctx.rotate(-0.15);
      const raio = 60;
      const a0 = Math.PI * 1.08;
      const a1 = Math.PI * 1.92;
      const passos = 8;
      for (let i = 0; i < passos; i += 1) {
        const ia = a0 + ((a1 - a0) * i) / passos;
        const ib = a0 + ((a1 - a0) * (i + 1)) / passos;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(ia) * raio, Math.sin(ia) * raio);
        ctx.lineTo(Math.cos(ib) * raio, Math.sin(ib) * raio);
        ctx.closePath();
        ctx.fillStyle = i % 2 === 0 ? 'rgba(249,168,212,0.92)' : 'rgba(240,130,190,0.92)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(80,24,60,0.5)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      ctx.strokeStyle = edge;
      ctx.lineWidth = 2.2;
      brilho(ctx, edge, 10);
      ctx.beginPath();
      ctx.arc(0, 0, raio, a1, a0, true);
      ctx.stroke();
      semBrilho(ctx);
      ctx.strokeStyle = OURO;
      ctx.lineWidth = 2.6;
      for (let i = 0; i <= passos; i += 1) {
        const ang = a0 + ((a1 - a0) * i) / passos;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(ang) * raio, Math.sin(ang) * raio);
        ctx.stroke();
      }
      ctx.fillStyle = OURO;
      elipse(ctx, 0, 0, 5, 5);
      ctx.fill();
      ctx.restore();
      break;
    }
    case 'sinos': {
      ctx.strokeStyle = '#8a5a2f';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 10);
      ctx.lineTo(0, -86);
      ctx.stroke();
      const sino = (x, y, r) => {
        brilho(ctx, '#ffd27a', 10);
        ctx.beginPath();
        ctx.moveTo(x - r, y + r * 1.2);
        ctx.quadraticCurveTo(x - r * 0.9, y - r * 1.1, x, y - r * 1.2);
        ctx.quadraticCurveTo(x + r * 0.9, y - r * 1.1, x + r, y + r * 1.2);
        ctx.closePath();
        ctx.fillStyle = gradMetal(ctx, x - r, x + r, { light: '#fff3c4', base: '#e0a832', dark: '#8a5f0f' });
        ctx.fill();
        semBrilho(ctx);
        contorno(ctx, 'rgba(40,24,8,0.7)', 1.8);
        ctx.fillStyle = '#7a4f10';
        elipse(ctx, x, y + r * 1.2, r * 0.24, r * 0.24);
        ctx.fill();
      };
      sino(0, -92, 15);
      sino(22, -74, 11);
      sino(-22, -70, 11);
      break;
    }
    case 'escudo':
    case 'arco':
    case 'besta':
    case 'punhos':
    default:
      // braçadeira / punho
      ctx.fillStyle = '#cbd5e1';
      rr(ctx, -9, -8, 18, 16, 6);
      ctx.fill();
      contorno(ctx, 'rgba(10,12,24,0.7)', 1.8);
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-6, -2);
      ctx.lineTo(6, -2);
      ctx.moveTo(-6, 3);
      ctx.lineTo(6, 3);
      ctx.stroke();
      break;
  }
}

function desenharEscudo(ctx) {
  // escudo empunhado na mão esquerda (aparência espelhada)
  ctx.save();
  ctx.translate(-46, -86);
  ctx.rotate(0.08);
  brilho(ctx, '#ffcf7a', 8);
  ctx.beginPath();
  ctx.moveTo(0, -44);
  ctx.quadraticCurveTo(30, -38, 32, -14);
  ctx.quadraticCurveTo(30, 22, 0, 44);
  ctx.quadraticCurveTo(-30, 22, -32, -14);
  ctx.quadraticCurveTo(-30, -38, 0, -44);
  ctx.closePath();
  ctx.fillStyle = gradMetal(ctx, -32, 32, { light: '#eef2f7', base: '#98a3b3', dark: '#4d5666' });
  ctx.fill();
  semBrilho(ctx);
  contorno(ctx, '#1b1622', 2.4);
  ctx.strokeStyle = OURO;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, -44);
  ctx.quadraticCurveTo(30, -38, 32, -14);
  ctx.quadraticCurveTo(30, 22, 0, 44);
  ctx.quadraticCurveTo(-30, 22, -32, -14);
  ctx.quadraticCurveTo(-30, -38, 0, -44);
  ctx.stroke();
  ctx.fillStyle = OURO;
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.lineTo(10, 0);
  ctx.lineTo(0, 20);
  ctx.lineTo(-10, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// Arco vertical: empunhadura na origem, corda à esquerda e haste de madeira curvada.
function desenharArco(ctx, edge = '#ffd76a') {
  const pontaX = -52;
  const topoY = -114;
  const baseY = 114;
  const haste = () => {
    ctx.beginPath();
    ctx.moveTo(pontaX, topoY);
    ctx.quadraticCurveTo(62, 0, pontaX, baseY);
  };
  ctx.save();
  ctx.lineCap = 'round';
  // contorno escuro -> madeira -> veio claro
  haste(); ctx.strokeStyle = '#2a1608'; ctx.lineWidth = 17; ctx.stroke();
  haste(); ctx.strokeStyle = '#8a5a2c'; ctx.lineWidth = 11; ctx.stroke();
  haste(); ctx.strokeStyle = '#d9a05a'; ctx.lineWidth = 4.5; ctx.stroke();
  // brilho emissivo
  ctx.save();
  ctx.shadowColor = edge; ctx.shadowBlur = 14;
  ctx.strokeStyle = hexA(edge, 0.9); ctx.lineWidth = 2; ctx.lineCap = 'round';
  haste(); ctx.stroke();
  ctx.restore();
  // corda
  ctx.strokeStyle = 'rgba(20,12,8,0.9)'; ctx.lineWidth = 4.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(pontaX, topoY); ctx.lineTo(pontaX, baseY); ctx.stroke();
  ctx.save();
  ctx.shadowColor = edge; ctx.shadowBlur = 10;
  ctx.strokeStyle = '#fff6dc'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.moveTo(pontaX, topoY); ctx.lineTo(pontaX, baseY); ctx.stroke();
  ctx.restore();
  // empunhadura e pontas douradas
  ctx.fillStyle = '#5b3a1e';
  rr(ctx, -10, -24, 24, 48, 7);
  ctx.fill();
  contorno(ctx, '#2a1608', 2.6);
  ctx.fillStyle = OURO;
  elipse(ctx, pontaX, topoY, 7.5, 7.5); ctx.fill();
  contorno(ctx, '#2a1608', 2);
  elipse(ctx, pontaX, baseY, 7.5, 7.5); ctx.fill();
  contorno(ctx, '#2a1608', 2);
  ctx.save();
  ctx.shadowColor = edge; ctx.shadowBlur = 12;
  ctx.fillStyle = edge;
  elipse(ctx, 4, 0, 5, 5); ctx.fill();
  ctx.restore();
  ctx.restore();
}

// Besta de perfil apontando para a esquerda: coronha, limbos de aço curvos e virote carregado.
function desenharBesta(ctx, edge = '#ffd76a') {
  ctx.save();
  ctx.lineCap = 'round';
  // coronha
  ctx.fillStyle = gradVertical(ctx, -11, 11, '#8a5a2c', '#4a2f18');
  rr(ctx, -64, -10, 112, 20, 6);
  ctx.fill();
  contorno(ctx, '#2a1608', 2.8);
  // culatra
  ctx.fillStyle = '#6b4423';
  ctx.beginPath();
  ctx.moveTo(46, -10); ctx.lineTo(76, -24); ctx.lineTo(76, 16); ctx.lineTo(46, 10);
  ctx.closePath();
  ctx.fill();
  contorno(ctx, '#2a1608', 2.6);
  // limbos de aço (verticais)
  const limbo = () => {
    ctx.beginPath();
    ctx.moveTo(-50, -76);
    ctx.quadraticCurveTo(-88, 0, -50, 76);
  };
  limbo(); ctx.strokeStyle = '#1b1622'; ctx.lineWidth = 16; ctx.stroke();
  limbo(); ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 10; ctx.stroke();
  limbo(); ctx.strokeStyle = '#eef2f7'; ctx.lineWidth = 4; ctx.stroke();
  ctx.save();
  ctx.shadowColor = edge; ctx.shadowBlur = 14;
  ctx.strokeStyle = hexA(edge, 0.9); ctx.lineWidth = 2;
  limbo(); ctx.stroke();
  ctx.restore();
  // corda esticada até o gatilho
  ctx.strokeStyle = '#fff6dc'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.moveTo(-50, -76); ctx.lineTo(-22, 0); ctx.lineTo(-50, 76); ctx.stroke();
  // virote carregado com ponta luminosa
  ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 4.5;
  ctx.beginPath(); ctx.moveTo(-8, -2); ctx.lineTo(-108, -2); ctx.stroke();
  ctx.save();
  ctx.shadowColor = edge; ctx.shadowBlur = 18;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(-130, -2); ctx.lineTo(-104, -13); ctx.lineTo(-111, -2); ctx.lineTo(-104, 9);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // detalhe dourado na coronha
  ctx.fillStyle = OURO;
  rr(ctx, -6, -6, 30, 6, 3);
  ctx.fill();
  ctx.restore();
}

// ============================================================
// CLASSE PRINCIPAL
// ============================================================

export class CharacterRenderer {
  constructor(manifest = null) {
    this.manifest = manifest || {};
    this.cache = new Map();
    this.rigCache = new Map();
    this.limiteCache = 64;
    this.q = 1;
    this.tmp = document.createElement('canvas');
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
    Object.keys(chars).forEach((id) => {
      this._carregarImagem(id, chars[id]);
    });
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
            if (r > 180 && g < 90 && b > 180) {
              px[i + 3] = 0;
            }
          }
          cx.putImageData(data, 0, 0);
        } catch (e) { /* CORS ou outro: mantém imagem original */ }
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
    this._desenharCorpo(c, fighter);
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
    g.addColorStop(0, 'rgba(255, 238, 205, 0.2)');
    g.addColorStop(0.22, 'rgba(255, 238, 205, 0.05)');
    g.addColorStop(0.5, 'rgba(0, 0, 0, 0)');
    g.addColorStop(0.82, 'rgba(14, 8, 30, 0.14)');
    g.addColorStop(1, 'rgba(14, 8, 30, 0.4)');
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

  // ---------- RIG: uma peça em cache por parte do corpo ----------
  _configVisual(fighter) {
    const v1 = (fighter.raca1 && fighter.raca1.visual) || {};
    const v2 = fighter.raca2 ? (fighter.raca2.visual || {}) : null;
    const armaduraId = fighter.armadura ? fighter.armadura.id : 'couro';
    const pal = ARMADURAS_VISUAL[armaduraId] || ARMADURAS_VISUAL.ferro;
    const corpo = v1.corpo || 'normal';
    const pele = v1.pele || '#f0c39a';
    const cabelo = v1.cabelo || '#4a3423';
    const olhos = v1.olhos || '#ffe9a8';
    const orelhas = v1.orelhas || 'redondas';
    const chifres = v1.chifres || (v2 && v2.chifres) || null;
    const asas = v1.asas || (v2 && v2.asas) || null;
    const cauda = v1.cauda || (v2 && v2.cauda) || null;
    const halo = !!(v1.halo || (v2 && v2.halo));
    const valquiria = !!v1.valquiria;
    const poderCor = (fighter.poder && fighter.poder.id !== 'sem' && fighter.poder.cor) || pal.glow;
    const armasTipo = fighter.arma ? fighter.arma.tipo : 'punhos';
    const dupla = armasTipo === 'espadasCurvas' || armasTipo === 'espadaDupla' || armasTipo === 'adagas';
    return { v1, v2, armaduraId, pal, corpo, pele, cabelo, olhos, orelhas, chifres, asas, cauda, halo, valquiria, poderCor, armasTipo, dupla };
  }

  _desenharCostas(ctx, cfg) {
    if (cfg.asas) this._desenharAsas(ctx, cfg.asas, cfg.pele);
    if (cfg.cauda) this._desenharCauda(ctx, cfg.cauda, cfg.cabelo, cfg.pele);
    if (hallowed(cfg.halo)) this._desenharHalo(ctx);
  }

  _desenharBaseSombra(ctx) {
    const g = ctx.createLinearGradient(0, -70, 0, 6);
    g.addColorStop(0, '#1f1b2e');
    g.addColorStop(1, 'rgba(10,7,20,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-26, -64);
    ctx.quadraticCurveTo(-34, -24, -20, 4);
    ctx.quadraticCurveTo(-8, -6, 0, 4);
    ctx.quadraticCurveTo(8, -6, 20, 4);
    ctx.quadraticCurveTo(34, -24, 26, -64);
    ctx.closePath();
    ctx.fill();
  }

  _desenharBracoTrasComArma(ctx, cfg) {
    const { pal, pele, armaduraId, corpo } = cfg;
    this._desenharBraco(ctx, -30, -110, -46, -82, pal, pele, armaduraId, corpo, false, -1);
    this._desenharArmaTras(ctx, cfg);
  }

  _desenharArmaTras(ctx, cfg) {
    const { poderCor, armasTipo, dupla } = cfg;
    if (dupla) {
      ctx.save();
      ctx.translate(-46, -84);
      ctx.rotate(0.16);
      ctx.scale(-1, 1);
      ctx.scale(1.32, 1.32);
      if (armasTipo === 'espadasCurvas') laminaCurva(ctx, VIOLETA);
      else if (armasTipo === 'adagas') desenharArmaUnica(ctx, { tipo: 'adagas' }, poderCor);
      else desenharArmaUnica(ctx, { tipo: 'espada' }, poderCor);
      ctx.restore();
    } else if (armasTipo === 'arco') {
      ctx.save();
      ctx.translate(-50, -142);
      ctx.scale(0.8, 0.8);
      desenharArco(ctx, poderCor);
      ctx.restore();
    } else if (armasTipo === 'besta') {
      ctx.save();
      ctx.translate(-40, -92);
      ctx.scale(1.0, 1.0);
      desenharBesta(ctx, poderCor);
      ctx.restore();
    } else if (armasTipo === 'escudo') {
      desenharEscudo(ctx);
    }
  }

  _desenharCabecaCompleta(ctx, fighter, cfg) {
    const { v1, pele, cabelo, olhos, orelhas, chifres, corpo, valquiria, poderCor, armaduraId, pal, halo } = cfg;
    this._desenharCabeca(ctx, {
      pele, cabelo, olhos, orelhas, chifres, corpo, valquiria, poderCor, armaduraId, pal,
      cabeloLongo: !!v1.cabeloLongo, elmoAsas: !!v1.elmoAsas, halo,
      chapeu: !!v1.chapeu, mascara: !!v1.mascara, barba: !!v1.barba, presas: !!v1.presas,
      capa: !!v1.capa, escamas: !!v1.escamas, pelo: !!v1.pelo, ciclope: !!v1.ciclope
    });
  }

  _desenharBracoFrenteComArma(ctx, fighter, cfg) {
    const { pal, pele, armaduraId, corpo } = cfg;
    this._desenharBraco(ctx, 30, -110, 46, -82, pal, pele, armaduraId, corpo, true, 1);
    this._desenharArmaFrente(ctx, fighter, cfg);
  }

  _desenharArmaFrente(ctx, fighter, cfg) {
    const { poderCor, armasTipo } = cfg;
    ctx.save();
    ctx.translate(46, -84);
    ctx.rotate(-0.06);
    ctx.scale(1.38, 1.38);
    if (armasTipo === 'espadasCurvas') laminaCurva(ctx, VIOLETA);
    else if (armasTipo === 'escudo' || armasTipo === 'espadaDupla') desenharArmaUnica(ctx, { tipo: 'espada' }, poderCor);
    else if (armasTipo === 'arco' || armasTipo === 'besta') desenharArmaUnica(ctx, { tipo: 'punhos' }, poderCor);
    else desenharArmaUnica(ctx, fighter.arma, poderCor);
    ctx.restore();
  }

  // Perna em dois ossos: coxa (pivô no quadril) e canela+bota (pivô no joelho).
  _desenharPernaParte(ctx, pal, armaduraId, corpo, pele, lado, parte) {
    const osso = corpo === 'osso';
    const semArmadura = armaduraId === 'semArmadura';
    const corPerna = osso ? '#e8e4d8' : (semArmadura ? '#3b2c4a' : escurecer(pal.dark, 0.25));
    const corBota = osso ? '#d6d2c4' : (semArmadura ? '#5b3a1e' : pal.base);
    const cx = lado === 1 ? 12.5 : -12.5;
    if (parte === 'coxa') {
      ctx.fillStyle = gradVertical(ctx, -62, -30, corPerna, escurecer(corPerna, 0.35));
      rr(ctx, cx - 9.5, -62, 19, 34, 8);
      ctx.fill();
      contorno(ctx, 'rgba(12,10,22,0.8)', 2.4);
      return;
    }
    ctx.fillStyle = gradVertical(ctx, -36, -12, clarear(corPerna, 0.06), escurecer(corPerna, 0.35));
    rr(ctx, cx - 9.5, -36, 19, 28, 7);
    ctx.fill();
    contorno(ctx, 'rgba(12,10,22,0.8)', 2.4);
    // bota / greva
    const bx = lado === 1 ? 1 : -25;
    ctx.fillStyle = gradVertical(ctx, -22, 0, clarear(corBota, 0.15), corBota, escurecer(corBota, 0.3));
    ctx.beginPath();
    ctx.moveTo(bx, -22);
    ctx.lineTo(bx + 24, -22);
    ctx.lineTo(bx + 24 + lado * 3, -5);
    ctx.quadraticCurveTo(bx + 24 + lado * 3, 2, bx + 18 + lado * 3, 2);
    ctx.lineTo(bx - 2 + lado * 1, 2);
    ctx.quadraticCurveTo(bx - 3, -2, bx, -8);
    ctx.closePath();
    ctx.fill();
    contorno(ctx, 'rgba(12,10,22,0.8)', 2.4);
    if (!osso && !semArmadura) {
      // joelheira cobre a emenda do joelho
      ctx.fillStyle = gradMetal(ctx, cx - 10, cx + 10, pal);
      elipse(ctx, cx, -33, 10, 8);
      ctx.fill();
      contorno(ctx, 'rgba(12,10,22,0.8)', 2.2);
      ctx.strokeStyle = hexA(pal.light, 0.8);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(bx + 3, -16);
      ctx.lineTo(bx + 20, -16);
      ctx.stroke();
    }
  }

  // Braço em dois ossos: superior (pivô no ombro) e antebraço+mão (pivô no cotovelo).
  _desenharBracoParte(ctx, cfg, frente, parte) {
    const { pal, pele, armaduraId, corpo } = cfg;
    const osso = corpo === 'osso';
    const sombra = corpo === 'sombra';
    const semArmadura = armaduraId === 'semArmadura';
    const corManga = osso ? '#e8e4d8' : (sombra ? '#2a2440' : (semArmadura ? pele : escurecer(pal.base, 0.12)));
    const lado = frente ? 1 : -1;
    const ombro = [30 * lado, -110];
    const cotovelo = [40 * lado, -94];
    const mao = [46 * lado, -82];
    const a = parte === 'superior' ? ombro : cotovelo;
    const b = parte === 'superior' ? cotovelo : mao;
    ctx.save();
    ctx.lineCap = 'round';
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    // Largura afunilada: mais grosso no ombro, mais fino na mão (menos “tubo”).
    const w0 = (parte === 'superior' ? 10 : 8) * (osso ? 0.85 : 1);
    const w1 = (parte === 'superior' ? 7.5 : 5.5) * (osso ? 0.85 : 1);
    const p0a = [a[0] + nx * w0, a[1] + ny * w0];
    const p0b = [a[0] - nx * w0, a[1] - ny * w0];
    const p1a = [b[0] + nx * w1, b[1] + ny * w1];
    const p1b = [b[0] - nx * w1, b[1] - ny * w1];
    // contorno
    ctx.fillStyle = 'rgba(12,10,22,0.9)';
    ctx.beginPath();
    ctx.moveTo(p0a[0], p0a[1]);
    ctx.lineTo(p0b[0], p0b[1]);
    ctx.lineTo(p1b[0], p1b[1]);
    ctx.lineTo(p1a[0], p1a[1]);
    ctx.closePath();
    ctx.fill();
    // volume: gradiente perpendicular ao osso
    const mx = (a[0] + b[0]) / 2;
    const my = (a[1] + b[1]) / 2;
    const grad = ctx.createLinearGradient(mx - nx * w0, my - ny * w0, mx + nx * w0, my + ny * w0);
    grad.addColorStop(0, clarear(corManga, 0.22));
    grad.addColorStop(0.5, corManga);
    grad.addColorStop(1, escurecer(corManga, 0.32));
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(p0a[0] - nx * 1.2, p0a[1] - ny * 1.2);
    ctx.lineTo(p0b[0] + nx * 1.2, p0b[1] + ny * 1.2);
    ctx.lineTo(p1b[0] + nx * 1.2, p1b[1] + ny * 1.2);
    ctx.lineTo(p1a[0] - nx * 1.2, p1a[1] - ny * 1.2);
    ctx.closePath();
    ctx.fill();
    // filete de luz especular
    ctx.strokeStyle = hexA('#ffffff', 0.26);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p0a[0] - nx * 0.6, p0a[1] - ny * 0.6);
    ctx.lineTo(p1a[0] - nx * 0.6, p1a[1] - ny * 0.6);
    ctx.stroke();
    ctx.restore();
    if (parte === 'inferior') {
      if (!osso && !sombra && !semArmadura) {
        ctx.fillStyle = gradMetal(ctx, mao[0] - 10, mao[0] + 10, pal);
        rr(ctx, mao[0] - 9, mao[1] - 8, 18, 15, 6);
        ctx.fill();
        contorno(ctx, 'rgba(12,10,22,0.8)', 2.2);
      }
      ctx.fillStyle = osso ? '#f0ede4' : (sombra ? '#3a3160' : pele);
      elipse(ctx, mao[0], mao[1], 8.5, 8.5);
      ctx.fill();
      contorno(ctx, 'rgba(12,10,22,0.8)', 2.2);
    }
  }

  _renderParteRig(fighter, tipo) {
    const cfg = this._configVisual(fighter);
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(CW * this.q);
    canvas.height = Math.round(CH * this.q);
    const c = canvas.getContext('2d');
    c.setTransform(this.q, 0, 0, this.q, 0, 0);
    c.translate(AX, AY);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    const { pal, armaduraId, corpo, pele } = cfg;
    switch (tipo) {
      case 'costa': this._desenharCostas(c, cfg); break;
      case 'baseSombra': this._desenharBaseSombra(c); break;
      case 'coxaEsq': this._desenharPernaParte(c, pal, armaduraId, corpo, pele, -1, 'coxa'); break;
      case 'canelaEsq': this._desenharPernaParte(c, pal, armaduraId, corpo, pele, -1, 'canela'); break;
      case 'coxaDir': this._desenharPernaParte(c, pal, armaduraId, corpo, pele, 1, 'coxa'); break;
      case 'canelaDir': this._desenharPernaParte(c, pal, armaduraId, corpo, pele, 1, 'canela'); break;
      case 'bracoTrasSup': this._desenharBracoParte(c, cfg, false, 'superior'); break;
      case 'bracoTrasInf':
        this._desenharBracoParte(c, cfg, false, 'inferior');
        this._desenharArmaTras(c, cfg);
        break;
      case 'tronco':
        this._desenharTorso(c, pal, armaduraId, pele, corpo, cfg.valquiria, cfg.poderCor);
        this._desenharFaixaEstilo(c, fighter);
        break;
      case 'cabeca': this._desenharCabecaCompleta(c, fighter, cfg); break;
      case 'capa': this._desenharCapa(c); break;
      case 'bracoFrenteSup': this._desenharBracoParte(c, cfg, true, 'superior'); break;
      case 'bracoFrenteInf':
        this._desenharBracoParte(c, cfg, true, 'inferior');
        this._desenharArmaFrente(c, fighter, cfg);
        break;
      case 'sigilo': this._desenharSigiloGolpe(c, fighter, cfg.poderCor); break;
      default: break;
    }
    this._aplicarVolume(c);
    return canvas;
  }

  _obterRig(fighter) {
    const cfg = this._configVisual(fighter);
    if (cfg.corpo === 'slime') return null;
    const chave = this._chave(fighter);
    if (this.rigCache.has(chave)) return this.rigCache.get(chave);
    const temCostas = !!(cfg.asas || cfg.cauda || cfg.halo);
    const sombra = cfg.corpo === 'sombra';
    const rig = {
      costa: temCostas ? this._renderParteRig(fighter, 'costa') : null,
      coxaEsq: this._renderParteRig(fighter, sombra ? 'baseSombra' : 'coxaEsq'),
      canelaEsq: sombra ? null : this._renderParteRig(fighter, 'canelaEsq'),
      coxaDir: sombra ? null : this._renderParteRig(fighter, 'coxaDir'),
      canelaDir: sombra ? null : this._renderParteRig(fighter, 'canelaDir'),
      bracoTras: this._renderParteRig(fighter, 'bracoTrasSup'),
      antebracoTras: this._renderParteRig(fighter, 'bracoTrasInf'),
      tronco: this._renderParteRig(fighter, 'tronco'),
      cabeca: this._renderParteRig(fighter, 'cabeca'),
      capa: cfg.v1.capa ? this._renderParteRig(fighter, 'capa') : null,
      bracoFrente: this._renderParteRig(fighter, 'bracoFrenteSup'),
      antebracoFrente: this._renderParteRig(fighter, 'bracoFrenteInf'),
      sigilo: fighter.golpe ? this._renderParteRig(fighter, 'sigilo') : null
    };
    this.rigCache.set(chave, rig);
    // Cada rig tem 12 canvases: manter só os últimos lutadores limita a memória.
    if (this.rigCache.size > 6) {
      const primeira = this.rigCache.keys().next().value;
      this.rigCache.delete(primeira);
    }
    return rig;
  }

  // Desenha uma peça do rig girada em torno do próprio pivô, com a espessura 2.5D por sombra.
  _desenharParteRig(ctx, spr, pivo, ang, s, respira, flash) {
    if (!spr) return;
    const tx = pivo[0] * s;
    const ty = pivo[1] * s + respira;
    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate(ang);
    ctx.translate(-tx, -ty);
    ctx.shadowColor = 'rgba(10, 6, 20, 0.9)';
    ctx.shadowOffsetX = 5.5 * s * this.q;
    ctx.shadowOffsetY = -1.9 * s * this.q;
    ctx.shadowBlur = 0;
    const dx = -AX * s;
    const dy = -AY * s + respira;
    const w = CW * s;
    const h = CH * s;
    if (flash > 0.01) {
      const tc = this.tmp.getContext('2d');
      tc.setTransform(1, 0, 0, 1, 0, 0);
      tc.globalCompositeOperation = 'source-over';
      tc.clearRect(0, 0, this.tmp.width, this.tmp.height);
      tc.drawImage(spr, 0, 0);
      tc.globalCompositeOperation = 'source-atop';
      tc.fillStyle = `rgba(255,255,255,${Math.min(1, flash) * 0.88})`;
      tc.fillRect(0, 0, this.tmp.width, this.tmp.height);
      tc.globalCompositeOperation = 'source-over';
      ctx.drawImage(this.tmp, 0, 0, this.tmp.width, this.tmp.height, dx, dy, w, h);
    } else {
      ctx.drawImage(spr, dx, dy, w, h);
    }
    ctx.restore();
  }

  corAura(fighter) {
    if (fighter.raca1 && fighter.raca1.visual && fighter.raca1.visual.aura) return fighter.raca1.visual.aura;
    if (fighter.raca2 && fighter.raca2.visual && fighter.raca2.visual.aura) return fighter.raca2.visual.aura;
    if (fighter.poder && fighter.poder.id !== 'sem' && fighter.poder.cor) return fighter.poder.cor;
    return '#ffb454';
  }

  // ---------- desenho em camadas ----------
  _desenharCorpo(ctx, fighter) {
    const v1 = (fighter.raca1 && fighter.raca1.visual) || {};
    const v2 = fighter.raca2 ? (fighter.raca2.visual || {}) : null;
    const armaduraId = fighter.armadura ? fighter.armadura.id : 'couro';
    const pal = ARMADURAS_VISUAL[armaduraId] || ARMADURAS_VISUAL.ferro;
    const corpo = v1.corpo || 'normal';
    const pele = v1.pele || '#f0c39a';
    const cabelo = v1.cabelo || '#4a3423';
    const olhos = v1.olhos || '#ffe9a8';
    const orelhas = v1.orelhas || 'redondas';
    const chifres = v1.chifres || (v2 && v2.chifres) || null;
    const asas = v1.asas || (v2 && v2.asas) || null;
    const cauda = v1.cauda || (v2 && v2.cauda) || null;
    const halo = !!(v1.halo || (v2 && v2.halo));
    const valquiria = !!v1.valquiria;
    const poderCor = (fighter.poder && fighter.poder.id !== 'sem' && fighter.poder.cor) || pal.glow;
    const armasTipo = fighter.arma ? fighter.arma.tipo : 'punhos';
    const dupla = armasTipo === 'espadasCurvas' || armasTipo === 'espadaDupla' || armasTipo === 'adagas';

    if (asas) this._desenharAsas(ctx, asas, pele);
    if (cauda) this._desenharCauda(ctx, cauda, cabelo, pele);
    if (hallowed(halo)) this._desenharHalo(ctx);

    // Corpos muito especiais (slime) são desenhados inteiros à parte.
    if (corpo === 'slime') {
      this._desenharSlime(ctx, pele, olhos, armaduraId, pal);
      return;
    }

    // Pernas / base do corpo
    if (corpo === 'sombra') {
      // base esvoaçante de sombra
      const g = ctx.createLinearGradient(0, -70, 0, 6);
      g.addColorStop(0, '#1f1b2e');
      g.addColorStop(1, 'rgba(10,7,20,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(-26, -64);
      ctx.quadraticCurveTo(-34, -24, -20, 4);
      ctx.quadraticCurveTo(-8, -6, 0, 4);
      ctx.quadraticCurveTo(8, -6, 20, 4);
      ctx.quadraticCurveTo(34, -24, 26, -64);
      ctx.closePath();
      ctx.fill();
    } else {
      this._desenharPernas(ctx, pal, armaduraId, corpo, pele);
    }

    // Braço de trás (esquerdo) + arma de duas mãos / escudo / arco
    const ESCALA_ARMA = 1.38; // armas ~38% maiores
    this._desenharBraco(ctx, -30, -110, -46, -82, pal, pele, armaduraId, corpo, false, -1);
    if (dupla) {
      ctx.save();
      ctx.translate(-46, -84);
      ctx.rotate(0.16);
      ctx.scale(-1, 1);
      ctx.scale(1.32, 1.32);
      if (armasTipo === 'espadasCurvas') laminaCurva(ctx, VIOLETA);
      else if (armasTipo === 'adagas') desenharArmaUnica(ctx, { tipo: 'adagas' }, poderCor);
      else desenharArmaUnica(ctx, { tipo: 'espada' }, poderCor);
      ctx.restore();
    } else if (armasTipo === 'arco') {
      ctx.save();
      ctx.translate(-50, -142);
      ctx.scale(0.8, 0.8);
      desenharArco(ctx, poderCor);
      ctx.restore();
    } else if (armasTipo === 'besta') {
      ctx.save();
      ctx.translate(-40, -92);
      ctx.scale(1.0, 1.0);
      desenharBesta(ctx, poderCor);
      ctx.restore();
    } else if (armasTipo === 'escudo') {
      desenharEscudo(ctx);
    }

    // Torso + ombreiras + cinto
    this._desenharTorso(ctx, pal, armaduraId, pele, corpo, valquiria, poderCor);

    // Cabeça completa (cabelo, elmo, chifres, rosto)
    this._desenharCabeca(ctx, {
      pele, cabelo, olhos, orelhas, chifres, corpo, valquiria, poderCor, armaduraId, pal,
      cabeloLongo: !!v1.cabeloLongo, elmoAsas: !!v1.elmoAsas, halo,
      chapeu: !!v1.chapeu, mascara: !!v1.mascara, barba: !!v1.barba, presas: !!v1.presas,
      capa: !!v1.capa, escamas: !!v1.escamas, pelo: !!v1.pelo, ciclope: !!v1.ciclope
    });

    if (v1.capa) this._desenharCapa(ctx);

    // Braço da frente (direito) + arma principal
    this._desenharBraco(ctx, 30, -110, 46, -82, pal, pele, armaduraId, corpo, true, 1);
    ctx.save();
    ctx.translate(46, -84);
    ctx.rotate(-0.06);
    ctx.scale(ESCALA_ARMA, ESCALA_ARMA);
    if (armasTipo === 'espadasCurvas') laminaCurva(ctx, VIOLETA);
    else if (armasTipo === 'escudo' || armasTipo === 'espadaDupla') desenharArmaUnica(ctx, { tipo: 'espada' }, poderCor);
    else if (armasTipo === 'arco' || armasTipo === 'besta') desenharArmaUnica(ctx, { tipo: 'punhos' }, poderCor);
    else desenharArmaUnica(ctx, fighter.arma, poderCor);
    ctx.restore();

    // Estilo de luta (faixa colorida) e golpe final (sigilo flutuante) também marcam o visual.
    this._desenharFaixaEstilo(ctx, fighter);
    this._desenharSigiloGolpe(ctx, fighter, poderCor);
  }

  _desenharFaixaEstilo(ctx, fighter) {
    const estilo = fighter.estilo;
    if (!estilo) return;
    const cor = estilo.cor || '#e8b25c';
    ctx.save();
    ctx.lineCap = 'butt';
    ctx.strokeStyle = 'rgba(12,10,22,0.8)';
    ctx.lineWidth = 15;
    ctx.beginPath();
    ctx.moveTo(27, -114);
    ctx.lineTo(-25, -62);
    ctx.stroke();
    ctx.strokeStyle = cor;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(27, -114);
    ctx.lineTo(-25, -62);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(25, -112);
    ctx.lineTo(-17, -70);
    ctx.stroke();
    ctx.restore();
  }

  _desenharSigiloGolpe(ctx, fighter, poderCor) {
    const golpe = fighter.golpe;
    if (!golpe) return;
    const cor = golpe.cor || poderCor || '#ffb454';
    const x = -52;
    const y = -226;
    ctx.save();
    brilho(ctx, cor, 16);
    const g = ctx.createRadialGradient(x, y, 1, x, y, 17);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.45, cor);
    g.addColorStop(1, hexA(cor, 0));
    ctx.fillStyle = g;
    elipse(ctx, x, y, 17, 17);
    ctx.fill();
    ctx.strokeStyle = cor;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(x, y - 10);
    ctx.lineTo(x + 8, y);
    ctx.lineTo(x, y + 10);
    ctx.lineTo(x - 8, y);
    ctx.closePath();
    ctx.stroke();
    ctx.strokeStyle = hexA(cor, 0.7);
    ctx.lineWidth = 1.4;
    elipse(ctx, x, y, 15, 6, -0.4);
    ctx.stroke();
    semBrilho(ctx);
    ctx.restore();
  }

  _desenharPernas(ctx, pal, armaduraId, corpo, pele, apenasLado = 0) {
    const osso = corpo === 'osso';
    const semArmadura = armaduraId === 'semArmadura';
    const corPerna = osso ? '#e8e4d8' : (semArmadura ? '#3b2c4a' : escurecer(pal.dark, 0.25));
    const corBota = osso ? '#d6d2c4' : (semArmadura ? '#5b3a1e' : pal.base);
    [-1, 1].forEach((lado) => {
      if (apenasLado && lado !== apenasLado) return;
      const x = lado === 1 ? 3 : -22;
      ctx.fillStyle = gradVertical(ctx, -62, -14, corPerna, escurecer(corPerna, 0.35));
      rr(ctx, x, -62, 19, 48, 8);
      ctx.fill();
      contorno(ctx, 'rgba(12,10,22,0.8)', 2.4);
      // bota / greva
      ctx.fillStyle = gradVertical(ctx, -22, 0, clarear(corBota, 0.15), corBota, escurecer(corBota, 0.3));
      const bx = lado === 1 ? 1 : -25;
      ctx.beginPath();
      ctx.moveTo(bx, -22);
      ctx.lineTo(bx + 24, -22);
      ctx.lineTo(bx + 24 + lado * 3, -5);
      ctx.quadraticCurveTo(bx + 24 + lado * 3, 2, bx + 18 + lado * 3, 2);
      ctx.lineTo(bx - 2 + lado * 1, 2);
      ctx.quadraticCurveTo(bx - 3, -2, bx, -8);
      ctx.closePath();
      ctx.fill();
      contorno(ctx, 'rgba(12,10,22,0.8)', 2.4);
      if (!osso && !semArmadura) {
        ctx.strokeStyle = hexA(pal.light, 0.8);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(bx + 3, -16);
        ctx.lineTo(bx + 20, -16);
        ctx.stroke();
      }
    });
  }

  _desenharBraco(ctx, sx, sy, hx, hy, pal, pele, armaduraId, corpo, frente, lado) {
    const osso = corpo === 'osso';
    const sombra = corpo === 'sombra';
    const semArmadura = armaduraId === 'semArmadura';
    const corManga = osso ? '#e8e4d8' : (sombra ? '#2a2440' : (semArmadura ? pele : escurecer(pal.base, 0.12)));
    ctx.strokeStyle = corManga;
    ctx.lineWidth = 15;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo((sx + hx) / 2 + lado * 2, (sy + hy) / 2 + 6, hx, hy);
    ctx.stroke();
    // contorno do braço
    ctx.strokeStyle = 'rgba(12,10,22,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sx + lado * 7, sy - 3);
    ctx.quadraticCurveTo((sx + hx) / 2 + lado * 9, (sy + hy) / 2 + 6, hx + lado * 7, hy + 1);
    ctx.stroke();
    // luva / bracelete
    if (!osso && !sombra && !semArmadura) {
      ctx.fillStyle = gradMetal(ctx, hx - 10, hx + 10, pal);
      rr(ctx, hx - 9, hy - 8, 18, 15, 6);
      ctx.fill();
      contorno(ctx, 'rgba(12,10,22,0.8)', 2.2);
    }
    // mão
    ctx.fillStyle = osso ? '#f0ede4' : (sombra ? '#3a3160' : pele);
    elipse(ctx, hx, hy, 8.5, 8.5);
    ctx.fill();
    contorno(ctx, 'rgba(12,10,22,0.8)', 2.2);
  }

  _desenharTorso(ctx, pal, armaduraId, pele, corpo, valquiria, poderCor) {
    const osso = corpo === 'osso';
    const sombra = corpo === 'sombra';
    const semArmadura = armaduraId === 'semArmadura';
    // Largura dos ombros/torso bem diferente por raça (esguio, normal, parrudo, bruto...).
    const LARGURAS = { esguio: 24, normal: 31, atletico: 33, parrudo: 39, bruto: 46, pedra: 44, osso: 27, esfarrapado: 29, sombra: 31 };
    const larguraOmbro = LARGURAS[corpo] || 31;
    const larguraCintura = (corpo === 'bruto' || corpo === 'pedra') ? 25 : (corpo === 'parrudo' ? 23 : (corpo === 'esguio' ? 16 : 21));

    // formato do tronco
    const forma = () => {
      ctx.beginPath();
      ctx.moveTo(-larguraOmbro, -114);
      ctx.quadraticCurveTo(-larguraOmbro - 2, -92, -larguraCintura, -60);
      ctx.lineTo(larguraCintura, -60);
      ctx.quadraticCurveTo(larguraOmbro + 2, -92, larguraOmbro, -114);
      ctx.quadraticCurveTo(0, -124, -larguraOmbro, -114);
      ctx.closePath();
    };

    if (osso) {
      // costelas e coluna
      ctx.fillStyle = gradVertical(ctx, -118, -58, '#f3f0e6', '#b9b4a4');
      forma();
      ctx.fill();
      contorno(ctx, 'rgba(40,34,28,0.7)', 2.2);
      ctx.strokeStyle = 'rgba(90,80,64,0.6)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i += 1) {
        ctx.beginPath();
        ctx.moveTo(-20, -102 + i * 9);
        ctx.quadraticCurveTo(0, -96 + i * 9, 20, -102 + i * 9);
        ctx.stroke();
      }
    } else if (semArmadura && !sombra) {
      // roupa simples: túnica + pele nos ombros
      ctx.fillStyle = gradVertical(ctx, -120, -58, '#6b4a8a', '#3d2856', '#241634');
      forma();
      ctx.fill();
      contorno(ctx, 'rgba(12,10,22,0.8)', 2.6);
      // faixa/cinto
      ctx.fillStyle = '#c9a24a';
      rr(ctx, -23, -68, 46, 9, 4);
      ctx.fill();
      contorno(ctx, 'rgba(12,10,22,0.8)', 2);
      ctx.fillStyle = '#ffe9a0';
      rr(ctx, -6, -69, 12, 11, 3);
      ctx.fill();
      // gola
      ctx.strokeStyle = '#b796e0';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-18, -116);
      ctx.quadraticCurveTo(0, -104, 18, -116);
      ctx.stroke();
    } else if (sombra) {
      ctx.fillStyle = gradVertical(ctx, -120, -58, '#3a3260', '#1b1630', '#0d0a1a');
      forma();
      ctx.fill();
      contorno(ctx, 'rgba(180,150,255,0.55)', 2.2);
      // garras de energia no peito
      ctx.strokeStyle = hexA(poderCor, 0.9);
      ctx.lineWidth = 2;
      brilho(ctx, poderCor, 10);
      ctx.beginPath();
      ctx.moveTo(-14, -100);
      ctx.lineTo(0, -84);
      ctx.lineTo(14, -100);
      ctx.moveTo(-10, -78);
      ctx.lineTo(0, -70);
      ctx.lineTo(10, -78);
      ctx.stroke();
      semBrilho(ctx);
    } else {
      // armadura metálica com gradiente e brilho
      ctx.fillStyle = gradVertical(ctx, -120, -58, pal.light, pal.base, pal.dark);
      forma();
      ctx.fill();
      contorno(ctx, 'rgba(12,10,22,0.85)', 2.8);

      // placa peitoral interna
      ctx.fillStyle = hexA(pal.light, 0.28);
      ctx.beginPath();
      ctx.moveTo(-larguraOmbro + 8, -110);
      ctx.quadraticCurveTo(-10, -116, 0, -104);
      ctx.quadraticCurveTo(10, -116, larguraOmbro - 8, -110);
      ctx.quadraticCurveTo(larguraOmbro - 12, -86, 10, -66);
      ctx.lineTo(-10, -66);
      ctx.quadraticCurveTo(-larguraOmbro + 12, -86, -larguraOmbro + 8, -110);
      ctx.closePath();
      ctx.fill();

      // cinto
      ctx.fillStyle = escurecer(pal.dark, 0.35);
      rr(ctx, -larguraCintura - 2, -68, (larguraCintura + 2) * 2, 10, 4);
      ctx.fill();
      ctx.fillStyle = armaduraId === 'dourada' || armaduraId === 'mitica' ? '#ffe9a0' : pal.light;
      rr(ctx, -7, -69, 14, 12, 4);
      ctx.fill();
      contorno(ctx, 'rgba(12,10,22,0.7)', 1.6);

      // detalhes por armadura
      if (armaduraId === 'dourada' || armaduraId === 'mitica') {
        ctx.strokeStyle = armaduraId === 'mitica' ? '#7df3ff' : '#fff6cf';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(-larguraOmbro + 6, -108);
        ctx.quadraticCurveTo(0, -118, larguraOmbro - 6, -108);
        ctx.stroke();
        ctx.strokeStyle = OURO_ESCURO;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-larguraOmbro + 4, -74);
        ctx.lineTo(larguraOmbro - 4, -74);
        ctx.stroke();
      }
      if (armaduraId === 'cristal' || armaduraId === 'mitica') {
        ctx.strokeStyle = '#7df3ff';
        ctx.lineWidth = 2;
        brilho(ctx, '#7df3ff', 12);
        ctx.beginPath();
        ctx.moveTo(-20, -100);
        ctx.lineTo(-8, -84);
        ctx.lineTo(-16, -72);
        ctx.moveTo(22, -104);
        ctx.lineTo(10, -88);
        ctx.lineTo(18, -74);
        ctx.stroke();
        semBrilho(ctx);
      }
      if (armaduraId === 'obsidiana' || armaduraId === 'runas' || armaduraId === 'valquiria') {
        ctx.strokeStyle = armaduraId === 'runas' || valquiria ? '#c084fc' : '#b06bff';
        ctx.lineWidth = 2;
        brilho(ctx, '#b06bff', 10);
        ctx.beginPath();
        ctx.moveTo(-22, -104);
        ctx.lineTo(-12, -92);
        ctx.lineTo(-18, -82);
        ctx.lineTo(-8, -70);
        ctx.moveTo(24, -98);
        ctx.lineTo(12, -86);
        ctx.lineTo(18, -72);
        ctx.stroke();
        semBrilho(ctx);
      }
      // gema central (emissiva)
      const corGema = valquiria ? '#b45cff' : poderCor;
      brilho(ctx, corGema, 14);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(0, -106);
      ctx.lineTo(9, -94);
      ctx.lineTo(0, -82);
      ctx.lineTo(-9, -94);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = corGema;
      ctx.beginPath();
      ctx.moveTo(0, -101);
      ctx.lineTo(5, -94);
      ctx.lineTo(0, -87);
      ctx.lineTo(-5, -94);
      ctx.closePath();
      ctx.fill();
      semBrilho(ctx);
    }

    // Ombreiras (assimétricas para a Valquíria)
    const ombreira = (lado, raio, extra) => {
      const ox = lado * (larguraOmbro - 2);
      const oy = -112;
      ctx.fillStyle = gradVertical(ctx, oy - raio, oy + raio, pal.light, pal.base, pal.dark);
      elipse(ctx, ox, oy, raio, raio * 0.82);
      ctx.fill();
      contorno(ctx, 'rgba(12,10,22,0.85)', 2.6);
      // brilho especular
      ctx.fillStyle = hexA('#ffffff', 0.35);
      elipse(ctx, ox - lado * raio * 0.25, oy - raio * 0.3, raio * 0.42, raio * 0.24, -0.5);
      ctx.fill();
      if (extra) extra(ox, oy, raio);
    };
    const semOmbreira = osso || semArmadura || sombra || corpo === 'esfarrapado';
    if (!semOmbreira) {
      if (valquiria) {
        // Ombreira esquerda grande com espinhos; direita pequena.
        ombreira(-1, 22, (ox, oy, raio) => {
          ctx.fillStyle = pal.base;
          [[-1, 0.2], [0.2, 0.9], [0.9, -0.2]].forEach((s) => {
            ctx.beginPath();
            ctx.moveTo(ox + s[0] * raio * 0.8 - 6, oy - s[1] * raio * 0.6);
            ctx.lineTo(ox + s[0] * raio * 1.9, oy - s[1] * raio * 1.6);
            ctx.lineTo(ox + s[0] * raio * 0.8 + 6, oy - s[1] * raio * 0.6);
            ctx.closePath();
            ctx.fill();
            contorno(ctx, 'rgba(12,10,22,0.8)', 2);
          });
          ctx.strokeStyle = '#b45cff';
          ctx.lineWidth = 2.2;
          brilho(ctx, '#b45cff', 10);
          ctx.beginPath();
          ctx.moveTo(ox - 12, oy - 2);
          ctx.lineTo(ox, oy + 6);
          ctx.lineTo(ox + 12, oy - 4);
          ctx.stroke();
          semBrilho(ctx);
        });
        ombreira(1, 14, (ox, oy) => {
          ctx.strokeStyle = '#c3c7dd';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(ox - 7, oy - 2);
          ctx.lineTo(ox + 7, oy - 2);
          ctx.stroke();
        });
      } else {
        const raio = corpo === 'bruto' || corpo === 'pedra' ? 19 : (corpo === 'parrudo' ? 17 : (corpo === 'esguio' ? 11 : 14));
        ombreira(-1, raio, armaduraId === 'runas' || armaduraId === 'mitica' ? (ox, oy) => {
          ctx.fillStyle = armaduraId === 'mitica' ? '#7df3ff' : '#c084fc';
          brilho(ctx, '#c084fc', 8);
          elipse(ctx, ox, oy, 4, 4);
          ctx.fill();
          semBrilho(ctx);
        } : null);
        ombreira(1, raio, null);
      }
    }
  }

  _desenharCabeca(ctx, cfg) {
    const {
      pele, cabelo, olhos, orelhas, chifres, corpo, valquiria, poderCor, armaduraId,
      cabeloLongo, elmoAsas, halo, chapeu, mascara, barba, presas, escamas, pelo, ciclope
    } = cfg;
    const osso = corpo === 'osso';
    const sombra = corpo === 'sombra';
    const cx = 0;
    const cy = -166;
    const raioX = 48;
    const raioY = 45;

    // Cabelo comprido atrás da cabeça
    if (cabeloLongo || valquiria) {
      ctx.fillStyle = gradVertical(ctx, -214, -88, cabelo, escurecer(cabelo, 0.35));
      ctx.beginPath();
      ctx.moveTo(-52, -178);
      ctx.quadraticCurveTo(-70, -130, -52, -86);
      ctx.quadraticCurveTo(-30, -96, -24, -110);
      ctx.lineTo(24, -110);
      ctx.quadraticCurveTo(30, -96, 52, -86);
      ctx.quadraticCurveTo(70, -130, 52, -178);
      ctx.closePath();
      ctx.fill();
      contorno(ctx, 'rgba(12,10,22,0.8)', 2.4);
      ctx.strokeStyle = hexA('#ffffff', 0.25);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-44, -150);
      ctx.quadraticCurveTo(-52, -120, -44, -100);
      ctx.moveTo(44, -150);
      ctx.quadraticCurveTo(52, -120, 44, -100);
      ctx.stroke();
    } else if (!osso && !sombra && !chapeu && !elmoAsas) {
      // cabelo curto atrás
      ctx.fillStyle = escurecer(cabelo, 0.15);
      elipse(ctx, 0, -176, raioX + 5, raioY + 4);
      ctx.fill();
    }

    // Orelhas
    if (orelhas !== 'nenhuma') {
      [-1, 1].forEach((lado) => {
        const ex = lado * 46;
        ctx.fillStyle = pele;
        if (orelhas === 'pontudas') {
          ctx.beginPath();
          ctx.moveTo(ex, -180);
          ctx.lineTo(ex + lado * 26, -206);
          ctx.lineTo(ex + lado * 2, -154);
          ctx.closePath();
          ctx.fill();
          contorno(ctx, 'rgba(12,10,22,0.8)', 2.2);
        } else if (orelhas === 'compridas') {
          ctx.beginPath();
          ctx.moveTo(ex, -180);
          ctx.lineTo(ex + lado * 40, -190);
          ctx.quadraticCurveTo(ex + lado * 42, -172, ex + lado * 2, -158);
          ctx.closePath();
          ctx.fill();
          contorno(ctx, 'rgba(12,10,22,0.8)', 2.2);
        } else if (orelhas === 'lobo' || orelhas === 'raposa') {
          ctx.beginPath();
          ctx.moveTo(lado * 38, -204);
          ctx.lineTo(lado * 30, -242);
          ctx.lineTo(lado * 8, -210);
          ctx.closePath();
          ctx.fill();
          contorno(ctx, 'rgba(12,10,22,0.8)', 2.2);
          ctx.fillStyle = '#f7b7c8';
          ctx.beginPath();
          ctx.moveTo(lado * 32, -210);
          ctx.lineTo(lado * 29, -232);
          ctx.lineTo(lado * 16, -212);
          ctx.closePath();
          ctx.fill();
        } else if (orelhas === 'barbatanas') {
          ctx.fillStyle = '#7fe3f2';
          ctx.beginPath();
          ctx.moveTo(ex, -172);
          ctx.lineTo(ex + lado * 26, -190);
          ctx.lineTo(ex + lado * 30, -168);
          ctx.lineTo(ex + lado * 24, -148);
          ctx.closePath();
          ctx.fill();
          contorno(ctx, 'rgba(10,30,44,0.8)', 2.2);
        } else {
          elipse(ctx, ex, -166, 8, 11);
          ctx.fill();
          contorno(ctx, 'rgba(12,10,22,0.8)', 2.2);
        }
      });
    }

    // Cabeça
    if (osso) {
      ctx.fillStyle = gradVertical(ctx, -214, -122, '#fbf8ee', '#cfc9b8');
    } else if (sombra) {
      ctx.fillStyle = gradVertical(ctx, -214, -122, '#2a2342', '#100c1e');
    } else {
      ctx.fillStyle = gradVertical(ctx, -214, -122, clarear(pele, 0.12), pele, escurecer(pele, 0.16));
    }
    elipse(ctx, cx, cy, raioX, raioY);
    ctx.fill();
    contorno(ctx, 'rgba(12,10,22,0.85)', 2.6);

    // Volume facial (bochecha iluminada e queixo em sombra)
    if (!osso && !sombra) {
      ctx.fillStyle = hexA('#ffffff', 0.18);
      elipse(ctx, -18, -184, 18, 12, -0.3);
      ctx.fill();
      // Luz de contorno (rim light) na cabeça: mais volume, menos “bola lisa”.
      ctx.strokeStyle = hexA('#ffffff', 0.2);
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(-12, -182, 34, 30, -0.35, Math.PI * 1.05, Math.PI * 1.85);
      ctx.stroke();
      // Sombra de queixo removida: parecia barba em personagens femininos.
    }

    // Cabelo da frente / topo
    if (!osso && !sombra && !elmoAsas && !chapeu) {
      ctx.fillStyle = gradVertical(ctx, -216, -184, clarear(cabelo, 0.12), cabelo);
      ctx.beginPath();
      ctx.moveTo(-50, -170);
      ctx.quadraticCurveTo(-52, -222, 0, -226);
      ctx.quadraticCurveTo(52, -222, 50, -170);
      ctx.quadraticCurveTo(40, -196, 26, -188);
      ctx.quadraticCurveTo(20, -200, 8, -190);
      ctx.quadraticCurveTo(0, -200, -10, -188);
      ctx.quadraticCurveTo(-22, -200, -28, -188);
      ctx.quadraticCurveTo(-38, -196, -50, -170);
      ctx.closePath();
      ctx.fill();
      contorno(ctx, 'rgba(12,10,22,0.75)', 2.2);
    }

    // Escamas / pelo extras
    if (!osso && !sombra) {
      if (escamas) {
        ctx.strokeStyle = hexA('#ffffff', 0.25);
        ctx.lineWidth = 1.4;
        [-28, -10, 12].forEach((dx) => {
          ctx.beginPath();
          ctx.arc(dx, -142, 7, Math.PI * 0.1, Math.PI * 0.9);
          ctx.stroke();
        });
      }
      if (pelo) {
        ctx.strokeStyle = hexA('#2a1d12', 0.55);
        ctx.lineWidth = 2;
        [-24, 0, 24].forEach((dx) => {
          ctx.beginPath();
          ctx.moveTo(dx, -132);
          ctx.lineTo(dx + 3, -120);
          ctx.stroke();
        });
      }
    }

    // Rosto
    if (sombra) {
      // só os olhos brilhando
      [-18, 18].forEach((dx) => {
        brilho(ctx, olhos, 14);
        ctx.fillStyle = olhos;
        ctx.beginPath();
        ctx.moveTo(dx - 10, -168);
        ctx.lineTo(dx + 8, -172);
        ctx.lineTo(dx + 4, -162);
        ctx.lineTo(dx - 8, -162);
        ctx.closePath();
        ctx.fill();
        semBrilho(ctx);
      });
    } else if (ciclope) {
      // olho único grande
      brilho(ctx, olhos, 16);
      ctx.fillStyle = '#f8fafc';
      elipse(ctx, 0, -170, 20, 22);
      ctx.fill();
      semBrilho(ctx);
      contorno(ctx, 'rgba(12,10,22,0.9)', 2.6);
      ctx.fillStyle = olhos;
      elipse(ctx, 0, -170, 11, 13);
      ctx.fill();
      ctx.fillStyle = '#14101f';
      elipse(ctx, 0, -170, 4.5, 8);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      elipse(ctx, -4, -177, 3.2, 3.2);
      ctx.fill();
      // sobrancelha única
      ctx.strokeStyle = '#2a1a12';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-26, -198);
      ctx.lineTo(26, -194);
      ctx.stroke();
    } else {
      // olhos estilo chibi com brilho
      const corOlho = olhos;
      const olho = (dx) => {
        if (osso) {
          ctx.fillStyle = '#14101f';
          elipse(ctx, dx, -168, 13, 15);
          ctx.fill();
          brilho(ctx, corOlho, 14);
          ctx.fillStyle = corOlho;
          elipse(ctx, dx, -168, 6, 7);
          ctx.fill();
          semBrilho(ctx);
          return;
        }
        ctx.fillStyle = '#14101f';
        elipse(ctx, dx, -168, 14, 17);
        ctx.fill();
        brilho(ctx, corOlho, 13);
        ctx.fillStyle = corOlho;
        elipse(ctx, dx, -167, 9, 12);
        ctx.fill();
        semBrilho(ctx);
        ctx.fillStyle = '#14101f';
        elipse(ctx, dx, -166, 4.2, 8);
        ctx.fill();
        // brilho anime (sparkle)
        ctx.fillStyle = '#ffffff';
        elipse(ctx, dx - 5, -175, 3.8, 4.6);
        ctx.fill();
        ctx.fillStyle = hexA('#ffffff', 0.7);
        elipse(ctx, dx + 4, -162, 1.6, 2.0);
        ctx.fill();
      };
      olho(-19);
      olho(19);
      // sobrancelhas bravas
      if (!osso && !mascara) {
        ctx.strokeStyle = escurecer(cabelo, 0.35);
        ctx.lineWidth = 4.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-30, -188);
        ctx.lineTo(-10, -183);
        ctx.moveTo(30, -188);
        ctx.lineTo(10, -183);
        ctx.stroke();
      }
      // Nariz: focinho escuro no lobisomem e marquinha suave nas outras raças.
      if (!osso && !mascara) {
        if (pelo) {
          ctx.fillStyle = escurecer(pele, 0.4);
          elipse(ctx, 0, -149, 12, 9);
          ctx.fill();
          ctx.fillStyle = '#1b1210';
          elipse(ctx, 0, -152, 6.5, 4.8);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          elipse(ctx, -2.4, -154, 1.7, 1.7);
          ctx.fill();
        } else {
          ctx.strokeStyle = hexA(escurecer(pele, 0.45), 0.6);
          ctx.lineWidth = 2.4;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-3, -158);
          ctx.quadraticCurveTo(2, -153, 0, -150);
          ctx.stroke();
        }
      }
      // boca
      if (mascara) {
        // faixa ninja cobrindo a parte de baixo do rosto
        ctx.fillStyle = '#1e293b';
        rr(ctx, -46, -156, 92, 34, 8);
        ctx.fill();
        contorno(ctx, 'rgba(8,10,18,0.9)', 2.2);
        ctx.fillStyle = '#cbd5e1';
        rr(ctx, -44, -150, 88, 6, 3);
        ctx.fill();
      } else if (barba) {
        // barba grande do anão
        ctx.fillStyle = gradVertical(ctx, -156, -96, cabelo, escurecer(cabelo, 0.3));
        ctx.beginPath();
        ctx.moveTo(-34, -150);
        ctx.quadraticCurveTo(-42, -118, 0, -92);
        ctx.quadraticCurveTo(42, -118, 34, -150);
        ctx.quadraticCurveTo(18, -140, 0, -148);
        ctx.quadraticCurveTo(-18, -140, -34, -150);
        ctx.closePath();
        ctx.fill();
        contorno(ctx, 'rgba(12,10,22,0.8)', 2.2);
      } else if (presas) {
        // boca aberta com presas
        ctx.fillStyle = '#3a1218';
        ctx.beginPath();
        ctx.moveTo(-14, -146);
        ctx.quadraticCurveTo(0, -134, 14, -146);
        ctx.quadraticCurveTo(0, -150, -14, -146);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fff8e6';
        [[-10, -146, -7, -134], [10, -146, 7, -134]].forEach((p) => {
          ctx.beginPath();
          ctx.moveTo(p[0] - 2.6, p[1]);
          ctx.lineTo(p[2], p[3]);
          ctx.lineTo(p[0] + 2.6, p[1]);
          ctx.closePath();
          ctx.fill();
        });
      } else if (osso) {
        // dentes do esqueleto
        ctx.strokeStyle = 'rgba(40,34,28,0.75)';
        ctx.lineWidth = 2;
        for (let i = -3; i <= 3; i += 1) {
          ctx.beginPath();
          ctx.moveTo(i * 6, -148);
          ctx.lineTo(i * 6, -138);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.moveTo(-20, -148);
        ctx.lineTo(20, -148);
        ctx.moveTo(-18, -138);
        ctx.lineTo(18, -138);
        ctx.stroke();
      } else {
        // sorriso confiante
        ctx.strokeStyle = 'rgba(40,18,24,0.85)';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-12, -146);
        ctx.quadraticCurveTo(0, -136, 12, -146);
        ctx.stroke();
      }
    }

    // Chifres (da raça secundária em híbridos ou da própria raça)
    if (chifres) {
      const corChifre = corDeChifre(chifres);
      [-1, 1].forEach((lado) => {
        ctx.save();
        const bx = lado * 30;
        const by = -202;
        ctx.fillStyle = gradVertical(ctx, by - 46, by, clarear(corChifre, 0.25), corChifre, escurecer(corChifre, 0.35));
        ctx.beginPath();
        if (chifres === 'pequenos') {
          ctx.moveTo(bx - lado * 8, by + 4);
          ctx.lineTo(bx + lado * 12, by - 26);
          ctx.lineTo(bx + lado * 10, by + 4);
        } else if (chifres === 'grandes') {
          ctx.moveTo(bx - lado * 10, by + 6);
          ctx.quadraticCurveTo(bx + lado * 4, by - 26, bx + lado * 34, by - 44);
          ctx.quadraticCurveTo(bx + lado * 22, by - 20, bx + lado * 12, by + 8);
        } else {
          // curvos (demônio)
          ctx.moveTo(bx - lado * 8, by + 6);
          ctx.quadraticCurveTo(bx + lado * 6, by - 26, bx + lado * 30, by - 34);
          ctx.quadraticCurveTo(bx + lado * 44, by - 42, bx + lado * 36, by - 56);
          ctx.quadraticCurveTo(bx + lado * 40, by - 30, bx + lado * 20, by - 16);
          ctx.quadraticCurveTo(bx + lado * 12, by - 4, bx + lado * 10, by + 8);
        }
        ctx.closePath();
        ctx.fill();
        contorno(ctx, 'rgba(12,10,22,0.85)', 2.2);
        ctx.restore();
      });
    }

    // Chapéu de bruxa
    if (chapeu) {
      ctx.fillStyle = gradVertical(ctx, -292, -196, '#4c2a6e', '#1e0f33');
      ctx.beginPath();
      ctx.moveTo(-36, -208);
      ctx.quadraticCurveTo(-10, -240, 14, -292);
      ctx.quadraticCurveTo(22, -256, 36, -208);
      ctx.closePath();
      ctx.fill();
      contorno(ctx, 'rgba(10,6,20,0.85)', 2.4);
      ctx.fillStyle = gradVertical(ctx, -214, -196, '#3a1f56', '#1a0d2c');
      elipse(ctx, 0, -204, 62, 12);
      ctx.fill();
      contorno(ctx, 'rgba(10,6,20,0.85)', 2.4);
      ctx.fillStyle = OURO;
      rr(ctx, -32, -224, 62, 8, 3);
      ctx.fill();
      ctx.fillStyle = poderCor;
      brilho(ctx, poderCor, 10);
      elipse(ctx, 4, -220, 5, 5);
      ctx.fill();
      semBrilho(ctx);
    }

    // Elmo com asas da Valquíria
    if (elmoAsas) {
      // elmo prateado
      ctx.fillStyle = gradMetal(ctx, -46, 46, { light: '#ffffff', base: '#c9cde0', dark: '#5c5f7a' });
      ctx.beginPath();
      ctx.moveTo(-48, -176);
      ctx.quadraticCurveTo(-48, -226, 0, -230);
      ctx.quadraticCurveTo(48, -226, 48, -176);
      ctx.quadraticCurveTo(30, -196, 16, -188);
      ctx.lineTo(0, -200);
      ctx.lineTo(-16, -188);
      ctx.quadraticCurveTo(-30, -196, -48, -176);
      ctx.closePath();
      ctx.fill();
      contorno(ctx, 'rgba(12,10,22,0.85)', 2.6);
      // nervura central
      ctx.fillStyle = '#e9ecf8';
      ctx.beginPath();
      ctx.moveTo(-5, -229);
      ctx.lineTo(0, -238);
      ctx.lineTo(5, -229);
      ctx.lineTo(3, -200);
      ctx.lineTo(-3, -200);
      ctx.closePath();
      ctx.fill();
      contorno(ctx, 'rgba(12,10,22,0.7)', 2);
      // gema violeta na testa
      brilho(ctx, '#b45cff', 14);
      ctx.fillStyle = '#b45cff';
      ctx.beginPath();
      ctx.moveTo(0, -212);
      ctx.lineTo(7, -203);
      ctx.lineTo(0, -194);
      ctx.lineTo(-7, -203);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      elipse(ctx, -2, -205, 2, 2.4);
      ctx.fill();
      semBrilho(ctx);
      // asas metálicas
      [-1, 1].forEach((lado) => {
        ctx.save();
        ctx.translate(lado * 40, -186);
        ctx.scale(lado, 1);
        for (let i = 0; i < 4; i += 1) {
          const comp = 52 - i * 7;
          const ang = -0.95 + i * 0.32;
          ctx.save();
          ctx.rotate(ang);
          ctx.fillStyle = gradVertical(ctx, -comp, 0, '#ffffff', '#d5d9ea', '#7d82a3');
          ctx.beginPath();
          ctx.moveTo(0, -6);
          ctx.quadraticCurveTo(comp * 0.5, -14, comp, -4);
          ctx.quadraticCurveTo(comp * 0.55, 2, 0, 6);
          ctx.closePath();
          ctx.fill();
          contorno(ctx, 'rgba(12,10,22,0.8)', 2);
          ctx.restore();
        }
        semBrilho(ctx);
        ctx.restore();
      });
      // franja prateada aparecendo sob o elmo
      ctx.fillStyle = '#e6e9f5';
      ctx.beginPath();
      ctx.moveTo(-44, -180);
      ctx.quadraticCurveTo(-30, -196, -14, -186);
      ctx.quadraticCurveTo(0, -200, 18, -186);
      ctx.quadraticCurveTo(32, -196, 44, -180);
      ctx.quadraticCurveTo(20, -176, 0, -180);
      ctx.quadraticCurveTo(-20, -176, -44, -180);
      ctx.closePath();
      ctx.fill();
      contorno(ctx, 'rgba(12,10,22,0.6)', 1.8);
    }

    // Cabelo comprido na frente (mexas laterais)
    if (cabeloLongo && !elmoAsas) {
      ctx.fillStyle = gradVertical(ctx, -196, -110, cabelo, escurecer(cabelo, 0.3));
      [-1, 1].forEach((lado) => {
        ctx.beginPath();
        ctx.moveTo(lado * 46, -188);
        ctx.quadraticCurveTo(lado * 58, -150, lado * 44, -112);
        ctx.quadraticCurveTo(lado * 40, -146, lado * 36, -176);
        ctx.closePath();
        ctx.fill();
        contorno(ctx, 'rgba(12,10,22,0.7)', 2);
      });
    }

    // Venda de cabeça da Valquíria (faixa prateada) se não houver elmo
    if (valquiria && !elmoAsas) {
      ctx.fillStyle = '#c9cde0';
      rr(ctx, -48, -196, 96, 10, 4);
      ctx.fill();
      contorno(ctx, 'rgba(12,10,22,0.8)', 2);
    }
  }

  _desenharAsas(ctx, tipo, pele) {
    ctx.save();
    ctx.translate(0, -106);
    const pal = {
      penas: ['#ffffff', '#fff3c4', '#d9b56a'],
      morcego: ['#5a2030', '#32101c', '#170810'],
      dragao: ['#e0643e', '#8f2f1c', '#3d120a'],
      fada: ['#ffd1e8', '#ff9ecb', '#c084fc']
    }[tipo] || ['#ffffff', '#ddd', '#999'];

    [-1, 1].forEach((lado) => {
      ctx.save();
      ctx.scale(lado, 1);
      brilho(ctx, tipo === 'fada' ? '#ff9ecb' : (tipo === 'penas' ? '#fff3c4' : 'rgba(0,0,0,0)'), tipo === 'fada' ? 16 : 6);
      ctx.fillStyle = gradVertical(ctx, -70, 20, pal[0], pal[1], pal[2]);
      ctx.beginPath();
      ctx.moveTo(10, -10);
      ctx.quadraticCurveTo(56, -76, 104, -66);
      ctx.quadraticCurveTo(92, -44, 98, -36);
      ctx.quadraticCurveTo(82, -30, 86, -18);
      ctx.quadraticCurveTo(70, -18, 72, -4);
      ctx.quadraticCurveTo(52, -8, 48, 10);
      ctx.quadraticCurveTo(30, 4, 10, 16);
      ctx.closePath();
      ctx.fill();
      semBrilho(ctx);
      contorno(ctx, 'rgba(12,10,22,0.75)', 2.4);
      if (tipo === 'morcego' || tipo === 'dragao') {
        // ossos/varas das asas
        ctx.strokeStyle = tipo === 'dragao' ? '#ffa27a' : '#8a3a4a';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(12, -8);
        ctx.lineTo(96, -60);
        ctx.moveTo(24, 2);
        ctx.lineTo(84, -24);
        ctx.moveTo(24, 6);
        ctx.lineTo(66, -2);
        ctx.stroke();
      } else {
        // penas
        ctx.strokeStyle = hexA('#9a7b3c', 0.5);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(16, -4);
        ctx.quadraticCurveTo(56, -52, 96, -60);
        ctx.moveTo(16, 6);
        ctx.quadraticCurveTo(50, -28, 88, -32);
        ctx.stroke();
      }
      ctx.restore();
    });
    ctx.restore();
  }

  _desenharCauda(ctx, tipo, cabelo, pele) {
    ctx.save();
    ctx.translate(0, -62);
    if (tipo === 'multi') {
      const cores = ['#f5f0e6', '#ffb26b', '#f5f0e6'];
      [-0.55, 0, 0.55].forEach((ang, i) => {
        ctx.save();
        ctx.rotate(ang);
        ctx.fillStyle = gradVertical(ctx, -10, 70, cores[i], escurecer(cores[i], 0.25));
        ctx.beginPath();
        ctx.moveTo(-12, 0);
        ctx.quadraticCurveTo(-34, 42, -6, 74);
        ctx.quadraticCurveTo(16, 46, 12, 0);
        ctx.closePath();
        ctx.fill();
        contorno(ctx, 'rgba(12,10,22,0.75)', 2.2);
        ctx.fillStyle = '#ff9ecb';
        elipse(ctx, -5, 62, 6, 8);
        ctx.fill();
        ctx.restore();
      });
    } else {
      const cor = cabelo || pele;
      ctx.fillStyle = gradVertical(ctx, -10, 70, clarear(cor, 0.1), escurecer(cor, 0.35));
      ctx.beginPath();
      ctx.moveTo(-10, 0);
      ctx.quadraticCurveTo(-46, 30, -30, 72);
      ctx.quadraticCurveTo(-4, 50, 12, 0);
      ctx.closePath();
      ctx.fill();
      contorno(ctx, 'rgba(12,10,22,0.75)', 2.2);
      // ponta em espinho (demônio/dragão)
      ctx.beginPath();
      ctx.moveTo(-36, 62);
      ctx.lineTo(-48, 82);
      ctx.lineTo(-24, 74);
      ctx.closePath();
      ctx.fill();
      contorno(ctx, 'rgba(12,10,22,0.75)', 2);
    }
    ctx.restore();
  }

  _desenharHalo(ctx) {
    brilho(ctx, '#ffe9a8', 16);
    ctx.strokeStyle = '#ffe27a';
    ctx.lineWidth = 6;
    elipse(ctx, 0, -244, 32, 9);
    ctx.stroke();
    ctx.strokeStyle = '#fff9d8';
    ctx.lineWidth = 2;
    elipse(ctx, 0, -244, 32, 9);
    ctx.stroke();
    semBrilho(ctx);
  }

  _desenharCapa(ctx) {
    ctx.save();
    ctx.translate(0, -112);
    ctx.fillStyle = gradVertical(ctx, 0, 110, '#5a1626', '#1c0710');
    ctx.beginPath();
    ctx.moveTo(-26, 0);
    ctx.quadraticCurveTo(-74, 50, -56, 112);
    ctx.lineTo(56, 112);
    ctx.quadraticCurveTo(74, 50, 26, 0);
    ctx.closePath();
    ctx.fill();
    contorno(ctx, 'rgba(10,6,14,0.85)', 2.4);
    // gola alta
    ctx.fillStyle = '#8a2238';
    ctx.beginPath();
    ctx.moveTo(-26, 4);
    ctx.lineTo(-16, -22);
    ctx.lineTo(0, -8);
    ctx.lineTo(16, -22);
    ctx.lineTo(26, 4);
    ctx.closePath();
    ctx.fill();
    contorno(ctx, 'rgba(10,6,14,0.85)', 2.2);
    ctx.restore();
  }

  _desenharSlime(ctx, pele, olhos, armaduraId, pal) {
    // Slime: gelatina translúcida com brilho, olhos e uma "armadura" de placas.
    const g = ctx.createRadialGradient(-16, -110, 8, 0, -70, 92);
    g.addColorStop(0, clarear(pele, 0.45));
    g.addColorStop(0.55, pele);
    g.addColorStop(1, escurecer(pele, 0.35));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-70, -6);
    ctx.quadraticCurveTo(-84, -60, -58, -112);
    ctx.quadraticCurveTo(-40, -176, 0, -190);
    ctx.quadraticCurveTo(40, -176, 58, -112);
    ctx.quadraticCurveTo(84, -60, 70, -6);
    ctx.quadraticCurveTo(40, 8, 0, 6);
    ctx.quadraticCurveTo(-40, 8, -70, -6);
    ctx.closePath();
    ctx.fill();
    contorno(ctx, 'rgba(10,30,26,0.8)', 2.8);
    // brilho superior
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    elipse(ctx, -24, -150, 20, 10, -0.5);
    ctx.fill();
    elipse(ctx, -38, -128, 7, 4, -0.6);
    ctx.fill();
    // placa de armadura derretida no peito
    if (armaduraId !== 'semArmadura') {
      ctx.fillStyle = gradMetal(ctx, -26, 26, pal);
      ctx.beginPath();
      ctx.moveTo(-24, -96);
      ctx.quadraticCurveTo(0, -106, 24, -96);
      ctx.quadraticCurveTo(20, -66, 0, -58);
      ctx.quadraticCurveTo(-20, -66, -24, -96);
      ctx.closePath();
      ctx.fill();
      contorno(ctx, 'rgba(12,10,22,0.8)', 2.2);
    }
    // olhos
    [-22, 22].forEach((dx) => {
      ctx.fillStyle = '#0f172a';
      elipse(ctx, dx, -112, 11, 14);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      elipse(ctx, dx - 3, -118, 3.4, 4.2);
      ctx.fill();
    });
    ctx.strokeStyle = 'rgba(10,30,26,0.75)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-10, -90);
    ctx.quadraticCurveTo(0, -82, 10, -90);
    ctx.stroke();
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
    const flash = opts.flash || 0;
    if (alpha <= 0.01) return;

    const cor = this.corAura(fighter);
    if (silhouette < 0.6) {
      this.desenharAura(ctx, cx, groundY, heightPx, cor, t, fighter, opts);
    }

    const s = heightPx / ALTURA_BASE;
    const w = CW * s;
    const h = CH * s;
    const lunge = opts.lunge || 0;
    const tilt = opts.tilt || 0;
    const jump = opts.jump || 0;
    const seed = opts.seed || 0;
    const respira = opts.pose === 'dead' ? 0 : Math.sin(t * 2.6 + seed) * 2.0 * s;
    const balanco = opts.pose === 'dead' ? 0 : Math.sin(t * 1.9 + seed) * 0.014;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(cx + lunge, groundY + jump);
    if (opts.pose === 'dead') {
      ctx.rotate((opts.deadRot !== undefined ? opts.deadRot : 1.4));
    } else {
      ctx.rotate(tilt + balanco);
    }
    const dx = -AX * s;
    const dy = -AY * s + respira;

    const imagem = this._imagemDoLutador(fighter);
    if (imagem) {
      const alt = heightPx * 1.2;
      const iw = imagem.naturalWidth || imagem.width;
      const ih = imagem.naturalHeight || imagem.height;
      const larg = alt * (iw / Math.max(1, ih));
      ctx.drawImage(imagem, -larg / 2, -alt + 2, larg, alt);
      if (silhouette > 0.01) {
        ctx.globalCompositeOperation = 'source-atop';
      }
      ctx.restore();
      return;
    }

    // Rig: cada parte gira no próprio pivô. Joelhos e cotovelos herdam o giro do pai.
    const rig = silhouette <= 0.01 ? this._obterRig(fighter) : null;
    if (rig) {
      const ataque = Math.max(0, opts.ataque || 0);
      const andando = !!opts.andando;
      const ampAtaque = Math.min(1, ataque * 4);
      const passo = andando ? Math.sin(t * 16 + seed) : 0;
      const resp = Math.sin(t * 2.6 + seed);
      // Fases do ataque: recua (vento), bate (golpe) e volta ao normal.
      const fa = ataque > 0
        ? Math.max(0, Math.min(1, opts.ataqueFase !== undefined ? opts.ataqueFase : 1 - ataque / 0.5))
        : 0;
      const vento = ataque > 0 ? Math.max(0, 1 - fa / 0.22) : 0;
      const golpe = ataque > 0 ? (fa <= 0.22 ? 0 : (fa <= 0.62 ? (fa - 0.22) / 0.4 : Math.max(0, 1 - (fa - 0.62) / 0.38))) : 0;
      const respRig = respira - vento * 3.4 * s;
      const ang = {
        costa: Math.sin(t * 2.0 + seed) * 0.05 + passo * 0.12 - golpe * 0.1,
        coxaEsq: -passo * 0.44,
        coxaDir: passo * 0.44,
        canelaEsq: 0.08 + Math.max(0, passo) * 0.62,
        canelaDir: 0.08 + Math.max(0, -passo) * 0.62,
        bracoTras: -passo * 0.3 + resp * 0.03 - vento * 0.2 + golpe * 0.16,
        antebracoTras: -0.18 - Math.max(0, -passo) * 0.25,
        tronco: resp * 0.018 + passo * 0.03 - vento * 0.11 + golpe * 0.15,
        cabeca: -resp * 0.02 + Math.sin(t * 1.3 + seed) * 0.02 + vento * 0.07 - golpe * 0.09,
        capa: Math.sin(t * 2.0 + seed + 0.7) * 0.06 - passo * 0.14 + vento * 0.24 - golpe * 0.3,
        bracoFrente: resp * 0.035 - passo * 0.24 + ampAtaque * (0.3 + Math.sin(t * 26) * 0.55) + vento * 0.18,
        antebracoFrente: -0.2 - Math.max(0, passo) * 0.25 + ampAtaque * (0.12 - Math.sin(t * 26 + 1.0) * 0.3),
        sigilo: Math.sin(t * 2.2 + seed) * 0.08
      };
      // Pivôs filhos (joelho, cotovelo) giram junto com o pai.
      const pais = {
        canelaEsq: ['coxaEsq', 'canelaEsq'],
        canelaDir: ['coxaDir', 'canelaDir'],
        antebracoTras: ['bracoTras', 'antebracoTras'],
        antebracoFrente: ['bracoFrente', 'antebracoFrente']
      };
      const pivoMundo = {};
      const acharPivo = (nome) => {
        if (pivoMundo[nome]) return pivoMundo[nome];
        let p = PIVOS_RIG[nome];
        const pai = pais[nome];
        if (pai) p = girarPonto(PIVOS_RIG[pai[1]], PIVOS_RIG[pai[0]], ang[pai[0]] || 0);
        pivoMundo[nome] = p;
        return p;
      };
      const ordem = ['costa', 'coxaEsq', 'canelaEsq', 'coxaDir', 'canelaDir', 'bracoTras', 'antebracoTras', 'tronco', 'cabeca', 'capa', 'bracoFrente', 'antebracoFrente', 'sigilo'];
      ordem.forEach((nome) => {
        this._desenharParteRig(ctx, rig[nome], acharPivo(nome), ang[nome] || 0, s, respRig, flash);
        if (nome === 'cabeca' && opts.expressao && opts.expressao !== 'normal' && silhouette < 0.55) {
          // A expressão acompanha a rotação e o pivô da cabeça.
          const [px, py] = pivoMundo.cabeca;
          ctx.save();
          ctx.translate(px * s, py * s + respRig);
          ctx.rotate(ang.cabeca);
          ctx.translate(-px * s, -py * s - respRig);
          this._desenharExpressao(ctx, fighter, s, opts.expressao, t, opts.corOlhar || cor, respRig);
          ctx.restore();
        }
      });
      ctx.restore();
      return;
    }

    const spr = this._obterSprite(fighter);

    // Espessura 2.5D: cópia escura atrás, deslocada na direção oposta à luz.
    if (silhouette < 0.55) {
      const esp = 5.5 * s;
      ctx.save();
      ctx.globalAlpha = alpha * (1 - silhouette) * 0.92;
      ctx.drawImage(this._obterSpriteVolume(fighter), dx + esp, dy - esp * 0.35, w, h);
      ctx.restore();
    }

    if (silhouette > 0.01 || flash > 0.01) {
      const tc = this.tmp.getContext('2d');
      tc.setTransform(1, 0, 0, 1, 0, 0);
      tc.globalCompositeOperation = 'source-over';
      tc.clearRect(0, 0, this.tmp.width, this.tmp.height);
      tc.drawImage(spr, 0, 0);
      if (silhouette > 0.01) {
        tc.globalCompositeOperation = 'source-atop';
        tc.fillStyle = `rgba(9,7,22,${Math.min(1, silhouette)})`;
        tc.fillRect(0, 0, this.tmp.width, this.tmp.height);
      }
      if (flash > 0.01) {
        tc.globalCompositeOperation = 'source-atop';
        tc.fillStyle = `rgba(255,255,255,${Math.min(1, flash) * 0.88})`;
        tc.fillRect(0, 0, this.tmp.width, this.tmp.height);
      }
      tc.globalCompositeOperation = 'source-over';
      ctx.drawImage(this.tmp, 0, 0, this.tmp.width, this.tmp.height, dx, dy, w, h);
    } else {
      ctx.drawImage(spr, dx, dy, w, h);
    }
    if (opts.expressao && opts.expressao !== 'normal' && silhouette < 0.55 && opts.pose !== 'dead') {
      this._desenharExpressao(ctx, fighter, s, opts.expressao, t, opts.corOlhar || cor, respira);
    }
    ctx.restore();
  }

  // Expressões faciais do combate: sobrancelhas fechadas de raiva, olhos brilhando na cor
  // do poder e boca aberta no momento do ataque. Desenhado por cima do sprite (coords locais).
  _desenharExpressao(ctx, fighter, s, expressao, t, corOlhar, respira) {
    const cfg = (fighter.raca1 && fighter.raca1.visual) || {};
    if (cfg.corpo === 'slime') return;
    const cor = corOlhar || '#ffd76a';
    const y0 = respira || 0;
    const olhosY = -167 * s + y0;
    const traco = cfg.corpo === 'osso' || cfg.corpo === 'sombra';
    // Olhos acesos na cor do poder (raiva, ataque e vitória dos corpos especiais).
    const olhosBrilhantes = () => {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      [-19, 19].forEach((dx) => {
        const x = dx * s;
        const g = ctx.createRadialGradient(x, olhosY, 0.5, x, olhosY, 17 * s);
        g.addColorStop(0, hexA(cor, 0.95));
        g.addColorStop(0.45, hexA(cor, 0.55));
        g.addColorStop(1, hexA(cor, 0));
        ctx.fillStyle = g;
        elipse(ctx, x, olhosY, 17 * s, 15 * s);
        ctx.fill();
      });
      ctx.restore();
      [-19, 19].forEach((dx) => {
        ctx.fillStyle = cor;
        elipse(ctx, dx * s, olhosY + 1 * s, 6.5 * s, 8.5 * s);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        elipse(ctx, (dx - 3) * s, olhosY - 4 * s, 2.4 * s, 2.8 * s);
        ctx.fill();
      });
    };
    ctx.save();
    if (expressao === 'dano') {
      // Dano: olhos apertados em "> <", sobrancelhas erguidas e boca de grito.
      if (!traco) {
        ctx.strokeStyle = 'rgba(18,10,14,0.95)';
        ctx.lineWidth = 5 * s;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-30 * s, olhosY - 9 * s);
        ctx.lineTo(-11 * s, olhosY);
        ctx.lineTo(-30 * s, olhosY + 9 * s);
        ctx.moveTo(30 * s, olhosY - 9 * s);
        ctx.lineTo(11 * s, olhosY);
        ctx.lineTo(30 * s, olhosY + 9 * s);
        ctx.stroke();
        if (!cfg.mascara) {
          ctx.lineWidth = 4.2 * s;
          ctx.beginPath();
          ctx.moveTo(-34 * s, olhosY - 24 * s);
          ctx.lineTo(-10 * s, olhosY - 17 * s);
          ctx.moveTo(34 * s, olhosY - 24 * s);
          ctx.lineTo(10 * s, olhosY - 17 * s);
          ctx.stroke();
        }
      } else {
        olhosBrilhantes();
      }
      if (!cfg.mascara) {
        ctx.fillStyle = '#3a1218';
        elipse(ctx, 0, -141 * s + y0, 11 * s, 12 * s);
        ctx.fill();
        ctx.strokeStyle = 'rgba(18,10,14,0.95)';
        ctx.lineWidth = 2.4 * s;
        ctx.stroke();
      }
      ctx.restore();
      return;
    }
    if (expressao === 'vitoria') {
      if (!traco && !cfg.mascara) {
        // Vitória: olhos em arco feliz, bochechas rosadas e sorrisão.
        ctx.fillStyle = 'rgba(255, 120, 140, 0.35)';
        elipse(ctx, -31 * s, -150 * s + y0, 10 * s, 6 * s);
        ctx.fill();
        elipse(ctx, 31 * s, -150 * s + y0, 10 * s, 6 * s);
        ctx.fill();
        ctx.strokeStyle = 'rgba(18,10,14,0.95)';
        ctx.lineWidth = 5 * s;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-31 * s, olhosY + 2 * s);
        ctx.quadraticCurveTo(-19 * s, olhosY - 12 * s, -7 * s, olhosY + 2 * s);
        ctx.moveTo(7 * s, olhosY + 2 * s);
        ctx.quadraticCurveTo(19 * s, olhosY - 12 * s, 31 * s, olhosY + 2 * s);
        ctx.stroke();
        ctx.fillStyle = '#3a1218';
        ctx.beginPath();
        ctx.moveTo(-15 * s, -151 * s + y0);
        ctx.quadraticCurveTo(0, -128 * s + y0, 15 * s, -151 * s + y0);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(18,10,14,0.95)';
        ctx.lineWidth = 2.4 * s;
        ctx.stroke();
        ctx.fillStyle = '#fff8e6';
        rr(ctx, -11 * s, -150 * s + y0, 22 * s, 4.6 * s, 2 * s);
        ctx.fill();
      } else {
        olhosBrilhantes();
      }
      ctx.restore();
      return;
    }
    // Raiva / ataque: olhos acesos, sobrancelhas fechadas e boca aberta no golpe.
    olhosBrilhantes();
    if (!cfg.mascara && !traco) {
      ctx.strokeStyle = 'rgba(18,10,14,0.95)';
      ctx.lineWidth = 5.6 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-33 * s, -195 * s + y0);
      ctx.lineTo(-8 * s, -179 * s + y0);
      ctx.moveTo(33 * s, -195 * s + y0);
      ctx.lineTo(8 * s, -179 * s + y0);
      ctx.stroke();
    }
    if (expressao === 'ataque' && !cfg.mascara) {
      const abre = 1 + Math.sin(t * 34) * 0.18;
      ctx.fillStyle = '#3a1218';
      elipse(ctx, 0, -141 * s + y0, 12.5 * s, 10.5 * s * abre);
      ctx.fill();
      ctx.strokeStyle = 'rgba(18,10,14,0.95)';
      ctx.lineWidth = 2.4 * s;
      ctx.stroke();
      ctx.fillStyle = '#fff8e6';
      rr(ctx, -9 * s, -149 * s + y0, 18 * s, 4.2 * s, 2 * s);
      ctx.fill();
    }
    ctx.restore();
  }

  // Retrato circular/quadrado para HUD, revelação e fila.
  // silhueta=true escurece o retrato (usado na revelação de quem ainda vai ser forjado).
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
    } else {
      const spr = this._obterSprite(fighter);
      const s = (tamanho / 150) * zoom;
      c.save();
      c.translate(tamanho / 2, tamanho * 0.56);
      c.scale(s, s);
      c.translate(0, 158);
      c.drawImage(this._obterSpriteVolume(fighter), -AX + 10, -AY - 3, CW, CH);
      c.drawImage(spr, -AX, -AY, CW, CH);
      c.restore();
    }
    if (silhueta) {
      c.save();
      c.globalCompositeOperation = 'source-atop';
      c.fillStyle = 'rgba(10,6,22,0.9)';
      c.fillRect(0, 0, tamanho, tamanho);
      // olhos misteriosos na silhueta
      c.fillStyle = 'rgba(255,214,120,0.9)';
      c.beginPath();
      c.ellipse(tamanho * 0.41, tamanho * 0.47, tamanho * 0.045, tamanho * 0.03, 0, 0, Math.PI * 2);
      c.ellipse(tamanho * 0.59, tamanho * 0.47, tamanho * 0.045, tamanho * 0.03, 0, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }
  }
}

function hallowed(v) { return !!v; }

function corDeChifre(tipo) {
  if (tipo === 'curvos') return '#3a1f2a';
  if (tipo === 'grandes') return '#6b4a2a';
  return '#e6dcc4';
}

export const ALTURA_MEDIA = ALTURA_BASE;
