import { RACAS, TAMANHOS, ESTILOS, PODERES, ARMAS, ARMADURAS, GOLPES } from './data/catalog.js';
import { criarPersonagem } from './core/forge.js';
import { CharacterRenderer } from './renderer/characterRenderer.js?v=16';

const cr = new CharacterRenderer();
const canvas = document.getElementById('preview');
const ctx = canvas.getContext('2d');

function preencher(select, lista, incluirNenhum = false) {
  select.innerHTML = '';
  if (incluirNenhum) {
    const o = document.createElement('option');
    o.value = '';
    o.textContent = '— nenhum (raça pura) —';
    select.appendChild(o);
  }
  lista.forEach((item) => {
    const o = document.createElement('option');
    o.value = item.id;
    o.textContent = item.nome || item.id;
    select.appendChild(o);
  });
}

preencher(document.getElementById('raca1'), RACAS);
preencher(document.getElementById('raca2'), RACAS, true);
preencher(document.getElementById('tamanho'), TAMANHOS);
preencher(document.getElementById('estilo'), ESTILOS);
preencher(document.getElementById('poder'), PODERES);
preencher(document.getElementById('arma'), ARMAS);
preencher(document.getElementById('armadura'), ARMADURAS);
preencher(document.getElementById('golpe'), GOLPES);

function coletar() {
  return criarPersonagem({
    username: document.getElementById('username').value.trim() || 'personagem',
    nome: document.getElementById('nome').value.trim() || 'Personagem',
    raca1Id: document.getElementById('raca1').value,
    raca2Id: document.getElementById('raca2').value || null,
    tamanhoId: document.getElementById('tamanho').value,
    estiloId: document.getElementById('estilo').value,
    poderId: document.getElementById('poder').value,
    armaId: document.getElementById('arma').value,
    armaduraId: document.getElementById('armadura').value,
    golpeId: document.getElementById('golpe').value
  });
}

function atualizarStats(p) {
  document.getElementById('stats').innerHTML =
    `HP ${p.hpMax} · ATK ${p.atk} · DEF ${p.def} · VEL ${p.vel}<br>Poder total ${p.poderTotal}<br>` +
    `Raça: ${p.raca2 ? p.raca1.nome + ' + ' + p.raca2.nome : p.raca1.nome}`;
}

let t = 0;
function loop() {
  t += 0.016;
  const p = coletar();
  atualizarStats(p);
  const w = canvas.width, h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  cr.draw(ctx, p, w / 2, h - 40, 230, { t, seed: 1, andando: false, ataque: 0 });
  requestAnimationFrame(loop);
}
loop();

document.querySelectorAll('select,input').forEach((el) => el.addEventListener('change', () => {}));

function baixar(obj, nome) {
  const blob = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nome + '.json';
  a.click();
  URL.revokeObjectURL(url);
}

document.getElementById('btnExportar').addEventListener('click', () => {
  const p = coletar();
  // Exporta apenas ids para ser portável.
  const cfg = {
    username: p.username,
    nome: p.nome,
    raca1Id: p.raca1.id,
    raca2Id: p.raca2 ? p.raca2.id : null,
    tamanhoId: p.tamanho.id,
    estiloId: p.estilo.id,
    poderId: p.poder.id,
    armaId: p.arma.id,
    armaduraId: p.armadura.id,
    golpeId: p.golpe.id
  };
  baixar(cfg, p.username);
});

document.getElementById('btnSalvar').addEventListener('click', () => {
  const p = coletar();
  const cfg = {
    username: p.username,
    nome: p.nome,
    raca1Id: p.raca1.id,
    raca2Id: p.raca2 ? p.raca2.id : null,
    tamanhoId: p.tamanho.id,
    estiloId: p.estilo.id,
    poderId: p.poder.id,
    armaId: p.arma.id,
    armaduraId: p.armadura.id,
    golpeId: p.golpe.id
  };
  const lista = JSON.parse(localStorage.getItem('personagens_salvos') || '[]');
  const idx = lista.findIndex((x) => x.username === cfg.username);
  if (idx >= 0) lista[idx] = cfg; else lista.push(cfg);
  localStorage.setItem('personagens_salvos', JSON.stringify(lista));
  renderLista();
});

document.getElementById('imp').addEventListener('change', (e) => {
  const f = e.target.files[0];
  if (!f) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      const cfg = JSON.parse(r.result);
      document.getElementById('username').value = cfg.username || '';
      document.getElementById('nome').value = cfg.nome || '';
      document.getElementById('raca1').value = cfg.raca1Id || RACAS[0].id;
      document.getElementById('raca2').value = cfg.raca2Id || '';
      document.getElementById('tamanho').value = cfg.tamanhoId || TAMANHOS[0].id;
      document.getElementById('estilo').value = cfg.estiloId || ESTILOS[0].id;
      document.getElementById('poder').value = cfg.poderId || PODERES[0].id;
      document.getElementById('arma').value = cfg.armaId || ARMAS[0].id;
      document.getElementById('armadura').value = cfg.armaduraId || ARMADURAS[0].id;
      document.getElementById('golpe').value = cfg.golpeId || GOLPES[0].id;
    } catch (err) { alert('JSON inválido'); }
  };
  r.readAsText(f);
});

function renderLista() {
  const lista = JSON.parse(localStorage.getItem('personagens_salvos') || '[]');
  const el = document.getElementById('lista');
  el.innerHTML = '';
  lista.forEach((cfg) => {
    const div = document.createElement('div');
    div.className = 'item';
    div.innerHTML = `<span>${cfg.nome} (${cfg.username})</span>`;
    const b = document.createElement('button');
    b.className = 'btn sec';
    b.textContent = 'Carregar';
    b.onclick = () => {
      document.getElementById('username').value = cfg.username;
      document.getElementById('nome').value = cfg.nome;
      document.getElementById('raca1').value = cfg.raca1Id;
      document.getElementById('raca2').value = cfg.raca2Id || '';
      document.getElementById('tamanho').value = cfg.tamanhoId;
      document.getElementById('estilo').value = cfg.estiloId;
      document.getElementById('poder').value = cfg.poderId;
      document.getElementById('arma').value = cfg.armaId;
      document.getElementById('armadura').value = cfg.armaduraId;
      document.getElementById('golpe').value = cfg.golpeId;
    };
    div.appendChild(b);
    el.appendChild(div);
  });
}
renderLista();

document.getElementById('btnLimpar').addEventListener('click', () => {
  localStorage.removeItem('personagens_salvos');
  renderLista();
});
