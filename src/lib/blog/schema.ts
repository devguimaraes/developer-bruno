import { z } from "astro/zod";

// "15 NOV 2025" (pt-BR) ou ISO. Mês errado quebraria a lista do blog, então falha no build.
const dateString = z
  .string()
  .regex(
    /^(\d{1,2} (JAN|FEV|MAR|ABR|MAI|JUN|JUL|AGO|SET|OUT|NOV|DEZ) \d{4}|\d{4}-\d{2}-\d{2})$/i,
    'Data no formato "DD MMM AAAA" (ex.: "15 NOV 2025") ou AAAA-MM-DD'
  );

// O Pages CMS grava `date: 2026-04-22` sem aspas, e o YAML lê isso como Date (meia-noite UTC).
const yamlDate = z.date().transform(date => date.toISOString().slice(0, 10));

// Capa do post (#142). GIF é servido como vídeo curto em loop, sem som: pesa bem menos.
export const coverSchema = z
  .object({
    type: z.enum(["image", "video", "gif"]),
    src: z.string(),
    /** Quadro mostrado antes do vídeo carregar. */
    poster: z.string().optional(),
    alt: z.string(),
    caption: z.string().optional(),
    credit: z.string().optional(),
    /** Ponto focal do recorte, em `object-position` (ex.: "left center"). */
    focus: z.string().optional(),
    /** Legendas em WebVTT. Obrigatórias no vídeo com som; o GIF é mudo. */
    captions: z.string().optional(),
    /** Versão em PNG ou JPG para og:image: rede social não lê SVG nem vídeo. 1200 × 630. */
    ogImage: z.string().optional(),
  })
  .refine(cover => cover.type !== "video" || cover.captions, {
    message: "Vídeo com som precisa de legendas (captions, arquivo .vtt)",
    path: ["captions"],
  });

// O Pages CMS antigo gravava só o caminho da imagem.
const legacyImage = z.string().transform(src => ({ type: "image" as const, src, alt: "" }));

export const blogSchema = z.object({
  title: z.string(),
  date: z.union([dateString, yamlDate]),
  readTime: z.string().optional(),
  tags: z.array(z.string()).default([]),
  author: z.string().default("Bruno Guimarães"),
  excerpt: z.string(),
  image: z.union([legacyImage, coverSchema]).optional(),
  /** "// em 30 segundos": até três tópicos no começo do post. */
  summary: z.array(z.string()).max(3).optional(),
  /** Palavra da capa tipográfica. Sem ela, sai da categoria (tags[0]). */
  coverWord: z.string().optional(),
  featured: z.boolean().default(false),
});

/** Entrada da coleção como os endpoints .ts a recebem: o tsc do app não vê os tipos gerados pelo Astro. */
export interface BlogEntry {
  id: string;
  body?: string;
  data: z.output<typeof blogSchema>;
}
