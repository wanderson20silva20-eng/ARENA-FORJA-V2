// Loop principal, máquina de estados (FORJA -> INTRO_VS -> BATALHA -> VITÓRIA -> FORJA),
// câmera, resize/DPR e ligação entre lógica, render e interface.

import { criarValquiria, sortearNomeBot } from './data/presets.js';
import { frase } from './data/narration.js';
import {
  carregarEstado, estado, salvarConfig, registrarVitoria, registrarHistorico,
  topRanking, resetarRanking
} from './core/state.js';
import { criarSessao, montarLutador } from './core/forge.js';
import { Combate } from './core/combat.js';
import { Fila, corAvatar } from './core/queue.js';
import { audio } from './core/audio.js';
import { ArenaRenderer } from './renderer/arenaRenderer.js';
import { CharacterRenderer } from './renderer/characterRenderer.js';
import { VfxRenderer } from './renderer/vfxRenderer.js';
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
const ui = document.getElementById('ui');
const stage = document.getElementById('stage');

let dpr = 1;
function redimensionar() {
  dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(LARG * dpr);
  canvas.height = Math.round(ALT * dpr);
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

function criarAtor(x, y, dir) {
  return {
    x, y, dir, lunge: 0, lungeAlvo: 0, tilt: 0, tiltAlvo: 0, flash: 0,
    pose: 'idle', jump: 0, silhouette: 0, silhouetteAlvo: 0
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
  atores: { campeao: criarAtor(150, CHAO_BATALHA, 1), desafiante: criarAtor(390, CHAO_BATALHA, -1) }
};

function alturaDoLado(side) {
  const f = side === 'campeao' ? jogo.campeao : jogo.desafiante;
  return (f && f.tamanho && f.tamanho.px) || 160;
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
      a.silhouetteAlvo = Math.max(0, 0.88 * (1 - travados / 7));
      a.flash = 0.3;
    },
    onTravar: (estagioId, resultado) => {
      if (!jogo.sessao) return;
      jogo.desafiante = montarLutador(jogo.sessao);
      const travados = Object.keys(jogo.sessao.bloqueados).length;
      const a = jogo.atores.desafiante;
      a.silhouetteAlvo = Math.max(0, 0.88 * (1 - travados / 7));
      a.flash = 0.95;
      a.lungeAlvo = -10;
      arena.incentivar(0.35);
      vfx.faiscas(270, 552, '#ffb454', 16, 1);
      vfx.corte(270, 540, -0.3, '#ffe9a8', 0.85);
      vfx.impacto(270, 548, '#fff2b0', 0.7);
    },
    onFala: (texto) => { audio.falar(texto); },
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
  audio.falar(frase('fila'));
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
  vfx.limpar();
  arena.definirModo('forja');
  hud.ocultar();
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
    flash: 0, pose: 'idle', jump: 0, silhouette: 0, silhouetteAlvo: 0
  });
  Object.assign(jogo.atores.desafiante, {
    x: 456, y: CHAO_FORJA, dir: -1, lunge: 0, lungeAlvo: 0, tilt: 0, tiltAlvo: 0,
    flash: 0, pose: 'idle', jump: 0, silhouette: 0.95, silhouetteAlvo: 0.95
  });
  document.getElementById('hud').classList.remove('vitoria-on');
  forja.iniciar(jogo.sessao, jogo.campeao);
}

function iniciarIntroVS() {
  jogo.fase = 'INTRO_VS';
  jogo.tempoFase = 0;
  vfx.limpar();
  jogo.hitstop = 0;
  forja.esconder();
  arena.definirModo('batalha');
  hud.mostrar();
  hud.definirLutadores(jogo.campeao, jogo.desafiante);
  hud.atualizarFila();

  Object.assign(jogo.atores.campeao, {
    x: 150, y: CHAO_BATALHA, dir: 1, lunge: 0, lungeAlvo: 0, tilt: 0, tiltAlvo: 0,
    flash: 0.35, pose: 'idle', jump: 0, silhouette: 0, silhouetteAlvo: 0
  });
  Object.assign(jogo.atores.desafiante, {
    x: 390, y: CHAO_BATALHA, dir: -1, lunge: 0, lungeAlvo: 0, tilt: 0, tiltAlvo: 0,
    flash: 0.5, pose: 'idle', jump: 0, silhouette: 0, silhouetteAlvo: 0
  });

  mostrarVS(true);
  // Pilar de luz na entrada do desafiante
  vfx.especial('relampago', posAtor('campeao'), posAtor('desafiante'), '#fff2b0');
  vfx.faiscas(390, 520, '#ffd76a', 22, 1.1);

  const f = frase('vs');
  hud.narrar(`⚔️ ${f}`, 3000);
  audio.falar(f);
  audio.torcida(1);
  arena.incentivar(0.45);
}

function iniciarBatalha() {
  jogo.fase = 'BATALHA';
  jogo.tempoFase = 0;
  mostrarVS(false);
  vfx.limpar();
  jogo.cam.alvoZoom = 1;
  jogo.cam.alvoPanX = 0;
  jogo.cam.alvoPanY = 0;
  jogo.atores.campeao.pose = 'idle';
  jogo.atores.desafiante.pose = 'idle';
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
      atacante.lungeAlvo = alvo.x > atacante.x ? 34 : -34;
      atacante.tiltAlvo = alvo.x > atacante.x ? 0.08 : -0.08;
      if (Math.random() < 0.7) audio.corte();
      break;
    }
    case 'esquiva': {
      if (!alvo) break;
      const dir = alvo.x > (atacante ? atacante.x : 270) ? 1 : -1;
      alvo.lungeAlvo = -dir * 28;
      alvo.tiltAlvo = -dir * 0.12;
      vfx.numero(alvo.x, alvo.y - alturaDoLado(ev.alvo) - 16, 'Esquiva!', '#baf2ff', 26);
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
      if (c && al) c.lungeAlvo = al.x > c.x ? 30 : -30;
      jogo.cam.shake = Math.max(jogo.cam.shake, 7);
      arena.incentivar(0.5);
      hud.narrar(`${golpe.icone} ${golpe.nome}!`, 2200);
      audio.falar(frase('especial'));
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
  const h = alturaDoLado(ev.alvo);
  const dir = alvo.x >= atacante.x ? 1 : -1;
  const cx = alvo.x - dir * 10;
  const cy = alvo.y - h * (0.45 + Math.random() * 0.15);
  const cor = ev.critico ? '#ffd23f' : '#fff2b0';
  const ang = (dir > 0 ? -0.35 : Math.PI + 0.35) + (Math.random() - 0.5) * 1.1;

  alvo.flash = 1;
  alvo.tiltAlvo = dir * (ev.critico ? 0.24 : 0.15);
  alvo.lungeAlvo = dir * (ev.critico ? 20 : 12);
  atacante.lungeAlvo = dir * 22;
  atacante.tiltAlvo = dir * 0.09;

  vfx.corte(cx, cy, ang, cor, ev.critico ? 1.3 : 1);
  vfx.impacto(cx, cy, cor, ev.critico ? 1.3 : 0.9);
  vfx.numero(alvo.x + dir * 8, alvo.y - h - 18, `-${ev.dano}`, ev.critico ? '#ffd23f' : '#ffffff', ev.critico ? 46 : 34);

  if (ev.critico) {
    audio.critico();
    jogo.cam.shake = Math.max(jogo.cam.shake, 9);
    jogo.hitstop = Math.max(jogo.hitstop, 0.055);
  } else {
    audio.impacto();
    jogo.cam.shake = Math.max(jogo.cam.shake, 4);
  }
  arena.incentivar(ev.critico ? 0.55 : 0.28);
  hud.atualizarEstado(estadoCombate());
  if (ev.extra) return;
  if (Math.random() < 0.22) hud.narrar(frase('luta'), 1500);
}

function visualGolpeEspecial(ev) {
  const alvo = jogo.atores[ev.alvo];
  if (!alvo) return;
  const h = alturaDoLado(ev.alvo);
  const dir = alvo.x >= 270 ? 1 : -1;
  const cy = alvo.y - h * 0.55;
  alvo.flash = 1;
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
  av.pose = 'celebrar';
  av.tiltAlvo = 0;
  ap.pose = 'morta';
  ap.tiltAlvo = 0;
  ap.tilt = 0;

  const campeaoGanhou = venc === 'campeao';
  const nomeVenc = campeaoGanhou ? jogo.campeao : jogo.desafiante;
  jogo.cam.alvoZoom = 1.08;
  jogo.cam.alvoPanX = venc === 'campeao' ? 90 : -90;
  jogo.cam.alvoPanY = -30;
  document.getElementById('hud').classList.add('vitoria-on');

  vfx.confetes(av.x, av.y - 240);
  vfx.faiscas(av.x, av.y - 150, '#ffd76a', 28, 1.3);
  audio.vitoria();
  arena.incentivar(1.4);

  const textoNarr = frase(campeaoGanhou ? 'vitoriaCampeao' : 'vitoriaDesafiante');
  hud.narrar(textoNarr, 3900);
  audio.falar(textoNarr);

  const el = document.getElementById('vitoria');
  document.getElementById('vitoriaTitulo').textContent = campeaoGanhou ? '👑 CAMPEÃ VENCE!' : '👑 DESAFIANTE VENCE!';
  document.getElementById('vitoriaNome').textContent = `@${nomeVenc.username}`;
  if (campeaoGanhou) {
    const s = jogo.campeao.winStreak;
    document.getElementById('vitoriaSub').textContent = `${s} vitória${s > 1 ? 's' : ''} seguida${s > 1 ? 's' : ''} • ${jogo.campeao.poderTotal} de poder`;
  } else {
    document.getElementById('vitoriaSub').textContent = `O desafiante virou o herói! ${nomeVenc.poderTotal} de poder`;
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
    a.lunge += (a.lungeAlvo - a.lunge) * Math.min(1, dt * 12);
    a.lungeAlvo += (0 - a.lungeAlvo) * Math.min(1, dt * 4.2);
    a.tilt += (a.tiltAlvo - a.tilt) * Math.min(1, dt * 12);
    a.tiltAlvo += (0 - a.tiltAlvo) * Math.min(1, dt * 4.5);
    a.flash = Math.max(0, a.flash - dt * 5.5);
    a.silhouette += (a.silhouetteAlvo - a.silhouette) * Math.min(1, dt * 5);
    if (jogo.fase !== 'VITORIA') a.jump += (0 - a.jump) * Math.min(1, dt * 8);
  });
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
  if (jogo.fase === 'INTRO_VS') {
    const t = jogo.tempoFase;
    if (t < 0.72) { alvoZoom = 1.5; alvoPanX = 120; alvoPanY = -80; }
    else if (t < 1.46) { alvoZoom = 1.5; alvoPanX = -120; alvoPanY = -80; }
    else { alvoZoom = 1; alvoPanX = 0; alvoPanY = 0; }
  }
  cam.zoom += (alvoZoom - cam.zoom) * Math.min(1, dt * 6);
  cam.panX += (alvoPanX - cam.panX) * Math.min(1, dt * 6);
  cam.panY += (alvoPanY - cam.panY) * Math.min(1, dt * 6);
  cam.shake *= Math.max(0, 1 - dtReal * 9);

  atualizarAtores(dt);

  if (jogo.fase === 'FORJA') {
    forja.atualizar(dt);
  } else if (jogo.fase === 'INTRO_VS') {
    if (jogo.tempoFase > 1.7) mostrarVS(false);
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
    chars.draw(ctx, f, cx, a.y, hpx, {
      t: jogo.tempo,
      seed: i * 1.7 + 0.4,
      tilt: a.tilt,
      jump: a.jump,
      flash: a.flash,
      alpha: 1,
      silhouette: a.silhouette,
      pose: morta ? 'dead' : 'idle',
      // o perdedor cai para dentro da arena, ficando visível na câmera de vitória
      deadRot: morta ? (side === 'campeao' ? 1.4 : -1.4) : 1.4
    });
  });

  vfx.desenhar(ctx);
  arena.desenharFrente(ctx, { fase: jogo.fase });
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
