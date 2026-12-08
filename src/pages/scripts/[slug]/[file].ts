import type { APIRoute, GetStaticPaths, InferGetStaticPropsType } from "astro";
import { loadScripts } from "@/lib/scripts/loader";

/** Cada variante vira um arquivo estático em /scripts/<slug>/<arquivo>, para baixar e copiar. */
export const getStaticPaths = (async () => {
  const scripts = await loadScripts();
  return scripts.flatMap(script =>
    script.variants.map(variant => ({
      params: { slug: script.slug, file: variant.file },
      props: { code: variant.code },
    }))
  );
}) satisfies GetStaticPaths;

type Props = InferGetStaticPropsType<typeof getStaticPaths>;

export const GET: APIRoute<Props> = ({ props }) =>
  new Response(props.code, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
