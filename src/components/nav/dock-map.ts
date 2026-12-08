import type { TranslationKey } from "@/lib/i18n";
import { ABOUT_PATH, BLOG_PATH, SCRIPTS_PATH, routeSectionId } from "./sections";

export type DockTone = "light" | "dark";

export interface DockItem {
  id: "home" | "about" | "projects" | "blog";
  href: string;
  labelKey: TranslationKey;
  /** id do capítulo na home: na própria home o toque salta para ele em vez de trocar de página. */
  sectionId: string;
  /** Cor do disco que cobre o salto. É a superfície do destino. */
  cover: "azul" | "papel";
  /** Abre a página do href mesmo na home, em vez de saltar para o capítulo. */
  opensPage?: boolean;
}

/**
 * Os quatro destinos principais do trilho mobile, dois de cada lado do Giro central (que abre
 * o menu com Scripts, Contato, copiar e-mail e troca de idioma).
 */
export const DOCK_ITEMS: readonly DockItem[] = [
  {
    id: "home",
    href: "/",
    labelKey: "tabs.home",
    sectionId: "hero",
    cover: "azul",
  },
  {
    id: "about",
    href: ABOUT_PATH,
    labelKey: "menu.about",
    sectionId: "sobre",
    cover: "papel",
    opensPage: true,
  },
  {
    id: "projects",
    href: "/#projetos",
    labelKey: "tabs.projects",
    sectionId: "projetos",
    cover: "papel",
  },
  {
    id: "blog",
    href: BLOG_PATH,
    labelKey: "menu.blog",
    sectionId: "blog",
    cover: "papel",
    opensPage: true,
  },
];

const HOME_ICON = 0;
const ABOUT_ICON = 1;
const PROJECTS_ICON = 2;
const BLOG_ICON = 3;

// Serviços acompanha Início e Processo acompanha Projetos; Contato e Fim ficam fora das 4 abas
// (Contato mora no sheet aberto pelo Giro central).
const CHAPTER_ICON: Readonly<Record<string, number | null>> = {
  hero: HOME_ICON,
  servicos: HOME_ICON,
  projetos: PROJECTS_ICON,
  processo: PROJECTS_ICON,
  sobre: ABOUT_ICON,
  blog: BLOG_ICON,
  contato: null,
  fim: null,
};

// Capítulos em que a página é de papel e o trilho vira tinta.
const DARK_CHAPTERS: ReadonlySet<string> = new Set(["servicos", "projetos", "blog"]);

/** Ícone do trilho para um capítulo da home, ou null se ele não tem ícone. Desconhecido cai em Início. */
export function chapterToDockIndex(chapterId: string): number | null {
  return chapterId in CHAPTER_ICON ? CHAPTER_ICON[chapterId] : HOME_ICON;
}

/** Ícone de uma rota fora da home, ou null se a rota não tem ícone próprio. */
export function routeToDockIndex(pathname: string): number | null {
  if (pathname.startsWith("/projetos")) return PROJECTS_ICON;
  if (pathname.startsWith(BLOG_PATH)) return BLOG_ICON;
  if (routeSectionId(pathname) === "sobre") return ABOUT_ICON;
  return null;
}

/** Ícone ativo: na home vale o capítulo em leitura, fora dela a rota. Null acende nenhum. */
export function dockIndexFor(pathname: string, chapterId: string | null): number | null {
  if (pathname === "/") return chapterToDockIndex(chapterId ?? "hero");
  return routeToDockIndex(pathname);
}

/** Tinta sobre as páginas de papel (serviços, projetos, blog, cases, sobre, scripts), papel sobre azul e tinta. */
export function dockToneFor(pathname: string, chapterId: string | null): DockTone {
  if (pathname === "/") {
    return chapterId !== null && DARK_CHAPTERS.has(chapterId) ? "dark" : "light";
  }
  return pathname.startsWith(BLOG_PATH) ||
    pathname.startsWith(SCRIPTS_PATH) ||
    routeToDockIndex(pathname) !== null
    ? "dark"
    : "light";
}

/** Limiares do auto-hide do trilho em páginas de artigo ([data-reading-root]). */
export const READING_TOP_SHOW_PX = 80;
export const READING_HIDE_DELTA_PX = 14;
export const READING_SHOW_DELTA_PX = 10;
export const READING_END_SHOW_PROGRESS = 96;

export interface ReadingHideInput {
  isReadingArticle: boolean;
  menuOpen: boolean;
  scrollY: number;
  /** Acumulado do deslocamento na direção atual (> 0 descendo, < 0 subindo). */
  accumulatedDelta: number;
  progress: number;
  currentlyHidden: boolean;
}

/**
 * Decide se o trilho mobile recolhe durante a leitura de um post do blog.
 * Sempre visível fora de artigos, com o menu aberto, no topo ou no fim da leitura.
 */
export function shouldHideDockForReading({
  isReadingArticle,
  menuOpen,
  scrollY,
  accumulatedDelta,
  progress,
  currentlyHidden,
}: ReadingHideInput): boolean {
  if (!isReadingArticle || menuOpen) return false;
  if (scrollY <= READING_TOP_SHOW_PX || progress >= READING_END_SHOW_PROGRESS) return false;
  if (accumulatedDelta >= READING_HIDE_DELTA_PX) return true;
  if (accumulatedDelta <= -READING_SHOW_DELTA_PX) return false;
  return currentlyHidden;
}
