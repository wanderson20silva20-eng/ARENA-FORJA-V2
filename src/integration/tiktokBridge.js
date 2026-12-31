// Integração TikTok LIVE: expõe window.ArenaAPI e uma ponte opcional para ws://localhost:8081
// (compatível com tiktok-live-connector). A ponte só conecta quando o streamer liga pelo painel
// ou abre o jogo com ?bridge=1, para nunca gerar erro no console quando estiver offline.

const URL_PONTE = 'ws://localhost:8081';

export function instalarPonte(api) {
  let ws = null;
  let ativa = false;
  let timerReconexao = null;
  let statusCb = null;

  const notificar = (texto) => {
    if (typeof statusCb === 'function') {
      try { statusCb(texto, ativa); } catch (e) { /* silencioso */ }
    }
  };

  const tratarMensagem = (dados) => {
    if (!dados || typeof dados !== 'object') return;
    const tipo = dados.type || dados.tipo;
    const username = dados.username || dados.user || dados.apelido || dados.nickname || '';
    const texto = dados.text || dados.comment || dados.comentario || dados.mensagem || '';
    if (tipo === 'comment' || tipo === 'chat' || tipo === 'comentario') {
      const cmd = String(texto).toUpperCase();
      if (username && (cmd.includes('FILA') || cmd.includes('LUTAR'))) {
        api.addToQueue(username, dados.avatarUrl || dados.avatar || null);
      }
    } else if (tipo === 'gift' || tipo === 'presente') {
      if (username) {
        api.triggerGift(username, dados.giftName || dados.presente || 'Rosa', dados.count || dados.repetir || 1);
      }
    }
  };

  const conectar = () => {
    if (ativa) return;
    ativa = true;
    notificar('aguardando ponte em ' + URL_PONTE);
    abrirSocket();
  };

  const abrirSocket = () => {
    if (!ativa) return;
    try {
      if (typeof WebSocket === 'undefined') {
        ativa = false;
        notificar('WebSocket indisponível neste navegador');
        return;
      }
      ws = new WebSocket(URL_PONTE);
      ws.onopen = () => { notificar('conectada em ' + URL_PONTE); };
      ws.onmessage = (ev) => {
        try {
          let dados = ev.data;
          if (typeof dados === 'string') {
            try { dados = JSON.parse(dados); } catch (e) { dados = null; }
          }
          tratarMensagem(dados);
        } catch (e) { /* silencioso */ }
      };
      ws.onerror = () => { /* silencioso de propósito */ };
      ws.onclose = () => {
        ws = null;
        if (!ativa) return;
        notificar('desconectada. Tentando de novo...');
        clearTimeout(timerReconexao);
        timerReconexao = setTimeout(abrirSocket, 8000);
      };
    } catch (e) {
      ativa = false;
      notificar('falha ao conectar');
    }
  };

  const desconectar = () => {
    ativa = false;
    clearTimeout(timerReconexao);
    if (ws) {
      try {
        ws.onclose = null;
        ws.onerror = null;
        ws.onmessage = null;
        ws.close();
      } catch (e) { /* silencioso */ }
      ws = null;
    }
    notificar('ponte desligada');
  };

  window.ArenaAPI = {
    addToQueue: (username, avatarUrl, presetId) => api.addToQueue(username, avatarUrl, presetId),
    triggerGift: (username, giftName = 'Rosa', count = 1) => api.triggerGift(username, giftName, count),
    skipForge: () => api.skipForge(),
    triggerSpecial: (side) => api.triggerSpecial(side),
    pause: () => api.pause(),
    resume: () => api.resume(),
    resetTournament: () => api.resetTournament(),
    // Extras da ponte local
    conectarPonte: conectar,
    desconectarPonte: desconectar,
    statusPonte: () => ({ ativa, conectada: !!(ws && ws.readyState === 1) }),
    aoMudarStatusPonte: (fn) => { statusCb = fn; if (fn) fn(ativa ? 'ponte ligada' : 'ponte desligada', ativa); }
  };

  // Conexão automática opcional via ?bridge=1 na URL
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('bridge') === '1') conectar();
  } catch (e) { /* silencioso */ }

  return window.ArenaAPI;
}
