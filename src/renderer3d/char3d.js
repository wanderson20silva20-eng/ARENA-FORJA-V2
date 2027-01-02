// Modelos 3D dos lutadores: texturas procedurais, rosto expressivo, raça, armadura e arma.
// Cada lutador é montado a partir dos dados da forja (raca1, raca2, arma, armadura, poder).
// O modelo olha para +z (frente); os pés ficam em y = -0.155.

import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { ARMADURAS_VISUAL } from '../data/catalog.js';

export const MODELO_ALTURA = 1.975;

function mesh(geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

// ---------- texturas procedurais ----------
function texPele(cor, corpo) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = cor;
  g.fillRect(0, 0, 64, 64);
  if (corpo === 'pedra') {
    g.strokeStyle = 'rgba(0,0,0,0.35)';
    g.lineWidth = 2;
    for (let y = 0; y <= 64; y += 16) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(64, y); g.stroke();
    }
    for (let r = 0; r < 4; r += 1) {
      const off = (r % 2) * 16;
      for (let x = off; x <= 64; x += 32) {
        g.beginPath(); g.moveTo(x, r * 16); g.lineTo(x, r * 16 + 16); g.stroke();
      }
    }
    g.fillStyle = 'rgba(255,255,255,0.1)';
    g.fillRect(4, 4, 18, 6);
  } else if (corpo === 'slime') {
    g.fillStyle = 'rgba(255,255,255,0.3)';
    for (let i = 0; i < 9; i += 1) {
      g.beginPath();
      g.arc(6 + Math.random() * 52, 6 + Math.random() * 52, 2 + Math.random() * 4, 0, Math.PI * 2);
      g.fill();
    }
  } else if (corpo === 'osso') {
    g.strokeStyle = 'rgba(0,0,0,0.22)';
    g.lineWidth = 2;
    for (let i = 0; i < 5; i += 1) {
      g.beginPath(); g.moveTo(0, 10 + i * 11); g.lineTo(64, 6 + i * 11); g.stroke();
    }
  } else {
    for (let i = 0; i < 26; i += 1) {
      g.fillStyle = i % 2 ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.06)';
      g.beginPath();
      g.arc(Math.random() * 64, Math.random() * 64, 2 + Math.random() * 3, 0, Math.PI * 2);
      g.fill();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  return t;
}

function texArmadura(pal, id, escamas, runas) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 128);
  gr.addColorStop(0, pal.light);
  gr.addColorStop(0.45, pal.base);
  gr.addColorStop(1, pal.dark);
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);

  const couro = id === 'couro' || id === 'semArmadura';
  if (escamas) {
    g.strokeStyle = 'rgba(0,0,0,0.32)';
    g.lineWidth = 2;
    for (let y = 8; y < 128; y += 16) {
      const off = ((y / 16) % 2) ? 8 : 0;
      for (let x = off - 16; x < 128; x += 16) {
        g.beginPath();
        g.arc(x + 8, y, 8, 0, Math.PI);
        g.stroke();
      }
    }
    g.strokeStyle = 'rgba(255,255,255,0.14)';
    for (let y = 7; y < 128; y += 16) {
      const off = ((y / 16) % 2) ? 8 : 0;
      for (let x = off - 16; x < 128; x += 16) {
        g.beginPath();
        g.arc(x + 8, y, 7, Math.PI * 0.15, Math.PI * 0.85);
        g.stroke();
      }
    }
  } else if (id === 'cristal') {
    g.strokeStyle = 'rgba(255,255,255,0.4)';
    g.lineWidth = 2;
    for (let i = -128; i < 128; i += 36) {
      g.beginPath(); g.moveTo(i, 128); g.lineTo(i + 90, 0); g.stroke();
      g.beginPath(); g.moveTo(i + 18, 128); g.lineTo(i + 108, 0); g.stroke();
    }
    g.fillStyle = 'rgba(255,255,255,0.18)';
    g.beginPath(); g.moveTo(10, 40); g.lineTo(60, 6); g.lineTo(74, 22); g.lineTo(24, 56); g.closePath(); g.fill();
  } else if (couro) {
    g.strokeStyle = 'rgba(0,0,0,0.28)';
    g.lineWidth = 2;
    for (let x = 10; x < 128; x += 26) {
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 128); g.stroke();
    }
    g.strokeStyle = 'rgba(255,224,170,0.16)';
    for (let x = 22; x < 128; x += 26) {
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 128); g.stroke();
    }
    g.fillStyle = 'rgba(0,0,0,0.2)';
    for (let y = 14; y < 128; y += 28) {
      for (let x = 10; x < 128; x += 26) {
        g.beginPath(); g.arc(x, y, 2, 0, Math.PI * 2); g.fill();
      }
    }
  } else {
    // placas metálicas
    g.strokeStyle = 'rgba(0,0,0,0.3)';
    g.lineWidth = 3;
    for (let y = 0; y <= 128; y += 32) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(128, y); g.stroke();
    }
    for (let x = 0; x <= 128; x += 32) {
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 128); g.stroke();
    }
    g.fillStyle = 'rgba(255,255,255,0.35)';
    for (let y = 8; y < 128; y += 32) {
      for (let x = 8; x < 128; x += 32) {
        g.beginPath(); g.arc(x, y, 1.8, 0, Math.PI * 2); g.fill();
      }
    }
    g.fillStyle = 'rgba(255,255,255,0.07)';
    g.beginPath(); g.moveTo(0, 44); g.lineTo(128, 0); g.lineTo(128, 22); g.lineTo(0, 76); g.closePath(); g.fill();
  }

  if (runas) {
    g.strokeStyle = pal.glow;
    g.lineWidth = 2.5;
    g.shadowColor = pal.glow;
    g.shadowBlur = 6;
    for (let i = 0; i < 4; i += 1) {
      const cx = 22 + i * 30;
      const cy = 24 + (i % 2) * 56;
      g.beginPath();
      g.moveTo(cx, cy - 8); g.lineTo(cx + 7, cy); g.lineTo(cx, cy + 8); g.lineTo(cx - 7, cy); g.closePath();
      g.stroke();
      g.beginPath(); g.moveTo(cx - 4, cy); g.lineTo(cx + 4, cy); g.stroke();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  return t;
}

// ---------- armas ----------
function buildArma(tipo, cor, glow) {
  const g = new THREE.Group();
  const matCabo = new THREE.MeshStandardMaterial({ color: 0x4a3222, roughness: 0.85, metalness: 0.05 });
  const matAco = new THREE.MeshStandardMaterial({ color: cor || 0xcfd6e6, roughness: 0.22, metalness: 0.9 });
  const matEscuro = new THREE.MeshStandardMaterial({ color: 0x2a2635, roughness: 0.45, metalness: 0.5 });
  const matOuro = new THREE.MeshStandardMaterial({ color: 0xd9a521, roughness: 0.3, metalness: 0.9 });
  const matGlow = new THREE.MeshStandardMaterial({
    color: glow || 0xffcf6a, emissive: glow || 0xffcf6a, emissiveIntensity: 0.9, roughness: 0.3, metalness: 0.2
  });
  const add = (geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
    const m = mesh(geo, mat, x, y, z);
    m.rotation.set(rx, ry, rz);
    g.add(m);
    return m;
  };
  const cyl = (r1, r2, h) => new THREE.CylinderGeometry(r1, r2, h, 10);
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const cone = (r, h) => new THREE.ConeGeometry(r, h, 6);

  switch (tipo) {
    case 'espada':
    case 'katana':
    case 'amaldicoada': {
      const longa = tipo === 'katana';
      const amaldi = tipo === 'amaldicoada';
      const matLam = amaldi
        ? new THREE.MeshStandardMaterial({ color: 0x3a1018, emissive: 0xff2244, emissiveIntensity: 0.55, roughness: 0.25, metalness: 0.8 })
        : matAco;
      add(cyl(0.028, 0.03, 0.26), matCabo, 0, -0.01, 0);
      add(new THREE.SphereGeometry(0.042, 10, 8), matOuro, 0, 0.13, 0);
      if (!longa) add(box(0.26, 0.05, 0.07), matOuro, 0, -0.15, 0);
      const len = longa ? 1.02 : 0.95;
      add(box(longa ? 0.055 : 0.085, len, 0.028), matLam, 0.01, -0.16 - len / 2, 0);
      add(cone(0.05, 0.16), matLam, longa ? 0.01 : 0, -0.16 - len - 0.07, 0, Math.PI);
      break;
    }
    case 'espadasCurvas': {
      // duas cimitarras: lâminas em dois segmentos curvos
      add(cyl(0.028, 0.03, 0.24), matCabo, 0, -0.01, 0);
      add(box(0.2, 0.045, 0.06), matOuro, 0, -0.14, 0);
      add(box(0.08, 0.58, 0.026), matAco, 0.02, -0.5, 0, 0, 0, 0.1);
      add(box(0.065, 0.52, 0.022), matAco, 0.11, -0.99, 0, 0, 0, 0.34);
      break;
    }
    case 'machado':
    case 'machadoDuplo': {
      add(cyl(0.032, 0.036, 1.08), matCabo, 0, -0.36, 0);
      const sh = new THREE.Shape();
      sh.moveTo(0, 0.16);
      sh.lineTo(0.34, 0.26);
      sh.quadraticCurveTo(0.5, 0.08, 0.44, -0.14);
      sh.quadraticCurveTo(0.3, -0.32, 0, -0.26);
      sh.closePath();
      const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.035, bevelEnabled: false });
      const l1 = mesh(geo, matAco, 0.03, -0.78, -0.018);
      g.add(l1);
      if (tipo === 'machadoDuplo') {
        const l2 = mesh(geo, matAco, -0.03, -0.78, -0.018);
        l2.scale.x = -1;
        g.add(l2);
      }
      add(new THREE.SphereGeometry(0.045, 8, 8), matOuro, 0, 0.2, 0);
      break;
    }
    case 'martelo': {
      add(cyl(0.036, 0.04, 1.05), matCabo, 0, -0.36, 0);
      add(box(0.34, 0.24, 0.28), matAco, 0, -0.92, 0);
      add(box(0.36, 0.05, 0.3), matOuro, 0, -0.8, 0);
      add(box(0.36, 0.05, 0.3), matOuro, 0, -1.04, 0);
      break;
    }
    case 'lanca':
    case 'tridente': {
      add(cyl(0.022, 0.028, 1.75), matCabo, 0, -0.62, 0);
      if (tipo === 'lanca') {
        add(cone(0.055, 0.3), matAco, 0, -1.62, 0, Math.PI);
      } else {
        add(box(0.28, 0.05, 0.05), matOuro, 0, -1.48, 0);
        add(cone(0.05, 0.34), matAco, 0, -1.68, 0, Math.PI);
        add(cone(0.042, 0.28), matAco, -0.11, -1.63, 0, Math.PI);
        add(cone(0.042, 0.28), matAco, 0.11, -1.63, 0, Math.PI);
      }
      break;
    }
    case 'foice': {
      add(cyl(0.03, 0.034, 1.2), matCabo, 0, -0.4, 0);
      const lam = add(new THREE.TorusGeometry(0.36, 0.036, 8, 20, Math.PI * 1.05), matAco, 0.1, -1.06, 0, 0, 0, 0.5);
      lam.scale.z = 0.5;
      add(new THREE.SphereGeometry(0.045, 8, 8), matOuro, 0, 0.22, 0);
      break;
    }
    case 'arco': {
      const arco = add(new THREE.TorusGeometry(0.56, 0.03, 8, 26, Math.PI), matCabo, 0, 0, 0, 0, 0, -Math.PI / 2);
      arco.castShadow = true;
      add(cyl(0.008, 0.008, 1.12), matAco, 0, 0, 0);
      add(cyl(0.018, 0.018, 0.8), matCabo, 0.28, 0, 0, 0, 0, Math.PI / 2);
      add(cone(0.04, 0.14), matAco, 0.72, 0, 0, 0, 0, -Math.PI / 2);
      break;
    }
    case 'besta': {
      add(box(0.09, 0.1, 0.7), matCabo, 0.22, 0, 0);
      const arco = add(new THREE.TorusGeometry(0.36, 0.028, 8, 20, Math.PI), matCabo, 0.55, 0, 0, 0, 0, -Math.PI / 2);
      arco.castShadow = true;
      add(cyl(0.008, 0.008, 0.72), matAco, 0.55, 0, 0);
      add(cyl(0.02, 0.02, 0.6), matCabo, 0.3, 0.04, 0, 0, 0, Math.PI / 2);
      add(cone(0.04, 0.14), matAco, 0.78, 0.04, 0, 0, 0, -Math.PI / 2);
      break;
    }
    case 'adagas': {
      add(cyl(0.03, 0.032, 0.18), matCabo, 0, 0, 0);
      add(box(0.16, 0.04, 0.05), matOuro, 0, -0.1, 0);
      add(box(0.075, 0.36, 0.022), matAco, 0, -0.32, 0);
      add(cone(0.045, 0.13), matAco, 0, -0.56, 0, Math.PI);
      break;
    }
    case 'cajado': {
      add(cyl(0.03, 0.036, 1.7), matCabo, 0, -0.58, 0);
      add(new THREE.TorusGeometry(0.1, 0.025, 8, 16), matOuro, 0, -1.42, 0, Math.PI / 2);
      add(new THREE.SphereGeometry(0.115, 16, 12), matGlow, 0, -1.42, 0);
      add(cyl(0.05, 0.05, 0.12), matOuro, 0, -1.3, 0);
      break;
    }
    case 'grimorio': {
      const capa = new THREE.MeshStandardMaterial({ color: 0x4a2a6b, roughness: 0.7, metalness: 0.1 });
      add(box(0.36, 0.46, 0.07), capa, 0, -0.22, 0.02);
      add(box(0.31, 0.41, 0.05), matAco, 0, -0.22, 0.055);
      add(new THREE.SphereGeometry(0.06, 10, 8), matGlow, 0, -0.22, 0.085).scale.set(1, 1, 0.25);
      add(box(0.06, 0.12, 0.02), matOuro, 0.13, -0.06, 0.04);
      break;
    }
    case 'escudo': {
      add(new THREE.CylinderGeometry(0.36, 0.36, 0.06, 24), matCabo, 0.06, -0.2, 0.04, Math.PI / 2);
      const aro = add(new THREE.TorusGeometry(0.36, 0.035, 8, 24), matOuro, 0.06, -0.2, 0.08);
      aro.castShadow = true;
      add(new THREE.SphereGeometry(0.1, 14, 10), matAco, 0.06, -0.2, 0.1).scale.set(1, 1, 0.6);
      break;
    }
    case 'garras': {
      for (let i = -1; i <= 1; i += 1) {
        add(cone(0.02, 0.2), matAco, i * 0.05, -0.42, 0.02, Math.PI + i * 0.12);
      }
      break;
    }
    case 'chicote': {
      add(cyl(0.032, 0.036, 0.34), matCabo, 0, -0.1, 0);
      const pts = [
        new THREE.Vector3(0, -0.26, 0),
        new THREE.Vector3(0.2, -0.55, 0.06),
        new THREE.Vector3(-0.12, -0.9, -0.02),
        new THREE.Vector3(0.18, -1.28, 0.05),
        new THREE.Vector3(0.02, -1.55, 0)
      ];
      const cur = new THREE.CatmullRomCurve3(pts);
      const tubo = mesh(new THREE.TubeGeometry(cur, 24, 0.02, 6, false), matCabo, 0, 0, 0);
      g.add(tubo);
      break;
    }
    case 'correntes': {
      add(cyl(0.03, 0.034, 0.2), matCabo, 0, -0.05, 0);
      for (let i = 0; i < 5; i += 1) {
        const elo = add(new THREE.TorusGeometry(0.07, 0.022, 6, 12), matAco, 0, -0.22 - i * 0.13, 0, 0, i % 2 ? Math.PI / 2 : 0);
        elo.scale.set(1, 1.2, 1);
      }
      break;
    }
    case 'leques': {
      const sh = new THREE.Shape();
      sh.moveTo(0, 0);
      sh.absarc(0, 0, 0.5, -0.95, 0.95, false);
      sh.closePath();
      const geo = new THREE.ShapeGeometry(sh, 18);
      const matLeque = new THREE.MeshStandardMaterial({ color: 0xf9a8d4, roughness: 0.6, side: THREE.DoubleSide });
      g.add(mesh(geo, matLeque, 0, -0.1, 0));
      for (let i = -2; i <= 2; i += 1) {
        add(cyl(0.012, 0.012, 0.5), matOuro, 0, -0.1, 0.01, 0, 0, 0, i * 0.38).position.set(Math.sin(i * 0.38) * 0.25, -0.1 + Math.cos(i * 0.38) * 0.25, 0.012);
      }
      break;
    }
    case 'sinos': {
      add(cyl(0.03, 0.03, 0.3), matCabo, 0, -0.1, 0);
      add(new THREE.ConeGeometry(0.12, 0.2, 12), matOuro, 0, -0.45, 0);
      add(new THREE.SphereGeometry(0.04, 10, 8), matGlow, 0, -0.57, 0);
      add(new THREE.TorusGeometry(0.05, 0.018, 6, 12), matOuro, 0, -0.31, 0);
      break;
    }
    default:
      // punhos livres: sem arma
      break;
  }
  return g;
}

// ---------- chave visual ----------
export function chaveVisual(fighter) {
  if (!fighter) return 'padrao';
  const r1 = fighter.raca1 ? fighter.raca1.id : 'x';
  const r2 = fighter.raca2 ? fighter.raca2.id : '';
  const arma = fighter.arma ? fighter.arma.tipo : 'punhos';
  const armadura = fighter.armadura ? fighter.armadura.id : 'couro';
  const poder = fighter.poder ? fighter.poder.cor : '';
  return [r1, r2, arma, armadura, poder].join('|');
}

// ---------- personagem ----------
export function buildFighter3D(fighter) {
  const v1 = (fighter && fighter.raca1 && fighter.raca1.visual) || {};
  const v2 = (fighter && fighter.raca2 && fighter.raca2.visual) || {};
  const armaduraId = (fighter && fighter.armadura && fighter.armadura.id) || 'couro';
  const pal = ARMADURAS_VISUAL[armaduraId] || ARMADURAS_VISUAL.couro;
  const poderCor = (fighter && fighter.poder && fighter.poder.id !== 'sem' && fighter.poder.cor) || pal.glow;
  const pele = v1.pele || '#f0c39a';
  const cabelo = v1.cabelo || '#4a3423';
  const corOlhos = v1.olhos || '#3b6ea5';
  const orelhas = v1.orelhas || 'redondas';
  const chifres = v1.chifres || v2.chifres || null;
  const asas = v1.asas || v2.asas || null;
  const cauda = v1.cauda || v2.cauda || null;
  const halo = !!(v1.halo || v2.halo);
  const corpo = v1.corpo || 'normal';
  const valquiria = !!(v1.valquiria || v2.valquiria);
  const escamas = !!(v1.escamas || v2.escamas);
  const presas = !!(v1.presas || v2.presas);
  const ciclope = !!(v1.ciclope || v2.ciclope);
  const mascara = !!(v1.mascara || v2.mascara);
  const chapeu = !!(v1.chapeu || v2.chapeu);
  const elmoAsas = !!(v1.elmoAsas || v2.elmoAsas);
  const cabeloLongo = !!(v1.cabeloLongo || v2.cabeloLongo);
  const armaTipo = (fighter && fighter.arma && fighter.arma.tipo) || 'punhos';
  const armaCor = (fighter && fighter.arma && fighter.arma.cor) || '#cfd6e6';
  const runas = armaduraId === 'runas' || armaduraId === 'mitica' || armaduraId === 'valquiria' || !!v1.aura || !!v2.aura;

  const root = new THREE.Group();
  const texturas = [];
  const materiais = [];

  const metal = armaduraId !== 'couro' && armaduraId !== 'semArmadura';
  const tArm = texArmadura(pal, armaduraId, escamas, runas);
  texturas.push(tArm);
  const matArmadura = new THREE.MeshStandardMaterial({
    map: tArm, roughness: metal ? 0.38 : 0.82, metalness: metal ? 0.72 : 0.06
  });
  materiais.push(matArmadura);

  const tPele = texPele(pele, corpo);
  texturas.push(tPele);
  const matPele = new THREE.MeshStandardMaterial({
    map: tPele, roughness: corpo === 'slime' ? 0.12 : 0.72, metalness: 0.02
  });
  materiais.push(matPele);

  const matEscuro = new THREE.MeshStandardMaterial({ color: 0x2a2030, roughness: 0.8, metalness: 0.1 });
  const matOuro = new THREE.MeshStandardMaterial({ color: 0xd9a521, roughness: 0.3, metalness: 0.9 });
  const matBranco = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, metalness: 0 });
  const matPreto = new THREE.MeshBasicMaterial({ color: 0x0b0b12 });
  const matBrilho = new THREE.MeshBasicMaterial({ color: 0xffffff });
  materiais.push(matEscuro, matOuro, matBranco, matPreto, matBrilho);

  const olhosMat = new THREE.MeshStandardMaterial({
    color: corOlhos, emissive: corOlhos, emissiveIntensity: 0.4, roughness: 0.25, metalness: 0.1
  });
  materiais.push(olhosMat);

  const semCabelo = corpo === 'slime' || corpo === 'sombra' || cabelo === '#000000';
  const matCabelo = new THREE.MeshStandardMaterial({ color: semCabelo ? '#2a1a12' : cabelo, roughness: 0.85 });
  materiais.push(matCabelo);

  const globo = corpo === 'bruto' ? 1.22 : corpo === 'parrudo' ? 1.14 : corpo === 'esguio' ? 0.88 : 1;
  const pernaEscala = corpo === 'bruto' ? 1.25 : corpo === 'esguio' ? 0.85 : 1;

  // ---------- asas, cauda e halo (atrás) ----------
  if (asas) {
    const sh = new THREE.Shape();
    sh.moveTo(0, 0);
    sh.quadraticCurveTo(0.18, 0.42, 0.5, 0.55);
    sh.quadraticCurveTo(0.42, 0.25, 0.58, 0.12);
    sh.quadraticCurveTo(0.4, 0.02, 0.48, -0.16);
    sh.quadraticCurveTo(0.22, -0.2, 0, -0.16);
    sh.closePath();
    const geoAsa = new THREE.ShapeGeometry(sh, 12);
    const cores = { morcego: [0x3a1020, 1.0], penas: [0xfff7e0, 1.1], fada: [0xffb8dc, 0.72], dragao: [0xd9523e, 1.15] };
    const [corAsa, escAsa] = cores[asas] || cores.penas;
    const matAsa = new THREE.MeshStandardMaterial({
      color: corAsa, roughness: 0.75, metalness: 0.05, side: THREE.DoubleSide,
      transparent: asas === 'fada', opacity: asas === 'fada' ? 0.82 : 1
    });
    materiais.push(matAsa);
    [-1, 1].forEach((lado) => {
      const a = mesh(geoAsa, matAsa, lado * 0.14, 1.24, -0.2);
      a.scale.set(lado * escAsa, escAsa, escAsa);
      a.rotation.z = -lado * 0.22;
      a.rotation.y = lado * 0.55;
      a.castShadow = false;
      root.add(a);
    });
  }
  if (cauda) {
    const corCauda = cauda === 'multi' ? '#ffb26b' : cabelo;
    const matCauda = new THREE.MeshStandardMaterial({ color: corCauda, roughness: 0.85 });
    materiais.push(matCauda);
    const n = cauda === 'multi' ? 3 : 1;
    for (let i = 0; i < n; i += 1) {
      const off = n === 1 ? 0 : (i - 1) * 0.16;
      const c = mesh(new THREE.CapsuleGeometry(0.05, 0.42, 6, 10), matCauda, off, 0.52 + Math.abs(off) * 0.4, -0.34);
      c.rotation.x = -0.9;
      c.rotation.z = off * 1.6;
      root.add(c);
    }
  }
  if (halo) {
    const matHalo = new THREE.MeshStandardMaterial({
      color: 0xffe9a8, emissive: 0xffd76a, emissiveIntensity: 0.8, roughness: 0.3, metalness: 0.8
    });
    materiais.push(matHalo);
    const h = mesh(new THREE.TorusGeometry(0.17, 0.022, 8, 24), matHalo, 0, 2.04, 0, Math.PI / 2);
    h.castShadow = false;
    root.add(h);
  }

  let torso = null;
  let armR; let forearmR; let armL; let forearmL; let legR; let shinR; let legL; let shinL;
  let head = null;
  let olhoE = null; let olhoD = null; let sobE = null; let sobD = null; let boca = null;

  if (corpo === 'slime') {
    // Slime: blob translúcido com olhos grandes
    const tSlime = texPele(pele, 'slime');
    texturas.push(tSlime);
    const matSlime = new THREE.MeshStandardMaterial({
      map: tSlime, color: 0xffffff, roughness: 0.12, metalness: 0,
      transparent: true, opacity: 0.88
    });
    materiais.push(matSlime);
    const blob = mesh(new THREE.SphereGeometry(0.66, 26, 20), matSlime, 0, 0.66, 0);
    blob.scale.set(1, 0.86, 0.9);
    root.add(blob);
    const olhoGeo = new THREE.SphereGeometry(0.085, 14, 12);
    olhoE = mesh(olhoGeo, matPreto, -0.2, 0.78, 0.5);
    olhoD = mesh(olhoGeo, matPreto, 0.2, 0.78, 0.5);
    root.add(olhoE, olhoD);
    for (const [ox] of [[-0.2], [0.2]]) {
      const br = mesh(new THREE.SphereGeometry(0.026, 8, 8), matBrilho, ox + 0.028, 0.82, 0.575);
      root.add(br);
    }
    // boca aberta e feliz
    const bocaSlime = mesh(new THREE.TorusGeometry(0.1, 0.022, 8, 16, Math.PI), matPreto, 0, 0.56, 0.56, Math.PI);
    root.add(bocaSlime);
    // bracinhos
    armR = new THREE.Group(); armR.position.set(0.5, 0.55, 0.1); root.add(armR);
    const bR = mesh(new THREE.CapsuleGeometry(0.07, 0.22, 6, 10), matSlime, 0.08, -0.05, 0);
    bR.rotation.z = 0.9; armR.add(bR);
    forearmR = new THREE.Group(); armR.add(forearmR);
    armL = new THREE.Group(); armL.position.set(-0.5, 0.55, 0.1); root.add(armL);
    const bL = mesh(new THREE.CapsuleGeometry(0.07, 0.22, 6, 10), matSlime, -0.08, -0.05, 0);
    bL.rotation.z = -0.9; armL.add(bL);
    forearmL = new THREE.Group(); armL.add(forearmL);
    legR = new THREE.Group(); shinR = new THREE.Group(); legL = new THREE.Group(); shinL = new THREE.Group();
    root.add(legR, legL);
  } else {
    // ---------- corpo humanoide ----------
    // pélvis e cinto
    const pelvis = mesh(new THREE.BoxGeometry(0.4 * globo, 0.2, 0.27), matArmadura, 0, 0.68, 0);
    root.add(pelvis);
    const cinto = mesh(new THREE.BoxGeometry(0.44 * globo, 0.08, 0.31), matEscuro, 0, 0.72, 0);
    root.add(cinto);
    const fivela = mesh(new THREE.BoxGeometry(0.1, 0.1, 0.05), matOuro, 0, 0.72, 0.16);
    root.add(fivela);

    torso = mesh(new THREE.CapsuleGeometry(0.27, 0.48, 8, 18), matArmadura, 0, 1.02, 0);
    torso.scale.set(globo, 1, 0.82);
    root.add(torso);

    // ombreiras
    [-1, 1].forEach((lado) => {
      const omb = mesh(new THREE.SphereGeometry(0.145, 16, 12), matArmadura, lado * 0.32 * globo, 1.31, 0);
      omb.scale.set(1, 0.82, 0.95);
      root.add(omb);
    });

    // pescoço
    const pescoco = mesh(new THREE.CylinderGeometry(0.085, 0.105, 0.16, 12), matPele, 0, 1.44, 0);
    root.add(pescoco);

    // braços
    const braco = (lado) => {
      const arm = new THREE.Group();
      arm.position.set(lado * 0.33 * globo, 1.33, 0);
      root.add(arm);
      const upper = mesh(new THREE.CapsuleGeometry(0.078, 0.3, 6, 12), matArmadura, 0, -0.18, 0);
      arm.add(upper);
      const fore = new THREE.Group();
      fore.position.y = -0.36;
      arm.add(fore);
      const lower = mesh(new THREE.CapsuleGeometry(0.062, 0.28, 6, 12), matPele, 0, -0.15, 0);
      fore.add(lower);
      const luva = mesh(new THREE.CylinderGeometry(0.088, 0.082, 0.15, 12), matArmadura, 0, -0.2, 0);
      fore.add(luva);
      const mao = mesh(new THREE.SphereGeometry(0.072, 12, 10), matPele, 0, -0.33, 0);
      fore.add(mao);
      return { arm, fore };
    };
    const bR = braco(1); armR = bR.arm; forearmR = bR.fore;
    const bL = braco(-1); armL = bL.arm; forearmL = bL.fore;

    // pernas
    const perna = (lado) => {
      const leg = new THREE.Group();
      leg.position.set(lado * 0.135 * globo, 0.7, 0);
      root.add(leg);
      const thigh = mesh(new THREE.CapsuleGeometry(0.096 * pernaEscala, 0.32, 6, 12), matArmadura, 0, -0.2, 0);
      leg.add(thigh);
      const shin = new THREE.Group();
      shin.position.y = -0.4;
      leg.add(shin);
      const calf = mesh(new THREE.CapsuleGeometry(0.08 * pernaEscala, 0.32, 6, 12), matArmadura, 0, -0.18, 0);
      shin.add(calf);
      const bota = mesh(new THREE.BoxGeometry(0.15, 0.1, 0.28), matEscuro, 0, -0.41, 0.05);
      shin.add(bota);
      return { leg, shin };
    };
    const pR = perna(1); legR = pR.leg; shinR = pR.shin;
    const pL = perna(-1); legL = pL.leg; shinL = pL.shin;

    // ---------- cabeça ----------
    head = new THREE.Group();
    head.position.set(0, 1.6, 0);
    root.add(head);
    const cabeca = mesh(new THREE.SphereGeometry(0.22, 26, 22), matPele, 0, 0, 0);
    cabeca.scale.set(0.95, 1.02, 0.95);
    head.add(cabeca);

    // cabelo
    if (!semCabelo) {
      const topo = mesh(
        new THREE.SphereGeometry(0.23, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.34),
        matCabelo, 0, 0.01, -0.015
      );
      topo.scale.set(0.98, 1.02, 1.0);
      head.add(topo);
      if (cabeloLongo) {
        const cap = mesh(new THREE.CapsuleGeometry(0.14, 0.36, 6, 12), matCabelo, 0, -0.3, -0.16);
        cap.scale.set(1.05, 1, 0.75);
        head.add(cap);
      }
    }

    // orelhas
    [-1, 1].forEach((lado) => {
      if (orelhas === 'pontudas' || orelhas === 'compridas') {
        const len = orelhas === 'compridas' ? 0.3 : 0.2;
        const o = mesh(new THREE.ConeGeometry(0.05, len, 6), matPele, lado * (0.2 + len * 0.3), 0.03, -0.02);
        o.rotation.z = -lado * (Math.PI / 2 - 0.35);
        o.scale.x = 0.55;
        head.add(o);
      } else if (orelhas === 'lobo' || orelhas === 'raposa') {
        const o = mesh(new THREE.ConeGeometry(0.07, 0.15, 6), matCabelo, lado * 0.12, 0.21, -0.02);
        o.rotation.z = -lado * 0.22;
        head.add(o);
      } else if (orelhas === 'barbatanas') {
        const o = mesh(new THREE.ConeGeometry(0.1, 0.18, 6), matPele, lado * 0.24, 0.01, -0.03);
        o.rotation.z = -lado * Math.PI / 2;
        o.scale.z = 0.3;
        head.add(o);
      } else if (orelhas === 'redondas') {
        const o = mesh(new THREE.SphereGeometry(0.055, 10, 8), matPele, lado * 0.21, 0.0, 0);
        o.scale.set(0.5, 1, 0.8);
        head.add(o);
      }
    });

    // chifres
    if (chifres) {
      const tam = chifres === 'grandes' ? 0.42 : chifres === 'curvos' ? 0.3 : 0.2;
      const matChifre = new THREE.MeshStandardMaterial({ color: 0x2b2320, roughness: 0.55, metalness: 0.1 });
      materiais.push(matChifre);
      [-1, 1].forEach((lado) => {
        const c1 = mesh(new THREE.ConeGeometry(0.055, tam, 8), matChifre, lado * 0.12, 0.22 + tam * 0.28, 0.02);
        c1.rotation.z = -lado * (chifres === 'curvos' ? 0.55 : 0.32);
        head.add(c1);
        if (chifres !== 'pequenos') {
          const c2 = mesh(new THREE.ConeGeometry(0.04, tam * 0.62, 8), matChifre, lado * (0.12 + tam * 0.3), 0.24 + tam * 0.62, 0.02);
          c2.rotation.z = -lado * (chifres === 'curvos' ? 0.12 : 0.5);
          head.add(c2);
        }
      });
    }

    // rosto: olhos, sobrancelhas, nariz, boca
    const criarOlho = (x, escala = 1) => {
      const o = new THREE.Group();
      o.position.set(x, 0.035, 0.19);
      const esc = mesh(new THREE.SphereGeometry(0.046 * escala, 14, 12), matBranco);
      esc.scale.set(1.05, 1.05, 0.5);
      o.add(esc);
      const iris = mesh(new THREE.SphereGeometry(0.027 * escala, 12, 10), olhosMat, 0, 0, 0.022);
      iris.scale.set(1, 1, 0.45);
      o.add(iris);
      const pup = mesh(new THREE.SphereGeometry(0.013 * escala, 10, 8), matPreto, 0, 0, 0.034);
      pup.scale.set(1, 1, 0.4);
      o.add(pup);
      const bri = mesh(new THREE.SphereGeometry(0.008 * escala, 6, 6), matBrilho, 0.013, 0.013, 0.042);
      o.add(bri);
      head.add(o);
      return o;
    };
    if (ciclope) {
      olhoD = criarOlho(0, 1.55);
      olhoD.position.set(0, 0.045, 0.175);
      sobD = mesh(new THREE.BoxGeometry(0.13, 0.03, 0.03), matCabelo, 0, 0.15, 0.185);
      head.add(sobD);
    } else {
      olhoE = criarOlho(-0.085);
      olhoD = criarOlho(0.085);
      sobE = mesh(new THREE.BoxGeometry(0.095, 0.024, 0.028), matCabelo, -0.088, 0.105, 0.193);
      sobD = mesh(new THREE.BoxGeometry(0.095, 0.024, 0.028), matCabelo, 0.088, 0.105, 0.193);
      head.add(sobE, sobD);
    }
    const nariz = mesh(new THREE.SphereGeometry(0.026, 10, 8), matPele, 0, -0.02, 0.208);
    nariz.scale.set(1, 0.9, 0.8);
    head.add(nariz);
    boca = mesh(new THREE.BoxGeometry(0.11, 0.028, 0.028), new THREE.MeshStandardMaterial({ color: 0x6a2a30, roughness: 0.6 }));
    materiais.push(boca.material);
    boca.position.set(0, -0.088, 0.195);
    head.add(boca);
    if (presas) {
      [-1, 1].forEach((lado) => {
        const p = mesh(new THREE.ConeGeometry(0.016, 0.075, 6), matBranco, lado * 0.05, -0.07, 0.2);
        head.add(p);
      });
    }

    // acessórios de cabeça
    if (mascara) {
      const faixa = mesh(new THREE.CylinderGeometry(0.221, 0.221, 0.13, 20, 1, true), matEscuro, 0, -0.055, 0.008);
      faixa.material.side = THREE.DoubleSide;
      head.add(faixa);
      const tiara = mesh(new THREE.TorusGeometry(0.213, 0.02, 8, 20), matEscuro, 0, 0.09, 0);
      tiara.rotation.x = Math.PI / 2;
      tiara.scale.z = 1.02;
      head.add(tiara);
    }
    if (chapeu) {
      const matChap = new THREE.MeshStandardMaterial({ color: 0x3a2350, roughness: 0.8 });
      materiais.push(matChap);
      const aba = mesh(new THREE.CylinderGeometry(0.36, 0.39, 0.035, 22), matChap, 0, 0.17, 0);
      head.add(aba);
      const copa = mesh(new THREE.ConeGeometry(0.22, 0.5, 16), matChap, 0, 0.43, -0.03);
      copa.rotation.x = -0.16;
      head.add(copa);
      const fita = mesh(new THREE.CylinderGeometry(0.225, 0.24, 0.06, 18), matOuro, 0, 0.2, 0);
      head.add(fita);
    }
    if (elmoAsas) {
      const matElmo = new THREE.MeshStandardMaterial({ color: 0xd9dce8, roughness: 0.3, metalness: 0.85 });
      materiais.push(matElmo);
      const calota = mesh(new THREE.SphereGeometry(0.235, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.36), matElmo, 0, 0.01, 0);
      head.add(calota);
      [-1, 1].forEach((lado) => {
        const a = mesh(new THREE.ConeGeometry(0.075, 0.34, 6), matBranco, lado * 0.22, 0.2, -0.02);
        a.scale.z = 0.3;
        a.rotation.z = -lado * 1.1;
        head.add(a);
      });
    }
  }

  // ---------- arma ----------
  const dupla = armaTipo === 'espadasCurvas' || armaTipo === 'espadaDupla' || armaTipo === 'adagas' || armaTipo === 'garras';
  const naEsquerda = armaTipo === 'arco' || armaTipo === 'besta' || armaTipo === 'grimorio' || armaTipo === 'escudo';
  // armas de golpe ficam erguidas na pose de guarda; as demais ficam na vertical natural
  const erguidas = ['espada', 'katana', 'amaldicoada', 'espadasCurvas', 'machado', 'machadoDuplo', 'martelo', 'lanca', 'tridente', 'foice', 'cajado', 'adagas', 'leques'];
  const paraCima = erguidas.includes(armaTipo);
  if (armaTipo !== 'punhos' && forearmR && forearmL) {
    if (armaTipo === 'espadaDupla') {
      const w = buildArma('espada', armaCor, poderCor);
      const w2 = w.clone(true);
      w.position.set(0.02, -0.33, 0.07); w.rotation.z = Math.PI; forearmR.add(w);
      w2.position.set(-0.02, -0.33, 0.07); w2.rotation.z = Math.PI; forearmL.add(w2);
    } else {
      const w = buildArma(armaTipo, armaCor, poderCor);
      w.position.set(naEsquerda ? -0.02 : 0.02, -0.33, 0.07);
      if (paraCima) w.rotation.z = Math.PI;
      if (naEsquerda) forearmL.add(w);
      else forearmR.add(w);
      if (dupla) {
        const w2 = w.clone(true);
        w2.position.set(naEsquerda ? 0.02 : -0.02, -0.33, 0.07);
        w2.rotation.z = paraCima ? Math.PI : 0;
        if (naEsquerda) forearmR.add(w2); else forearmL.add(w2);
      }
    }
  }

  // ---------- expressões ----------
  let ultimaExpr = '';
  function setExpressao(expr) {
    if (expr === ultimaExpr) return;
    ultimaExpr = expr;
    const cfg = {
      normal: { brow: 0.06, browY: 0.105, eyeY: 1, mouthY: 1, mouthW: 1 },
      raiva: { brow: 0.4, browY: 0.098, eyeY: 0.88, mouthY: 0.9, mouthW: 0.92 },
      ataque: { brow: 0.5, browY: 0.094, eyeY: 0.78, mouthY: 2.6, mouthW: 1.05 },
      dano: { brow: -0.22, browY: 0.115, eyeY: 0.12, mouthY: 2.2, mouthW: 0.72 },
      vitoria: { brow: 0.1, browY: 0.112, eyeY: 0.72, mouthY: 1.5, mouthW: 1.2 }
    }[expr] || { brow: 0.06, browY: 0.105, eyeY: 1, mouthY: 1, mouthW: 1 };

    if (sobE) { sobE.rotation.z = -cfg.brow; sobE.position.y = cfg.browY; }
    if (sobD) { sobD.rotation.z = cfg.brow; sobD.position.y = cfg.browY; }
    if (olhoE) olhoE.scale.y = cfg.eyeY;
    if (olhoD) olhoD.scale.y = cfg.eyeY;
    if (boca) {
      boca.scale.set(cfg.mouthW, cfg.mouthY, 1);
      boca.position.y = -0.088 - (cfg.mouthY - 1) * 0.012;
    }
  }
  setExpressao('normal');

  function dispose() {
    texturas.forEach((t) => t.dispose());
    materiais.forEach((m) => m.dispose());
    root.traverse((o) => {
      if (o.isMesh && o.geometry) o.geometry.dispose();
    });
  }

  return {
    group: root, torso, head,
    armR, forearmR, armL, forearmL,
    legR, shinR, legL, shinL,
    setExpressao, dispose
  };
}
