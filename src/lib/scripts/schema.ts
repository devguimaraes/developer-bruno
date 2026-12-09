import { z } from "zod";

export const SCRIPT_OS_VALUES = ["linux", "macos", "windows"] as const;
export type ScriptOs = (typeof SCRIPT_OS_VALUES)[number];

export const localizedTextSchema = z.object({
  pt: z.string().min(1),
  en: z.string().min(1),
});

export type LocalizedText = z.infer<typeof localizedTextSchema>;

export function normalizeLocalized(value: string | LocalizedText): LocalizedText {
  return typeof value === "string" ? { pt: value, en: value } : value;
}

/** Links do meta.json viram href: só http e https. */
const httpUrlSchema = z.url({ protocol: /^https?$/ });

/** Aceita texto único ou por idioma no meta.json e entrega sempre `LocalizedText`. */
const textOrLocalizedSchema = z
  .union([z.string().min(1), localizedTextSchema])
  .transform(normalizeLocalized);

export const scriptNoteSchema = z.object({
  text: localizedTextSchema,
  linkLabel: localizedTextSchema.optional(),
  linkHref: httpUrlSchema.optional(),
});

export type ScriptNote = z.infer<typeof scriptNoteSchema>;

export const scriptUsageStepSchema = z.object({
  text: localizedTextSchema,
  code: z.string().min(1).optional(),
  linkLabel: textOrLocalizedSchema.optional(),
  linkHref: httpUrlSchema.optional(),
});

export type ScriptUsageStep = z.infer<typeof scriptUsageStepSchema>;

export const scriptVariantMetaSchema = z.object({
  /** Extensão exibida no seletor e no cabeçalho, ex.: ".ps1", ".ts", ".sh". */
  extension: z
    .string()
    .regex(/^\.[a-z0-9]+$/i, 'Extensão deve começar com ponto, ex.: ".ps1" ou ".ts"'),
  /** Nome do arquivo real na mesma pasta do meta.json. */
  file: z
    .string()
    .min(1)
    .refine(
      name => !name.includes("/") && !name.includes("\\") && !name.includes(".."),
      "O arquivo do script deve ficar na mesma pasta do meta.json"
    ),
  /** Linguagem usada no realce de sintaxe (Shiki), ex.: "powershell", "ts", "bash", "bat". */
  lang: z.string().min(1),
  /** Nome legível do ambiente/linguagem, ex.: "PowerShell", "TypeScript". */
  runtimeLabel: textOrLocalizedSchema,
  /** Requisitos curtos exibidos como badges, ex.: "PowerShell 5.1+", "Bun". */
  requirements: z.array(textOrLocalizedSchema).default([]),
  /** Sistemas operacionais suportados. */
  os: z.array(z.enum(SCRIPT_OS_VALUES)).min(1),
  /** Passos numerados do bloco "Como usar". */
  usageSteps: z.array(scriptUsageStepSchema).min(1),
});

export const scriptMetaSchema = z.object({
  /** Nome exibido no card e no título do detalhe, ex.: "limpeza-windows-11". */
  title: textOrLocalizedSchema,
  /** Descrição curta e direta do que o script faz. */
  summary: localizedTextSchema,
  /** Nota complementar opcional com link (ex.: artigo relacionado). */
  note: scriptNoteSchema.optional(),
  /** Repositório ou arquivo no GitHub, quando público. */
  githubUrl: httpUrlSchema.optional(),
  /** Data de publicação em ISO (AAAA-MM-DD), usada para ordenação. */
  publishedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use data ISO AAAA-MM-DD"),
  /** Ordem manual opcional (menor aparece primeiro; sem ela, vale publishedAt desc). */
  order: z.number().int().optional(),
  variants: z.array(scriptVariantMetaSchema).min(1),
});

export type ScriptMeta = z.infer<typeof scriptMetaSchema>;
export type ScriptVariantMeta = z.infer<typeof scriptVariantMetaSchema>;

export interface HighlightedToken {
  offset: number;
  text: string;
  color?: string;
  italic?: boolean;
}

export interface HighlightedLine {
  number: number;
  tokens: HighlightedToken[];
}

export interface ScriptVariant {
  extension: string;
  file: string;
  lang: string;
  runtimeLabel: LocalizedText;
  requirements: LocalizedText[];
  os: ScriptOs[];
  usageSteps: ScriptUsageStep[];
  /** URL do arquivo estático servido por `src/pages/scripts/[slug]/[file].ts`. */
  fileHref: string;
  code: string;
  highlightedLines: HighlightedLine[];
  sizeBytes: number;
  sizeLabel: string;
  lineCount: number;
}

export interface ScriptEntry {
  slug: string;
  title: LocalizedText;
  summary: LocalizedText;
  note?: ScriptNote;
  githubUrl?: string;
  publishedAt: string;
  order?: number;
  variants: ScriptVariant[];
}

/** Variante sem o código: o que vai serializado nas props da island do detalhe. */
export type ScriptDetailVariant = Omit<ScriptVariant, "code" | "highlightedLines">;

export interface ScriptDetail extends Omit<ScriptEntry, "variants"> {
  variants: ScriptDetailVariant[];
}

export interface ScriptListVariant {
  extension: string;
  file: string;
  fileHref: string;
  requirements: LocalizedText[];
  os: ScriptOs[];
  sizeLabel: string;
}

export interface ScriptListItem {
  slug: string;
  title: LocalizedText;
  summary: LocalizedText;
  note?: ScriptNote;
  githubUrl?: string;
  variants: ScriptListVariant[];
}

export function normalizeLineEndings(code: string): string {
  return code.replace(/\r\n/g, "\n").replace(/\n$/, "");
}

export function toScriptListItem(entry: ScriptEntry): ScriptListItem {
  return {
    slug: entry.slug,
    title: entry.title,
    summary: entry.summary,
    note: entry.note,
    githubUrl: entry.githubUrl,
    variants: entry.variants.map(variant => ({
      extension: variant.extension,
      file: variant.file,
      requirements: variant.requirements,
      fileHref: variant.fileHref,
      os: variant.os,
      sizeLabel: variant.sizeLabel,
    })),
  };
}

export function formatScriptSize(bytes: number): string {
  if (bytes < 1024) return "< 1 KB";
  const kb = Math.round(bytes / 1024);
  return `~${Math.max(1, kb)} KB`;
}
