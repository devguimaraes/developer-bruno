import { getCollection } from "astro:content";
import type { APIRoute } from "astro";
import { siteConfig } from "@/config/site";
import { convertBrazilianDate, generateSlug } from "@/lib/blog";
import type { BlogEntry } from "@/lib/blog/schema";
import { postUrls } from "@/lib/blog/share";

// Índice para IA (llmstxt.org): cada post com resumo e link para a versão em Markdown (#142).
export const GET: APIRoute = async () => {
  const entries: BlogEntry[] = await getCollection("blog");
  const posts = [...entries].sort(
    (a, b) =>
      convertBrazilianDate(b.data.date).getTime() - convertBrazilianDate(a.data.date).getTime()
  );
  const lines = posts.map(
    entry =>
      `- [${entry.data.title}](${postUrls(generateSlug(entry.id)).markdown}): ${entry.data.excerpt}`
  );
  const body = [
    `# ${siteConfig.title}`,
    "",
    `> ${siteConfig.description}`,
    "",
    "## Blog",
    "",
    ...lines,
    "",
  ].join("\n");
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
