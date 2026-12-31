# ARENA FORJA V2

Jogo interativo **2.5D** em formato vertical **9:16** (540×960) para **TikTok LIVE** no celular.
Feito só com **HTML5 + CSS3 + JavaScript (ES Modules) + Canvas 2D**. Sem bundler, sem npm build,
sem API paga, sem aposta. Tudo em **pt-BR**.

- Link do jogo: `https://wanderson20silva20-eng.github.io/ARENA-FORJA-V2/` (GitHub Pages, branch `main`, pasta raiz).
- Campeã inicial: **Valquíria do Crepúsculo** (cabelo prateado, elmo com asas, olhos violeta, armadura escura/prata com fissuras violetas, espadas curvas *Lamento e Aurora Morta* e o especial **Eclipse das Almas**).

## Como o jogo funciona (ciclo automático)

```
FORJA DO LUTADOR -> VS (intro) -> CAMPOS DE BATALHA -> VITÓRIA -> próxima FORJA ...
```

1. **FORJA DO LUTADOR**: o desafiante entra na arena (revelação circular dourada) e a bigorna
   sorteia 7 etapas, uma por uma, com a grade iluminada desacelerando até travar com martelada:
   **RAÇA** (com ~30% de chance de **HÍBRIDO: 1ª RAÇA + 2ª RAÇA**) → **TAMANHO** → **ESTILO DE LUTA**
   → **PODER** → **ARMA** → **ARMADURA** → **GOLPE FINAL**. O boneco à direita da bigorna começa como
   silhueta sombria e ganha forma ao vivo. A tabela inferior compara **CAMPEÃO** e **FORJANDO**.
2. **VS**: medalhão dourado, zoom no Campeão, no Desafiante e plano aberto da arena.
3. **CAMPOS DE BATALHA**: combate automático de ~12 a 18 s com críticos, esquivas e uma barra
   **ESPECIAL**: ao encher, o lutador dispara o **Golpe Final** (Fênix colossal, Cura total, Raio,
   Chuva de lâminas, Dreno de vida, Parar o tempo, Explosão elemental, Fúria, Fortaleza ou Eclipse das Almas).
   Tem hitstop, screen shake, flash no alvo, números flutuantes e plateia reagindo.
4. **VITÓRIA**: o perdedor cai; o vencedor celebra com confetes dourados. A Valquíria mantém o trono
   e aumenta a sequência de vitórias, ou o desafiante vira o novo Campeão. Tudo fica salvo em `localStorage`.

## Como jogar no celular

1. Abra o link do GitHub Pages no navegador do celular (Chrome/Safari).
2. O jogo já começa sozinho: a fila tem bots de teste e a primeira forja roda na hora.
3. Para ver a luta completa, toque na tela uma vez (isso libera o som e a narração em voz).
4. A engrenagem ⚙ na lateral direita abre os **Controles do Streamer**.

## Controles do Streamer (engrenagem ⚙)

- Simular comentário **FILA** / **LUTAR** (nome digitado ou aleatório).
- Simular presente **🌹 Rosa** (chuva de pétalas + bônus de energia especial; não é aposta).
- **Pular Forja**, **Pausar/Retomar**, **Forçar Especial** (Campeão ou Desafiante).
- **Reiniciar Torneio** (trono volta para a Valquíria) e **Resetar Ranking**.
- Ligar/desligar **SFX** e **Narração em voz (pt-BR)**.
- **Limpar interface** (modo captura limpa para o LIVE): esconde HUD, forja e placas; a engrenagem fica.
- **Top 5 Ranking** salvo em `localStorage`.

## API para integração com TikTok LIVE

O arquivo `src/integration/tiktokBridge.js` expõe `window.ArenaAPI`:

```js
ArenaAPI.addToQueue('fulano', 'https://avatar.opcional', 'presetOpcional');
ArenaAPI.triggerGift('fulano', 'Rosa', 1);   // chuva de pétalas + energia especial
ArenaAPI.skipForge();
ArenaAPI.triggerSpecial('champion');          // 'champion' ou 'challenger'
ArenaAPI.pause();
ArenaAPI.resume();
ArenaAPI.resetTournament();
```

### Ponte local opcional (ws://localhost:8081)

A ponte com o `tiktok-live-connector` é **desligada por padrão** para nunca gerar erro no console
quando não existe servidor local. Para ligar, use o botão **🔌 Ligar ponte local (8081)** na gaveta
ou abra o jogo com `?bridge=1` na URL. Mensagens JSON esperadas:

```json
{ "type": "comment", "username": "fulano", "text": "FILA" }
{ "type": "gift", "username": "fulano", "giftName": "Rosa", "count": 1 }
```

Comentários contendo `FILA` ou `LUTAR` entram na fila; presentes disparam o efeito de pétalas.

## Estrutura do repositório

```
ARENA-FORJA-V2/
├── index.html
├── README.md
├── ASSETS_CREDITS.md
├── styles/ (main.css, hud.css, forge.css)
├── assets/ (manifest.json + characters/, weapons/, arena/, vfx/, ui/)
└── src/
    ├── main.js
    ├── data/ (catalog.js, presets.js, narration.js)
    ├── core/ (state.js, forge.js, combat.js, queue.js, audio.js)
    ├── renderer/ (arenaRenderer.js, characterRenderer.js, vfxRenderer.js)
    ├── ui/ (hudController.js, forgeController.js, controlsPanel.js)
    └── integration/ (tiktokBridge.js)
```

## Como trocar as artes (PNG transparente)

Todo lutador, arma, armadura, cenário e efeito é desenhado por código (compositor modular 2.5D),
então o jogo nunca fica sem arte. Para substituir por PNGs próprios (ou CC0):

1. Coloque o arquivo na pasta certa dentro de `assets/`:
   - `assets/characters/` — personagens (ex.: `valquiria.png` ou `goblin_demonio.png` para híbridos)
   - `assets/weapons/`, `assets/arena/`, `assets/vfx/`, `assets/ui/` — artes futuras
2. Abra `assets/manifest.json` e registre o **id do item** apontando para o arquivo:

```json
{
  "characters": {
    "valquiria": "assets/characters/valquiria.png",
    "goblin_demonio": "assets/characters/goblin_demonio.png"
  }
}
```

Os ids das raças estão em `src/data/catalog.js` (ex.: `humano`, `elfo`, `goblin`, `demonio`...).
Se o PNG faltar ou falhar, o compositor procedural volta a desenhar o personagem sozinho, sem erro.
Registre a origem e a licença de qualquer arte de terceiros em `ASSETS_CREDITS.md`.

## Idiomas e acessibilidade

- Interface, narração (Web Speech API `pt-BR`), comentários e documentação em **português do Brasil**.
- O jogo se adapta a qualquer tela vertical (ex.: 390×844, 412×915, 540×960) e fica centralizado no
  desktop com fundo escuro, sem rolagem acidental (`overflow: hidden`).

## Rodar localmente

```bash
# qualquer servidor estático na pasta raiz, por exemplo:
python3 -m http.server 8080
# abra http://localhost:8080
```

Não precisa de `npm install` nem build.

## Publicar no GitHub Pages

1. Envie a branch `main` para o repositório `ARENA-FORJA-V2`.
2. No GitHub: **Settings → Pages → Source: Deploy from a branch → Branch: main / (root)** → Save.
3. O link fica `https://<usuario>.github.io/ARENA-FORJA-V2/`.
