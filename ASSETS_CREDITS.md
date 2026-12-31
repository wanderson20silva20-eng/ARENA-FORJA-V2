# Créditos dos Assets

O jogo **ARENA FORJA V2** usa apenas arte procedural, gerada em tempo real no canvas
pelo compositor modular em `src/renderer/characterRenderer.js` e pelo cenário em
`src/renderer/arenaRenderer.js`.

- Nenhum sprite, imagem, fonte, som ou música de terceiros foi baixado ou incluído.
- Nenhum link externo (hotlink) é usado. Tudo roda localmente no repositório.
- Os efeitos sonoros são sintetizados com a Web Audio API em `src/core/audio.js`.
- A narração usa a Web Speech API do próprio navegador (pt-BR).
- As pastas `assets/characters/`, `assets/weapons/`, `assets/arena/`, `assets/vfx/`
  e `assets/ui/` ficam prontas para receber PNGs transparentes próprios (ou CC0).
  Ao adicionar qualquer arte de terceiros, registre aqui a origem e a licença.

## Como registrar artes futuras

1. Salve o PNG transparente na pasta correta dentro de `assets/`.
2. Abra `assets/manifest.json` e adicione o id do item apontando para o arquivo.
3. Se a arte não for de sua autoria, anote abaixo: nome, autor, origem (URL) e licença.

| Arquivo | Autor | Origem | Licença |
|---------|-------|--------|---------|
| (nenhum) | — | — | — |
