# Capas dos projetos: scripts

Scripts que geraram partes das capas em SVG da rodada 2 (issue #141). As capas foram desenhadas no canvas "Capas dos projetos" (privado, https://claude.ai/artifact/3VxRutSvMf3XP5DWrjGW9j, versão 22), e a saída destes scripts são os arquivos `.dc.html` de lá. Ficam aqui para não depender da sessão em que foram escritos.

Rodar sempre da raiz do repositório: os scripts usam `sharp` e `playwright` do `node_modules`.

## Arquivos

- `trace.mjs`: vetoriza a marca clara sobre fundo laranja (marching squares e Douglas-Peucker) e separa os contornos de cima (chave) dos de baixo (letreiro).
- `estudio-entre-logo.webp`: imagem do logo que o cliente mandou, entrada do `trace.mjs`.
- `estudio-entre-trace.json`: saída do `trace.mjs`, com os paths da chave e do letreiro (cerca de 7 KB).
- `entre.mjs`: monta o `CapaEntre.dc.html` com o letreiro vetorizado sobre a agenda.
- `globe.mjs`: monta o `CapaAtlas.dc.html`, com o globo pontilhado em projeção ortográfica, as rotas da Flórida e do Rio e a etiqueta do porto.
- `render-capa.mjs`: renderiza qualquer `.dc.html` de capa em PNG, nos três quadros e nas Janelas 1,7 e 1,0, para conferir sem abrir o canvas.

## Como rodar

```bash
node docs/handoff/capas/trace.mjs docs/handoff/capas/estudio-entre-logo.webp saida/trace.json 715
node docs/handoff/capas/entre.mjs docs/handoff/capas/estudio-entre-trace.json saida/CapaEntre.dc.html
node docs/handoff/capas/globe.mjs saida/land-110m.json saida/CapaAtlas.dc.html
node docs/handoff/capas/render-capa.mjs saida/CapaAtlas.dc.html saida/atlas.png
```

O globo precisa da terra do Natural Earth 110m, que não fica no repositório: https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/land-110m.json.

Em 7 de dezembro de 2026, rodando daqui, `trace.mjs`, `entre.mjs` e `globe.mjs` geraram arquivos idênticos aos publicados no canvas.

## O que não está aqui

As capas da Multi, do Movies e da Danila foram escritas à mão no canvas, sem script. As regras da série (área segura, três quadros, gesto, Giro e peles) estão na prancha "Vocabulário de peças" do canvas e resumidas na issue #141.
