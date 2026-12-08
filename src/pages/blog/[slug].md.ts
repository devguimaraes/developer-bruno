import { getCollection } from "astro:content";
import type { APIRoute, GetStaticPaths } from "astro";
import { generateSlug, toISODate } from "@/lib/blog";
import type { BlogEntry } from "@/lib/blog/schema";
import { postToMarkdown, postUrls } from "@/lib/blog/share";

// Gêmeo em Markdown de cada post (#142): sai como /blog/<slug>.md no build estático.
// É o que o "Copiar como Markdown", o comando do Claude Code e o llms.txt apontam.

interface Props {
  title: string;
  author: string;
  date: string;
  body: string;
}

export const getStaticPaths = (async () => {
  const entries: BlogEntry[] = await getCollection("blog");
  return entries.map(entry => ({
    params: { slug: generateSlug(entry.id) },
    props: {
      title: entry.data.title,
      author: entry.data.author,
      date: entry.data.date,
      body: entry.body ?? "",
    } satisfies Props,
  }));
}) satisfies GetStaticPaths;

export const GET: APIRoute<Props, { slug: string }> = ({ params, props }) => {
  const markdown = postToMarkdown({
    title: props.title,
    author: props.author,
    date: toISODate(props.date),
    url: postUrls(params.slug).page,
    body: props.body,
  });
  return new Response(markdown, { headers: { "Content-Type": "text/markdown; charset=utf-8" } });
};
