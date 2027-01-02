// Loop principal, máquina de estados (FORJA -> INTRO_VS -> BATALHA -> VITÓRIA -> FORJA),
// câmera, resize/DPR e ligação entre lógica, render e interface.

import { criarValquiria, sortearNomeBot } from './data/presets.js';
import { frase, fraseVitoria, fraseComArquivo, arquivoVS, arquivoVitoria } from './data/narration.js';
import {
  carregarEstado, estado, salvarConfig, registrarVitoria, registrarHistorico,
  topRanking, resetarRanking
} from './core/state.js';
import { criarSessao, montarLutador } from './core/forge.js';
import { Combate } from './core/combat.js';
import { Fila, corAvatar } from './core/queue.js';
import { audio } from './core/audio.js';
import { ArenaRenderer } from './renderer/arenaRenderer.js?v=17';
import { CharacterRenderer } from './renderer/characterRenderer.js?v=21';
import { VfxRenderer } from './renderer/vfxRenderer.js?v=21';
import { HudController } from './ui/hudController.js';
import { ForgeController } from './ui/forgeController.js';
import { ControlsPanel } from './ui/controlsPanel.js';
import { instalarPonte } from './integration/tiktokBridge.js';

const LARG = 540;
const ALT = 960;
const CHAO_BATALHA = 642;
const CHAO_FORJA = 668;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const canvasFrente = document.getElementById('gameFrente');
const ctxFrente = canvasFrente.getContext('2d');
const ui = document.getElementById('ui');
const stage = document.getElementById('stage');

let dpr = 1;
function redimensionar() {
  dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(LARG * dpr);
  canvas.height = Math.round(ALT * dpr);
  canvasFrente.width = Math.round(LARG * dpr);
  canvasFrente.height = Math.round(ALT * dpr);
  const s = Math.min(window.innerWidth / LARG, window.innerHeight / ALT);
  stage.style.transform = `translate(-50%, -50%) scale(${s})`;
}
window.addEventListener('resize', redimensionar);
window.addEventListener('orientationchange', () => setTimeout(redimensionar, 140));

// ---------- instâncias ----------
const arena = new ArenaRenderer();
const chars = new CharacterRenderer(null);
const vfx = new VfxRenderer();
const hud = new HudController();
const fila = new Fila();

const ARMAS_DISTANCIA = { arco: true, besta: true, cajado: true, grimorio: true };
function armaDistancia(f) {
  return !!(f && f.arma && ARMAS_DISTANCIA[f.arma.tipo]);
}
function corPoder(f) {
  if (f && f.poder && f.poder.id !== 'sem' && f.poder.cor) return f.poder.cor;
  if (f && f.raca1 && f.raca1.visual && f.raca1.visual.aura) return f.raca1.visual.aura;
  return '#ffb454';
}
function hexA(hex, a) {
  const h = String(hex || '#fff').replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  if (Number.isNaN(n)) return `rgba(255,255,255,${a})`;
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

function criarAtor(x, y, dir) {
  return {
    x, y, dir, lunge: 0, lungeAlvo: 0, tilt: 0, tiltAlvo: 0, flash: 0,
    pose: 'idle', jump: 0, silhouette: 0, silhouetteAlvo: 0,
    dash: null, ataque: 0, ataqueDur: 0.5, especial: 0, esquiva: 0, hitDir: 1
  };
}

const jogo = {
  fase: 'CARREGANDO',
  tempo: 0,
  tempoFase: 0,
  pausado: false,
  hitstop: 0,
  campeao: null,
  desafiante: null,
  sessao: null,
  combate: null,
  vencedor: null,
  perdedor: null,
  cam: { zoom: 1, panX: 0, panY: 0, shake: 0, alvoZoom: 1, alvoPanX: 0, alvoPanY: 0 },
  projeteis: [],
  atores: { campeao: criarAtor(150, CHAO_BATALHA, 1), desafiante: criarAtor(390, CHAO_BATALHA, -1) }
};

function alturaDoLado(side) {
  const f = side === 'campeao' ? jogo.campeao : jogo.desafiante;
  return (f && f.tamanho && f.tamanho.px) || 160;
}
// Na Forja, desafiantes grandes ficam um pouco mais para dentro para não cortar na borda.
function posicaoForjaDesafiante(px) {
  return 456 - Math.max(0, (px || 160) - 160) * 0.42;
}
function posAtor(side) {
  const a = jogo.atores[side];
  return { x: a.x, y: a.y, h: alturaDoLado(side) };
}
function normalizarLado(side) {
  const s = String(side || '').toLowerCase();
  if (s === 'champion' || s === 'campeao' || s === 'campeã') return 'campeao';
  if (s === 'challenger' || s === 'desafiante') return 'desafiante';
  return 'campeao';
}

// ---------- forja ----------
const forja = new ForgeController({
  chars,
  audio,
  callbacks: {
    onPrevia: (estagioId, candidato) => {
      if (!jogo.sessao) return;
      jogo.desafiante = montarLutador(jogo.sessao, { estagioId, candidato });
      const travados = Object.keys(jogo.sessao.bloqueados).length;
      const a = jogo.atores.desafiante;
      a.x = posicaoForjaDesafiante(alturaDoLado('desafiante'));
      a.silhouetteAlvo = Math.max(0, 0.8 * (1 - travados / 7));
      a.flash = 0.3;
    },
    onTravar: (estagioId, resultado) => {
      if (!jogo.sessao) return;
      jogo.desafiante = montarLutador(jogo.sessao);
      const travados = Object.keys(jogo.sessao.bloqueados).length;
      const a = jogo.atores.desafiante;
      a.x = posicaoForjaDesafiante(alturaDoLado('desafiante'));
      a.silhouetteAlvo = Math.max(0, 0.8 * (1 - travados / 7));
      a.flash = 0.95;
      a.lungeAlvo = -10;
      arena.incentivar(0.35);
      vfx.faiscas(270, 552, '#ffb454', 16, 1);
      vfx.corte(270, 540, -0.3, '#ffe9a8', 0.85);
      vfx.impacto(270, 548, '#fff2b0', 0.7);
    },
    // A fala da Forja é protegida: não é cortada e a etapa só avança quando a Promise resolve.
    onFala: (texto, aoTerminar, arquivos) => {
      return audio.falar(texto, { protegida: true, timeoutMs: 4000, aoTerminar, arquivos });
    },
    onCompleto: (sessao, lutador) => {
      jogo.desafiante = lutador;
      jogo.atores.desafiante.silhouetteAlvo = 0;
      jogo.atores.desafiante.flash = 0.8;
      iniciarIntroVS();
    }
  }
});

// ---------- fila ----------
function garantirFila(minimo = 4) {
  const usados = new Set();
  fila.todos().forEach((it) => usados.add(it.username));
  if (jogo.campeao) usados.add(jogo.campeao.username);
  if (jogo.desafiante) usados.add(jogo.desafiante.username);
  let guarda = 0;
  while (fila.tamanho < minimo && guarda < 40) {
    guarda += 1;
    let nome = sortearNomeBot(Array.from(usados));
    if (usados.has(nome)) nome = `${nome}${Math.floor(Math.random() * 90 + 10)}`;
    usados.add(nome);
    fila.adicionar(nome);
  }
  hud.atualizarFila();
}

function adicionarNaFila(username, extras = {}) {
  const item = fila.adicionar(username, extras);
  if (!item) return null;
  hud.atualizarFila();
  const pos = fila.posicao(item.username);
  const posTxt = pos ? `${pos}º lugar` : 'na fila';
  hud.narrar(`📥 @${item.username} entrou na fila! Posição: ${posTxt}`, 2600);
  const fFila = fraseComArquivo('fila');
  audio.falar(fFila.texto, { arquivo: fFila.arquivo });
  arena.incentivar(0.15);
  return pos;
}

// ---------- fases ----------
function iniciarForja() {
  jogo.fase = 'FORJA';
  jogo.tempoFase = 0;
  jogo.combate = null;
  jogo.vencedor = null;
  jogo.perdedor = null;
  jogo.hitstop = 0;
  jogo.projeteis = [];
  vfx.limpar();
  arena.definirModo('forja');
  hud.ocultar();
  // Encerra a fala da fase anterior antes de a Forja começar (evita corte no meio pelo novo speak).
  audio.pararFala();
  audio.ultimaFala = 0;
  mostrarVS(false);
  document.getElementById('vitoria').classList.add('oculto');
  jogo.cam.alvoZoom = 1;
  jogo.cam.alvoPanX = 0;
  jogo.cam.alvoPanY = 0;

  garantirFila(4);
  const entrada = fila.removerPrimeiro() || { username: sortearNomeBot([]), cor: corAvatar('desafiante') };
  hud.atualizarFila();

  jogo.sessao = criarSessao(entrada.username, { cor: entrada.cor, username: entrada.username });
  jogo.desafiante = montarLutador(jogo.sessao);

  Object.assign(jogo.atores.campeao, {
    x: 90, y: CHAO_FORJA, dir: 1, lunge: 0, lungeAlvo: 0, tilt: 0, tiltAlvo: 0,
    flash: 0, pose: 'idle', jump: 0, silhouette: 0, silhouetteAlvo: 0, dash: null, ataque: 0
  });
  Object.assign(jogo.atores.desafiante, {
    x: 456, y: CHAO_FORJA, dir: -1, lunge: 0, lungeAlvo: 0, tilt: 0, tiltAlvo: 0,
    flash: 0, pose: 'idle', jump: 0, silhouette: 0.95, silhouetteAlvo: 0.95, dash: null, ataque: 0
  });
  document.getElementById('hud').classList.remove('vitoria-on');
  forja.iniciar(jogo.sessao, jogo.campeao);
}

function iniciarIntroVS() {
  jogo.fase = 'INTRO_VS';
  jogo.tempoFase = 0;
  vfx.limpar();
  jogo.projeteis = [];
  jogo.hitstop = 0;
  forja.esconder();
  audio.pararFala();
  audio.ultimaFala = 0;
  arena.definirModo('batalha');
  // Intro em plano aberto: sem zoom, os dois lutadores ficam visíveis.
  jogo.cam.alvoZoom = 1;
  jogo.cam.alvoPanX = 0;
  jogo.cam.alvoPanY = 0;
  hud.mostrar();
  hud.definirLutadores(jogo.campeao, jogo.desafiante);
  hud.atualizarFila();

  Object.assign(jogo.atores.campeao, {
    x: 150, y: CHAO_BATALHA, dir: 1, lunge: 0, lungeAlvo: 0, tilt: 0, tiltAlvo: 0,
    flash: 0.35, pose: 'idle', jump: 0, silhouette: 0, silhouetteAlvo: 0, dash: null, ataque: 0, especial: 0, esquiva: 0
  });
  Object.assign(jogo.atores.desafiante, {
    x: 390, y: CHAO_BATALHA, dir: -1, lunge: 0, lungeAlvo: 0, tilt: 0, tiltAlvo: 0,
    flash: 0.5, pose: 'idle', jump: 0, silhouette: 0, silhouetteAlvo: 0, dash: null, ataque: 0, especial: 0, esquiva: 0
  });

  mostrarVS(true);
  // Pilar de luz na entrada do desafiante
  vfx.especial('relampago', posAtor('campeao'), posAtor('desafiante'), '#fff2b0');
  vfx.faiscas(390, 520, '#ffd76a', 22, 1.1);

  const f = `No canto azul, @${jogo.campeao.username}! No canto vermelho, @${jogo.desafiante.username}! Quem leva o trono?`;
  hud.narrar(`⚔️ ${f}`, 3000);
  audio.falar(f, { arquivo: arquivoVS() });
  audio.torcida(1);
  arena.incentivar(0.45);
}

function iniciarBatalha() {
  jogo.fase = 'BATALHA';
  jogo.tempoFase = 0;
  mostrarVS(false);
  vfx.limpar();
  jogo.projeteis = [];
  jogo.hitstop = 0;
  jogo.cam.alvoZoom = 1;
  jogo.cam.alvoPanX = 0;
  jogo.cam.alvoPanY = 0;
  ['campeao', 'desafiante'].forEach((s) => {
    const a = jogo.atores[s];
    a.pose = 'idle';
    a.dash = null;
    a.ataque = 0;
    a.especial = 0;
    a.esquiva = 0;
    a.lunge = 0;
    a.lungeAlvo = 0;
    a.tilt = 0;
    a.tiltAlvo = 0;
  });
  document.getElementById('hud').classList.remove('vitoria-on');
  jogo.combate = new Combate(jogo.campeao, jogo.desafiante, aoEventoCombate);
  jogo.combate.iniciar();
  hud.atualizarEstado(estadoCombate());
  hud.narrar('⚔️ Luta!', 1400);
  arena.incentivar(0.5);
}

function estadoCombate() {
  if (!jogo.combate) return null;
  const c = jogo.combate.lados.campeao;
  const d = jogo.combate.lados.desafiante;
  const b = jogo.combate.buffs;
  const lado = (l, buff) => ({
    hp: l.hp, hpMax: l.hpMax, especial: l.especial, especialMax: l.especialMax,
    escudo: buff.escudo > 0, haste: buff.haste > 0
  });
  return { campeao: lado(c, b.campeao), desafiante: lado(d, b.desafiante) };
}

function aoEventoCombate(ev) {
  const atacante = ev.side ? jogo.atores[ev.side] : null;
  const alvo = ev.alvo ? jogo.atores[ev.alvo] : null;
  switch (ev.tipo) {
    case 'ataqueInicio': {
      if (!atacante || !alvo) break;
      const f = ev.side === 'campeao' ? jogo.campeao : jogo.desafiante;
      const dir = alvo.x > atacante.x ? 1 : -1;
      atacante.ataque = 0.5;
      atacante.ataqueDur = 0.5;
      if (ev.distancia || armaDistancia(f)) {
        // À distância: recua um pouco para preparar o tiro e dispara o projétil.
        atacante.lungeAlvo = -dir * 18;
        atacante.tiltAlvo = -dir * 0.1;
        const h = alturaDoLado(ev.side);
        jogo.projeteis.push({
          side: ev.side, alvo: ev.alvo, armaTipo: ev.armaTipo || f.arma.tipo, cor: corPoder(f), dir,
          x: atacante.x + dir * Math.max(16, h * 0.16), y: atacante.y - h * 0.52,
          t: 0, dur: 0.3, atraso: 0.14
        });
        audio.corte();
      } else {
        // Corpo a corpo: dash longo atravessando a arena até encostar no oponente.
        const hA = alturaDoLado(ev.side);
        const hD = alturaDoLado(ev.alvo);
        const gap = Math.abs(alvo.x - atacante.x);
        const encosto = 34 + (hA + hD) * 0.16; // mantém um vão visível entre as silhuetas (sem entrar um no outro)
        const dist = Math.max(18, gap - encosto);
        atacante.lungeAlvo = 0;
        atacante.dash = { dir, dist, t: 0, dur: 0.3, retorno: 0.38, volta: false };
        vfx.poeira(atacante.x + atacante.lunge, atacante.y + 2, dir, 5);
        audio.corte();
      }
      break;
    }
    case 'esquiva': {
      // O atacante corpo a corpo recua; o projétil à distância se perde no ar.
      if (atacante && atacante.dash) {
        atacante.dash.volta = true;
        atacante.dash.t = 0;
      }
      jogo.projeteis = jogo.projeteis.filter((p) => p.side !== ev.side);
      if (!alvo) break;
      const dir = alvo.x > (atacante ? atacante.x : 270) ? 1 : -1;
      if (!alvo.dash) alvo.lungeAlvo = -dir * 28;
      alvo.tiltAlvo = -dir * 0.12;
      alvo.esquiva = 0.5; // pose de esquiva (agacha e protege a guarda)
      alvo.hitDir = dir;
      vfx.poeira(alvo.x + (alvo.lunge || 0), alvo.y + 2, -dir, 5);
      vfx.numero(alvo.x + (alvo.lunge || 0), alvo.y - alturaDoLado(ev.alvo) - 16, 'Esquiva!', '#baf2ff', 26);
      hud.atualizarEstado(estadoCombate());
      break;
    }
    case 'golpe':
      visualGolpe(ev);
      break;
    case 'cura': {
      const c = jogo.atores[ev.side];
      const h = alturaDoLado(ev.side);
      vfx.numero(c.x, c.y - h - 34, `+${ev.valor}`, '#6ef7a8', 40);
      audio.cura();
      hud.atualizarEstado(estadoCombate());
      break;
    }
    case 'buff': {
      const texto = ev.buff === 'haste' ? '😡 Fúria! Ataques acelerados!' : '🛡️ Fortaleza! Dano muito reduzido!';
      hud.narrar(texto, 1700);
      break;
    }
    case 'especialInicio': {
      const c = atacante;
      const al = alvo;
      const orig = posAtor(ev.side);
      const dest = posAtor(ev.alvo);
      const golpe = ev.golpe || { id: 'explosao', cor: '#ffb454', nome: 'Especial', icone: '💥' };
      vfx.especial(golpe.id, orig, dest, golpe.cor);
      audio.especial();
      if (c) { c.ataque = 0.9; c.ataqueDur = 0.9; c.especial = 0.9; }
      if (c && al && !c.dash && golpe.id === 'eclipse') {
        // Eclipse das Almas: a Valquíria atravessa a arena até o alvo antes do golpe.
        const hA = alturaDoLado(ev.side);
        const hD = alturaDoLado(ev.alvo);
        const gap = Math.abs(al.x - c.x);
        const dir = al.x > c.x ? 1 : -1;
        const encosto = 34 + (hA + hD) * 0.16;
        const dist = Math.max(18, gap - encosto);
        c.lungeAlvo = 0;
        c.dash = { dir, dist, t: 0, dur: 0.52, retorno: 0.42, volta: false };
      } else if (c && al && !c.dash) c.lungeAlvo = al.x > c.x ? 30 : -30;
      jogo.cam.shake = Math.max(jogo.cam.shake, 7);
      arena.incentivar(0.5);
      hud.narrar(`${golpe.icone} ${golpe.nome}!`, 2200);
      const fEsp = fraseComArquivo('especial');
      audio.falar(fEsp.texto, { arquivo: fEsp.arquivo });
      break;
    }
    case 'especialGolpe':
      visualGolpeEspecial(ev);
      break;
    case 'fim':
      tratarFim(ev);
      break;
    default:
      break;
  }
}

function visualGolpe(ev) {
  const atacante = jogo.atores[ev.side];
  const alvo = jogo.atores[ev.alvo];
  if (!atacante || !alvo) return;
  const fAtac = ev.side === 'campeao' ? jogo.campeao : jogo.desafiante;
  const distancia = armaDistancia(fAtac);
  const h = alturaDoLado(ev.alvo);
  const dir = alvo.x >= atacante.x ? 1 : -1;
  const cx = alvo.x + (alvo.lunge || 0) - dir * 10;
  const cy = alvo.y - h * (0.45 + Math.random() * 0.15);
  const cor = ev.critico ? '#ffd23f' : '#fff2b0';
  const ang = (dir > 0 ? -0.35 : Math.PI + 0.35) + (Math.random() - 0.5) * 1.1;

  // flash branco + knockback no alvo
  alvo.flash = 1;
  alvo.ataque = 0;
  alvo.especial = 0;
  alvo.esquiva = 0;
  alvo.hitDir = dir;
  alvo.tiltAlvo = dir * (ev.critico ? 0.26 : 0.16);
  if (!alvo.dash) alvo.lungeAlvo = dir * (ev.critico ? 30 : 20);

  // Corpo a corpo: chegou ao contato, agora recua de volta ao pedestal.
  if (atacante.dash) {
    atacante.dash.volta = true;
    atacante.dash.t = 0;
    atacante.lungeAlvo = 0;
    vfx.poeira(atacante.x + atacante.lunge, atacante.y + 2, dir, 6);
  } else if (!distancia) {
    atacante.lungeAlvo = dir * 18;
  }
  atacante.tiltAlvo = dir * 0.1;

  if (distancia) {
    // Impacto do projétil no corpo do oponente (sem arco de corte).
    vfx.impacto(cx, cy, cor, ev.critico ? 1.3 : 1);
    if (ev.critico) {
      audio.critico();
      jogo.cam.shake = Math.max(jogo.cam.shake, 9);
      jogo.hitstop = Math.max(jogo.hitstop, 0.05);
    } else {
      audio.impacto();
      jogo.cam.shake = Math.max(jogo.cam.shake, 4);
    }
  } else {
    // Arco de corte (slash smear) + faíscas + hitstop de 45–60ms.
    vfx.corte(cx, cy, ang, cor, ev.critico ? 1.45 : 1.15);
    vfx.corte(cx - dir * 6, cy + 8, ang + (dir > 0 ? 0.55 : -0.55), '#ffffff', ev.critico ? 0.95 : 0.7);
    vfx.impacto(cx, cy, cor, ev.critico ? 1.3 : 0.9);
    vfx.faiscas(cx, cy, cor, ev.critico ? 18 : 10, ev.critico ? 1.2 : 0.9);
    jogo.hitstop = Math.max(jogo.hitstop, ev.critico ? 0.06 : 0.045);
    if (ev.critico) {
      audio.critico();
      jogo.cam.shake = Math.max(jogo.cam.shake, 10);
    } else {
      audio.impacto();
      jogo.cam.shake = Math.max(jogo.cam.shake, 5);
    }
  }

  vfx.numero(alvo.x + (alvo.lunge || 0) + dir * 8, alvo.y - h - 18, `-${ev.dano}`, ev.critico ? '#ffd23f' : '#ffffff', ev.critico ? 46 : 34);
  arena.incentivar(ev.critico ? 0.55 : 0.28);
  hud.atualizarEstado(estadoCombate());
  if (ev.extra) return;
  if (Math.random() < 0.22) hud.narrar(frase('luta'), 1500);
}

function visualGolpeEspecial(ev) {
  const alvo = jogo.atores[ev.alvo];
  if (!alvo) return;
  const atacanteEsp = ev.side ? jogo.atores[ev.side] : null;
  if (atacanteEsp && atacanteEsp.dash) {
    // Eclipse: chegou ao contato, agora volta ao pedestal.
    atacanteEsp.dash.volta = true;
    atacanteEsp.dash.t = 0;
    atacanteEsp.lungeAlvo = 0;
  }
  const h = alturaDoLado(ev.alvo);
  const dir = alvo.x >= 270 ? 1 : -1;
  const cy = alvo.y - h * 0.55;
  alvo.flash = 1;
  alvo.ataque = 0;
  alvo.especial = 0;
  alvo.esquiva = 0;
  alvo.hitDir = dir;
  alvo.tiltAlvo = dir * 0.26;
  alvo.lungeAlvo = dir * 22;
  vfx.impacto(alvo.x, cy, '#ffe9a8', 1.7);
  vfx.faiscas(alvo.x, cy, (ev.golpe && ev.golpe.cor) || '#ffd23f', 26, 1.4);
  vfx.numero(alvo.x, alvo.y - h - 26, `-${ev.dano}`, '#ffd23f', 52);
  jogo.cam.shake = Math.max(jogo.cam.shake, 16);
  jogo.hitstop = Math.max(jogo.hitstop, 0.075);
  audio.explosao();
  arena.incentivar(1.2);
  hud.atualizarEstado(estadoCombate());
}

function tratarFim(ev) {
  if (jogo.fase !== 'BATALHA') return;
  jogo.vencedor = ev.vencedor;
  jogo.perdedor = ev.perdedor;
  const campeaoGanhou = ev.vencedor === 'campeao';
  if (campeaoGanhou) {
    jogo.campeao.winStreak = (jogo.campeao.winStreak || 0) + 1;
    registrarVitoria(jogo.campeao.username, { poder: jogo.campeao.poderTotal, sequencia: jogo.campeao.winStreak });
  } else {
    jogo.desafiante.winStreak = 1;
    registrarVitoria(jogo.desafiante.username, { poder: jogo.desafiante.poderTotal, sequencia: 1 });
  }
  const venc = campeaoGanhou ? jogo.campeao : jogo.desafiante;
  const perd = campeaoGanhou ? jogo.desafiante : jogo.campeao;
  registrarHistorico({ vencedor: venc.username, perdedor: perd.username, streak: venc.winStreak });
  controles.atualizarRanking(topRanking(5));
  hud.atualizarEstado(estadoCombate());
  iniciarVitoria();
}

function iniciarVitoria() {
  jogo.fase = 'VITORIA';
  jogo.tempoFase = 0;
  const venc = jogo.vencedor;
  const perd = jogo.perdedor;
  const av = jogo.atores[venc];
  const ap = jogo.atores[perd];
  // Limpa números de dano flutuantes, projéteis e dashes: nada sobra sobre o corpo caído.
  vfx.limparTextos();
  jogo.projeteis = [];
  ['campeao', 'desafiante'].forEach((s) => {
    const a = jogo.atores[s];
    a.dash = null;
    a.ataque = 0;
    a.especial = 0;
    a.esquiva = 0;
    a.lunge = 0;
    a.lungeAlvo = 0;
  });
  av.pose = 'celebrar';
  av.tiltAlvo = 0;
  av.tilt = 0;
  ap.pose = 'morta';
  ap.tiltAlvo = 0;
  ap.tilt = 0;

  const campeaoGanhou = venc === 'campeao';
  const nomeVenc = campeaoGanhou ? jogo.campeao : jogo.desafiante;
  const nomePerd = campeaoGanhou ? jogo.desafiante : jogo.campeao;
  jogo.cam.alvoZoom = 1.08;
  jogo.cam.alvoPanX = venc === 'campeao' ? 90 : -90;
  jogo.cam.alvoPanY = -30;
  document.getElementById('hud').classList.add('vitoria-on');

  vfx.confetes(av.x, av.y - 240);
  vfx.faiscas(av.x, av.y - 150, '#ffd76a', 28, 1.3);
  audio.vitoria();
  arena.incentivar(1.4);

  // Narração 100% dinâmica: usa o @username e a raça do campeão atual.
  audio.pararFala();
  audio.ultimaFala = 0;
  const textoNarr = fraseVitoria(nomeVenc, nomePerd, campeaoGanhou);
  hud.narrar(textoNarr, 3900);
  audio.falar(textoNarr, { arquivo: arquivoVitoria(campeaoGanhou) });

  const el = document.getElementById('vitoria');
  document.getElementById('vitoriaTitulo').textContent = `👑 @${nomeVenc.username} VENCE!`;
  document.getElementById('vitoriaNome').textContent = campeaoGanhou
    ? `${nomeVenc.nome} • ${nomeVenc.poderTotal} de poder`
    : `${nomeVenc.nome} • novo campeão!`;
  if (campeaoGanhou) {
    const s = jogo.campeao.winStreak;
    document.getElementById('vitoriaSub').textContent = `${s} vitória${s > 1 ? 's' : ''} seguida${s > 1 ? 's' : ''} • ${jogo.campeao.poderTotal} de poder`;
  } else {
    document.getElementById('vitoriaSub').textContent = `Derrubou @${nomePerd.username} • ${nomeVenc.poderTotal} de poder`;
  }
  el.classList.remove('oculto', 'animar');
  void el.offsetWidth;
  el.classList.add('animar');
}

function finalizarVitoria() {
  if (jogo.vencedor === 'desafiante' && jogo.desafiante) {
    jogo.campeao = Object.assign({}, jogo.desafiante, { isCampeao: true, winStreak: 1 });
  }
  document.getElementById('vitoria').classList.add('oculto');
  garantirFila(3);
  iniciarForja();
}

// ---------- atualização ----------
function atualizarAtores(dt) {
  ['campeao', 'desafiante'].forEach((side) => {
    const a = jogo.atores[side];
    a.ataque = Math.max(0, a.ataque - dt);
    a.especial = Math.max(0, (a.especial || 0) - dt);
    a.esquiva = Math.max(0, (a.esquiva || 0) - dt);
    if (a.dash) {
      const d = a.dash;
      d.t += dt;
      if (!d.volta) {
        // Ida: dash visível atravessando a arena (ease-in-out) até encostar no oponente.
        const prog = Math.min(1, d.t / d.dur);
        const ease = prog * prog * (3 - 2 * prog);
        a.lunge = d.dir * d.dist * ease;
        if (d.t > d.dur + 0.35) { d.volta = true; d.t = 0; } // segurança
      } else {
        // Volta: recua de volta ao pedestal.
        const prog = Math.min(1, d.t / d.retorno);
        const ease = prog < 0.5 ? 2 * prog * prog : 1 - Math.pow(-2 * prog + 2, 2) / 2;
        a.lunge = d.dir * d.dist * (1 - ease);
        if (prog >= 1) {
          a.dash = null;
          a.lunge = 0;
          a.lungeAlvo = 0;
        }
      }
    } else {
      a.lunge += (a.lungeAlvo - a.lunge) * Math.min(1, dt * 14);
      a.lungeAlvo += (0 - a.lungeAlvo) * Math.min(1, dt * 2.8);
    }
    a.tilt += (a.tiltAlvo - a.tilt) * Math.min(1, dt * 12);
    a.tiltAlvo += (0 - a.tiltAlvo) * Math.min(1, dt * 4.5);
    a.flash = Math.max(0, a.flash - dt * 5.5);
    a.silhouette += (a.silhouetteAlvo - a.silhouette) * Math.min(1, dt * 5);
    if (jogo.fase !== 'VITORIA') a.jump += (0 - a.jump) * Math.min(1, dt * 8);
    // Durante a luta, cada lutador olha e ataca para o lado do oponente.
    if (jogo.fase === 'BATALHA' || jogo.fase === 'INTRO_VS') {
      const outro = jogo.atores[side === 'campeao' ? 'desafiante' : 'campeao'];
      if (outro) a.dir = outro.x >= a.x ? 1 : -1;
    }
  });
}

function atualizarProjeteis(dt) {
  if (!jogo.projeteis.length) return;
  jogo.projeteis.forEach((p) => { p.t += dt; });
  jogo.projeteis = jogo.projeteis.filter((p) => p.t < p.dur);
}

function atualizar(dt, dtReal) {
  jogo.tempo += dt;
  jogo.tempoFase += dt;
  arena.atualizar(dt, { modo: arena.modo });
  vfx.atualizar(dt);
  hud.atualizar(dt);

  // câmera
  const cam = jogo.cam;
  let alvoZoom = cam.alvoZoom;
  let alvoPanX = cam.alvoPanX;
  let alvoPanY = cam.alvoPanY;
  cam.zoom += (alvoZoom - cam.zoom) * Math.min(1, dt * 6);
  cam.panX += (alvoPanX - cam.panX) * Math.min(1, dt * 6);
  cam.panY += (alvoPanY - cam.panY) * Math.min(1, dt * 6);
  cam.shake *= Math.max(0, 1 - dtReal * 9);

  atualizarAtores(dt);
  atualizarProjeteis(dt);

  if (jogo.fase === 'FORJA') {
    forja.atualizar(dt);
  } else if (jogo.fase === 'INTRO_VS') {
    if (jogo.tempoFase > 1.25) mostrarVS(false);
    if (jogo.tempoFase >= 2.35) iniciarBatalha();
  } else if (jogo.fase === 'BATALHA') {
    if (jogo.combate) {
      jogo.combate.atualizar(dt);
      if (!jogo.combate.terminado && jogo.tempoFase > 22) jogo.combate.forcarFim();
    }
  } else if (jogo.fase === 'VITORIA') {
    const v = jogo.atores[jogo.vencedor];
    if (v) v.jump = -Math.abs(Math.sin(jogo.tempo * 6)) * 16;
    if (jogo.tempoFase >= 3.9) finalizarVitoria();
  }
}

// ---------- renderização ----------
function renderizar() {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, LARG, ALT);
  ctxFrente.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctxFrente.clearRect(0, 0, LARG, ALT);
  // camada de trás: arena 2D. Os lutadores 2D (stickman neon) entram por cima, inclusive na forja
  ctx.save();
  arena.aplicarCamera(ctx, jogo.cam);
  arena.desenharFundo(ctx, { camera: jogo.cam, fase: jogo.fase });

  ['campeao', 'desafiante'].forEach((side, i) => {
    const f = side === 'campeao' ? jogo.campeao : jogo.desafiante;
    const a = jogo.atores[side];
    if (!f) return;
    const hpx = alturaDoLado(side);
    const cx = a.x + a.lunge;

    // sombra de contato
    ctx.save();
    ctx.fillStyle = `rgba(0,0,0,${0.45 * (1 - Math.min(0.5, a.jump / -60))})`;
    ctx.beginPath();
    ctx.ellipse(cx, a.y + 4, Math.max(24, hpx * 0.27), Math.max(8, hpx * 0.08), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const morta = a.pose === 'morta';
    const ladoComb = jogo.combate && jogo.combate.lados ? jogo.combate.lados[side] : null;
    // Fadiga: respiração mais rápida e postura mais cansada quando a vida está baixa.
    const fadiga = (jogo.fase === 'BATALHA' && ladoComb) ? Math.max(0, Math.min(1, 1 - ladoComb.hp / ladoComb.hpMax)) : 0;
    // Expressões: raiva na luta, dano ao levar golpe, ataque ao bater e vitória ao vencer.
    const expressao = morta ? 'normal'
      : (jogo.fase === 'VITORIA' ? 'vitoria'
        : (jogo.fase === 'BATALHA' ? (a.flash > 0.25 ? 'dano' : (a.ataque > 0 ? 'ataque' : 'raiva')) : 'normal'));
    chars.draw(ctx, f, cx, a.y, hpx, {
      t: jogo.tempo,
      seed: i * 1.7 + 0.4,
      tilt: a.tilt,
      jump: a.jump,
      flash: a.flash,
      alpha: 1,
      silhouette: a.silhouette,
      pose: morta ? 'dead' : (a.pose === 'celebrar' ? 'idle' : 'idle'),
      expressao,
      ataque: a.ataque || 0,
      ataqueFase: a.ataque > 0 ? 1 - a.ataque / (a.ataqueDur || 0.5) : 0,
      especial: a.especial || 0,
      esquiva: a.esquiva || 0,
      dano: (jogo.fase === 'BATALHA' && !morta) ? a.flash : 0,
      hitDir: a.hitDir || 1,
      fadiga,
      andando: !!a.dash,
      andandoDir: a.dash ? a.dash.dir : 0,
      dir: a.dir || 1,
      corOlhar: corPoder(f),
      // o perdedor cai para dentro da arena, ficando visível na câmera de vitória
      deadRot: morta ? (side === 'campeao' ? 1.4 : -1.4) : 1.4
    });
  });
  ctx.restore();

  // camada da frente: projéteis, efeitos e tochas/vinheta sobre os personagens
  ctxFrente.save();
  arena.aplicarCamera(ctxFrente, jogo.cam);
  jogo.projeteis.forEach((p) => desenharProjetil(ctxFrente, p));
  vfx.desenhar(ctxFrente);
  arena.desenharFrente(ctxFrente, { fase: jogo.fase });
  ctxFrente.restore();
}

// Projéteis visíveis das armas à distância: flecha (arco), virote (besta), orbe (cajado) e esfera de feitiço (grimório).
function desenharProjetil(ctx, p) {
  const alvo = jogo.atores[p.alvo];
  if (!alvo) return;
  const hAlvo = alturaDoLado(p.alvo);
  const atraso = p.atraso || 0;
  if (p.t < atraso) return;
  const prog = Math.min(1, (p.t - atraso) / Math.max(0.01, p.dur - atraso));
  const dx = alvo.x + (alvo.lunge || 0) - p.dir * 6;
  const dy = alvo.y - hAlvo * 0.52;
  const arco = (p.armaTipo === 'arco' || p.armaTipo === 'besta') ? Math.sin(prog * Math.PI) * 12 : 3;
  const x = p.x + (dx - p.x) * prog;
  const y = p.y + (dy - p.y) * prog - arco;
  const cor = p.cor || '#ffd76a';
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(p.dir || 1, 1); // desenha sempre apontando para +x
  ctx.lineCap = 'round';
  if (p.armaTipo === 'arco' || p.armaTipo === 'besta') {
    const besta = p.armaTipo === 'besta';
    // haste
    ctx.strokeStyle = '#2a1608';
    ctx.lineWidth = besta ? 7 : 5;
    ctx.beginPath(); ctx.moveTo(-34, 0); ctx.lineTo(10, 0); ctx.stroke();
    ctx.strokeStyle = besta ? '#cbd5e1' : '#d9a066';
    ctx.lineWidth = besta ? 4 : 2.8;
    ctx.beginPath(); ctx.moveTo(-32, 0); ctx.lineTo(10, 0); ctx.stroke();
    // penas / aletas
    ctx.fillStyle = besta ? '#e2e8f0' : '#f3c969';
    ctx.beginPath(); ctx.moveTo(-34, 0); ctx.lineTo(-24, -8); ctx.lineTo(-19, 0); ctx.lineTo(-24, 8); ctx.closePath(); ctx.fill();
    // ponta luminosa
    ctx.shadowColor = cor; ctx.shadowBlur = 20;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.moveTo(24, 0); ctx.lineTo(6, -9); ctx.lineTo(11, 0); ctx.lineTo(6, 9); ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0;
    // rastro de luz
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createLinearGradient(-46, 0, 22, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(1, hexA(cor, 0.9));
    ctx.strokeStyle = g; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(-48, 0); ctx.lineTo(20, 0); ctx.stroke();
  } else {
    ctx.globalCompositeOperation = 'lighter';
    // rastro
    const tr = ctx.createLinearGradient(-72, 0, 0, 0);
    tr.addColorStop(0, 'rgba(0,0,0,0)');
    tr.addColorStop(1, hexA(cor, 0.9));
    ctx.strokeStyle = tr; ctx.lineWidth = 11;
    ctx.shadowColor = cor; ctx.shadowBlur = 20;
    ctx.beginPath(); ctx.moveTo(-72, 0); ctx.lineTo(0, 0); ctx.stroke();
    // orbe
    const raio = 13;
    const g = ctx.createRadialGradient(0, 0, 1, 0, 0, raio * 1.7);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.4, cor);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, raio * 1.7, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = cor; ctx.lineWidth = 2.4;
    if (p.armaTipo === 'grimorio') {
      ctx.save();
      ctx.rotate(p.t * 16);
      ctx.strokeRect(-7, -7, 14, 14);
      ctx.restore();
    } else {
      ctx.beginPath(); ctx.arc(0, 0, raio * 0.9, 0, Math.PI * 2); ctx.stroke();
    }
  }
  ctx.restore();
}

// ---------- controles da partida ----------
function mostrarVS(mostrar) {
  const el = document.getElementById('vs');
  if (!el) return;
  if (mostrar) {
    el.classList.remove('oculto', 'animar');
    void el.offsetWidth;
    el.classList.add('animar');
  } else {
    el.classList.add('oculto');
  }
}

function pausar() {
  if (jogo.pausado) return;
  jogo.pausado = true;
  document.getElementById('pausa').classList.remove('oculto');
  controles.definirPausa(true);
}
function retomar() {
  if (!jogo.pausado) return;
  jogo.pausado = false;
  document.getElementById('pausa').classList.add('oculto');
  controles.definirPausa(false);
}
function alternarPausa() {
  if (jogo.pausado) retomar(); else pausar();
}

function forcarEspecial(side) {
  const s = normalizarLado(side);
  if (jogo.fase !== 'BATALHA' || !jogo.combate || jogo.combate.terminado) {
    hud.narrar('⚠️ O especial só pode ser forçado durante a luta!', 1800);
    return;
  }
  const lado = jogo.combate.lados[s];
  lado.especial = lado.especialMax;
  hud.atualizarEstado(estadoCombate());
  hud.narrar(`⚡ Especial ${s === 'campeao' ? 'do Campeão' : 'do Desafiante'} carregado!`, 1800);
}

function triggerGift(username = 'alguém', giftName = 'Rosa', count = 1) {
  const nome = String(username || 'alguém').replace(/^@/, '');
  const qtd = Math.max(1, Number(count) || 1);
  vfx.rosa();
  audio.rosa();
  hud.narrar(`🌹 @${nome} mandou ${qtd}x ${giftName}! +10 de especial!`, 2400);
  if (jogo.fase === 'BATALHA' && jogo.combate && !jogo.combate.terminado) {
    const lado = jogo.combate.lados.campeao;
    lado.especial = Math.min(lado.especialMax, lado.especial + 10);
    hud.atualizarEstado(estadoCombate());
  }
  arena.incentivar(0.25);
}

function reiniciarTorneio() {
  retomar();
  jogo.combate = null;
  jogo.vencedor = null;
  jogo.perdedor = null;
  jogo.hitstop = 0;
  jogo.cam.shake = 0;
  vfx.limpar();
  fila.itens.length = 0;
  jogo.campeao = criarValquiria();
  jogo.campeao.winStreak = 0;
  hud.definirLutadores(jogo.campeao, null);
  document.getElementById('vitoria').classList.add('oculto');
  mostrarVS(false);
  arena.modo = 'forja';
  arena.transicao = 1;
  iniciarForja();
  hud.narrar('🔄 Torneio reiniciado! A Valquíria do Crepúsculo volta ao trono.', 2600);
}

function limparRanking() {
  resetarRanking();
  controles.atualizarRanking(topRanking(5));
  hud.narrar('🧹 Ranking apagado!', 1800);
}

function atualizarVozes() {
  audio.definirVoz(estado.config.vozNome || '');
  controles.definirVozes(audio.listarVozes(), estado.config.vozNome || '');
}

function escolherVoz(id) {
  estado.config.vozNome = id || '';
  salvarConfig();
  audio.definirVoz(estado.config.vozNome);
  controles.definirVozes(audio.listarVozes(), estado.config.vozNome);
  audio.testarVoz();
}

function testarVoz() {
  audio.definirVoz(estado.config.vozNome || '');
  audio.testarVoz();
}

function alternarConfig(chave) {
  estado.config[chave] = !estado.config[chave];
  salvarConfig();
  audio.sfxOn = !!estado.config.sfx;
  audio.vozOn = !!estado.config.voz;
  if (!audio.vozOn) audio.pararFala();
  controles.sincronizar(estado.config);
  if (chave === 'sfx' && audio.sfxOn) {
    audio.desbloquear();
    audio.tick();
  }
}

function alternarLimpo() {
  estado.config.limpo = !estado.config.limpo;
  salvarConfig();
  ui.classList.toggle('limpo', !!estado.config.limpo);
  controles.definirLimpo(!!estado.config.limpo);
}

function alternarPonte() {
  if (!window.ArenaAPI) return;
  const st = window.ArenaAPI.statusPonte();
  if (st.ativa) window.ArenaAPI.desconectarPonte();
  else window.ArenaAPI.conectarPonte();
}

const controles = new ControlsPanel({
  simularComentario: (nome, texto) => {
    adicionarNaFila(nome, { comando: texto });
  },
  simularRosa: (nome) => {
    triggerGift(nome, 'Rosa', 1);
    hud.narrar(`🌹 @${nome} mandou uma Rosa!`, 2000);
  },
  pularForja: () => {
    if (jogo.fase === 'FORJA') forja.pular();
    else hud.narrar('⚠️ A forja só pode ser pulada durante a FORJA DO LUTADOR.', 1800);
  },
  alternarPausa,
  forcarEspecial,
  resetarRanking: limparRanking,
  reiniciarTorneio,
  alternarConfig,
  escolherVoz,
  testarVoz,
  alternarLimpo,
  alternarPonte
});

// ---------- API pública / TikTok ----------
const api = {
  addToQueue: (username, avatarUrl, presetId) => adicionarNaFila(username, { avatarUrl, presetId }),
  triggerGift,
  skipForge: () => { if (jogo.fase === 'FORJA') forja.pular(); },
  triggerSpecial: (side) => forcarEspecial(side),
  pause: pausar,
  resume: retomar,
  resetTournament: reiniciarTorneio,
  getEstado: () => ({ fase: jogo.fase, campeao: jogo.campeao ? jogo.campeao.username : null, desafiante: jogo.desafiante ? jogo.desafiante.username : null, fila: fila.tamanho })
};

// ---------- loop ----------
let ultimoQuadro = performance.now();
function loop(agora) {
  const dtReal = Math.min(0.05, Math.max(0, (agora - ultimoQuadro) / 1000));
  ultimoQuadro = agora;
  if (!jogo.pausado) {
    let dt = dtReal;
    if (jogo.hitstop > 0) {
      jogo.hitstop -= dtReal;
      dt = 0;
    }
    atualizar(dt, dtReal);
  }
  renderizar();
  requestAnimationFrame(loop);
}

async function carregarManifest() {
  try {
    const resp = await fetch('assets/manifest.json', { cache: 'no-store' });
    if (!resp.ok) return {};
    const json = await resp.json();
    return json && typeof json === 'object' ? json : {};
  } catch (e) {
    return {};
  }
}

async function iniciar() {
  redimensionar();
  carregarEstado();
  audio.sfxOn = !!estado.config.sfx;
  audio.vozOn = !!estado.config.voz;
  atualizarVozes();
  if ('speechSynthesis' in window && typeof window.speechSynthesis.addEventListener === 'function') {
    window.speechSynthesis.addEventListener('voiceschanged', atualizarVozes);
  }

  hud.iniciar(chars);
  hud.vincularFila(fila);
  controles.sincronizar(estado.config);
  controles.definirLimpo(!!estado.config.limpo);
  ui.classList.toggle('limpo', !!estado.config.limpo);
  controles.atualizarRanking(topRanking(5));

  instalarPonte(api);
  if (window.ArenaAPI && typeof window.ArenaAPI.aoMudarStatusPonte === 'function') {
    window.ArenaAPI.aoMudarStatusPonte((texto, ativa) => {
      const t = String(texto || '');
      let rotulo;
      if (!ativa) rotulo = `⚪ ${t}`;
      else if (t.indexOf('conectada') === 0) rotulo = `🟢 ${t}`;
      else rotulo = `🟡 ${t}`;
      controles.definirStatusPonte(rotulo, ativa);
    });
  }

  const desbloquear = () => audio.desbloquear();
  window.addEventListener('pointerdown', desbloquear);
  window.addEventListener('keydown', desbloquear);
  window.addEventListener('touchstart', desbloquear, { passive: true });

  const manifest = await carregarManifest();
  chars.definirManifest(manifest);

  jogo.campeao = criarValquiria();
  jogo.campeao.winStreak = 0;
  hud.definirLutadores(jogo.campeao, null);

  arena.modo = 'forja';
  arena.transicao = 1;
  garantirFila(7);
  iniciarForja();

  ultimoQuadro = performance.now();
  requestAnimationFrame(loop);
}

iniciar();
