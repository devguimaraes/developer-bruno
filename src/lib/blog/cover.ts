// Capa tipográfica (#142): post sem mídia ganha a palavra da categoria em Anybody 900 larga.

const ABBREVIATIONS: Record<string, string> = {
  arquitetura: "Arq",
  segurança: "Seg",
  performance: "Perf",
  typescript: "TS",
  javascript: "JS",
};

// Acima disso a palavra não cabe na miniatura de 112 px.
const MAX_LENGTH = 5;

export function coverWord(post: { coverWord?: string; tags: readonly string[] }): string {
  if (post.coverWord) return post.coverWord;
  const category = post.tags[0];
  if (!category) return "post";
  const short = ABBREVIATIONS[category.toLowerCase()];
  if (short) return short;
  return category.length > MAX_LENGTH ? category.slice(0, 3) : category;
}

export type CoverTone = "tinta" | "azul" | "nevoa";

const TONES: readonly CoverTone[] = ["tinta", "azul", "nevoa"];

/** Tom fixo por post, para a capa não mudar entre a lista e o post. */
export function coverTone(slug: string): CoverTone {
  let hash = 0;
  for (const char of slug) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return TONES[hash % TONES.length] ?? "tinta";
}
