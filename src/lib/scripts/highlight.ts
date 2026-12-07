import {
  bundledLanguages,
  createHighlighter,
  type Highlighter,
  type ThemeRegistration,
} from "shiki";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";
import { type HighlightedLine, normalizeLineEndings } from "./schema";

/** Bit de itálico no FontStyle do Shiki (FontStyle.Italic === 1). */
const SHIKI_ITALIC_FLAG = 1;

/**
 * Tema sintático construído exclusivamente com tokens da Identidade Giro sobre `--tinta` (#0B0C1F):
 * papel (#F6F5F0), lima (#D2FF4D), névoa-azul (#D4D5FA) e névoa-tinta (#9A9CC0).
 */
const GIRO_TINTA_THEME: ThemeRegistration = {
  name: "giro-tinta",
  type: "dark",
  colors: {
    "editor.background": "#0b0c1f",
    "editor.foreground": "#f6f5f0",
  },
  tokenColors: [
    {
      scope: ["comment", "punctuation.definition.comment"],
      settings: { foreground: "#9a9cc0", fontStyle: "italic" },
    },
    {
      scope: [
        "keyword",
        "storage.type",
        "storage.modifier",
        "keyword.control",
        "keyword.operator.new",
        "keyword.operator.expression",
        "keyword.operator.logical",
      ],
      settings: { foreground: "#d2ff4d" },
    },
    {
      scope: ["string", "string.quoted", "string.template", "punctuation.definition.string"],
      settings: { foreground: "#d4d5fa" },
    },
    {
      scope: [
        "entity.name.function",
        "support.function",
        "meta.function-call",
        "entity.name.type",
        "entity.name.class",
        "support.class",
      ],
      settings: { foreground: "#f6f5f0", fontStyle: "bold" },
    },
    {
      scope: [
        "constant.numeric",
        "constant.language",
        "constant.character.escape",
        "support.constant",
      ],
      settings: { foreground: "#d2ff4d" },
    },
    {
      scope: ["variable", "variable.parameter", "variable.other", "support.variable"],
      settings: { foreground: "#f6f5f0" },
    },
    {
      scope: ["variable.other.property", "entity.name.tag", "entity.other.attribute-name"],
      settings: { foreground: "#d4d5fa" },
    },
    {
      scope: ["punctuation", "keyword.operator"],
      settings: { foreground: "#9a9cc0" },
    },
  ],
};

let highlighterPromise: Promise<Highlighter> | null = null;

function getHighlighter(): Promise<Highlighter> {
  if (!highlighterPromise) {
    // Engine JS puro evita carregar Oniguruma WASM, funcionando igual no Astro build e no jsdom.
    highlighterPromise = createHighlighter({
      themes: [GIRO_TINTA_THEME],
      langs: [],
      engine: createJavaScriptRegexEngine(),
    });
  }
  return highlighterPromise;
}

/** Fallback linha a linha para linguagens fora da lista do Shiki. */
export function tokenizePlainCode(code: string): HighlightedLine[] {
  const normalized = normalizeLineEndings(code);
  if (normalized.length === 0) return [];
  return normalized.split("\n").map((line, index) => ({
    number: index + 1,
    tokens: line.length > 0 ? [{ offset: 0, text: line }] : [],
  }));
}

/**
 * Converte código em linhas de tokens realçados pelo Shiki em tempo de build.
 * Renderizado como JSX puro no componente, sem dangerouslySetInnerHTML.
 */
export async function highlightScriptCode(code: string, lang: string): Promise<HighlightedLine[]> {
  const normalized = normalizeLineEndings(code);
  if (normalized.length === 0) return [];

  const cleanLang = lang.trim().toLowerCase();
  if (!Object.hasOwn(bundledLanguages, cleanLang)) {
    return tokenizePlainCode(normalized);
  }

  const highlighter = await getHighlighter();
  const langKey = cleanLang as keyof typeof bundledLanguages;
  if (!highlighter.getLoadedLanguages().includes(cleanLang)) {
    await highlighter.loadLanguage(langKey);
  }

  const result = highlighter.codeToTokens(normalized, {
    lang: langKey,
    theme: "giro-tinta",
  });
  return result.tokens.map((line, index) => ({
    number: index + 1,
    tokens: line.map(token => ({
      offset: token.offset,
      text: token.content,
      color: token.color,
      italic: Boolean(token.fontStyle && (token.fontStyle & SHIKI_ITALIC_FLAG) !== 0),
    })),
  }));
}
