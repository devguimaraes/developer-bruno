// Links de compartilhar e de levar o post para uma IA (#142). Só links comuns, sem script de terceiros.
// encodeURIComponent e não URLSearchParams: este troca espaço por "+", que o WhatsApp mostra literal.

import { siteConfig } from "@/config/site";

const encode = encodeURIComponent;

export interface ShareTarget {
  title: string;
  /** URL absoluta da página do post. */
  url: string;
}

export interface ShareLinks {
  whatsapp: string;
  x: string;
  linkedin: string;
  reddit: string;
}

export function shareLinks({ title, url }: ShareTarget): ShareLinks {
  return {
    whatsapp: `https://wa.me/?text=${encode(`${title} ${url}`)}`,
    x: `https://x.com/intent/post?text=${encode(title)}&url=${encode(url)}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encode(url)}`,
    reddit: `https://www.reddit.com/submit?url=${encode(url)}&title=${encode(title)}`,
  };
}

export function postUrls(slug: string): { page: string; markdown: string } {
  const page = `${siteConfig.domain}/blog/${slug}`;
  return { page, markdown: `${page}.md` };
}

// Os posts estão só em português, então o pedido também sai em pt nos dois idiomas da interface.
// Claude e ChatGPT não documentam o ?q=: se mudarem, o link abre uma conversa vazia.
export function aiLinks(markdownUrl: string): { claude: string; chatgpt: string } {
  const request = encode(`Leia ${markdownUrl} e me ajude a entender e aplicar o que ele explica.`);
  return {
    claude: `https://claude.ai/new?q=${request}`,
    chatgpt: `https://chatgpt.com/?q=${request}`,
  };
}

export function claudeCodeCommand(markdownUrl: string): string {
  return `claude "Leia ${markdownUrl} e confira este projeto contra o que ele explica"`;
}

export interface MarkdownPost {
  title: string;
  author: string;
  /** Data ISO (AAAA-MM-DD). */
  date: string;
  /** URL canônica da página. */
  url: string;
  /** Corpo do post como está no arquivo, sem o frontmatter. */
  body: string;
}

/** O post inteiro em Markdown, com links absolutos para fazer sentido fora do site. */
export function postToMarkdown({ title, author, date, url, body }: MarkdownPost): string {
  // O corpo repete o título como "# ...": o cabeçalho daqui já leva o título.
  const content = body
    .replace(/^\s*#\s[^\n]*\n+/, "")
    .replace(/\]\(\//g, `](${siteConfig.domain}/`)
    .trim();
  return `# ${title}\n\n${author} · ${date}\nFonte: ${url}\n\n${content}\n`;
}
