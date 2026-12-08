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
- `text-paths.mjs`: converte em contorno os textos com fonte do cliente (Montserrat e Great Vibes no Movies, Space Grotesk e DM Serif Display no Entre), para a home não carregar essas fontes. Usa `opentype.js` 1.3.4, instalado fora do projeto, e os TTF estáticos do Google Fonts.
- `scene-files.mjs`: monta as camadas paradas `public/capas/{entre,atlas,movies}-cena.svg` a partir dos arquivos do canvas e da saída do `text-paths.mjs`. Essas camadas não têm `<text>`, porque dentro de `<image>` o SVG não enxerga as fontes da página.

## No site

A capa é `ProjectCover` (`src/components/projects/covers/`): a cena de cada case fica em `scenes.tsx`, os textos em pt e en em `copy.ts`, e os valores dos três quadros em `src/styles/giro-capas.css`, lidos pelo `data-frame` do `<svg>`. O gesto toca uma vez quando a Janela fica ativa na home e ao abrir o case (depois da tela de carregamento). Com movimento reduzido, sempre quadro 3.

As imagens de compartilhamento (`public/capas/og-<slug>.webp`, 1200 × 630) saem de `scripts/export-cover-og.mjs`, com o site no ar. Rodar de novo quando uma capa mudar.

## Como rodar

```bash
node docs/handoff/capas/trace.mjs docs/handoff/capas/estudio-entre-logo.webp saida/trace.json 715
node docs/handoff/capas/entre.mjs docs/handoff/capas/estudio-entre-trace.json saida/CapaEntre.dc.html
node docs/handoff/capas/globe.mjs saida/land-110m.json saida/CapaAtlas.dc.html
node docs/handoff/capas/render-capa.mjs saida/CapaAtlas.dc.html saida/atlas.png
node docs/handoff/capas/text-paths.mjs pasta-das-fontes saida/text-paths.json
node docs/handoff/capas/scene-files.mjs pasta-project-do-canvas saida/text-paths.json public/capas
node scripts/export-cover-og.mjs
```

O globo precisa da terra do Natural Earth 110m, que não fica no repositório: https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/land-110m.json.

Em 7 de dezembro de 2026, rodando daqui, `trace.mjs`, `entre.mjs` e `globe.mjs` geraram arquivos idênticos aos publicados no canvas.

## O que não está aqui

As capas da Multi, do Movies e da Danila foram escritas à mão no canvas, sem script. As regras da série (área segura, três quadros, gesto, Giro e peles) estão na prancha "Vocabulário de peças" do canvas e resumidas na issue #141.
