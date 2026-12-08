import { describe, expect, it } from "vitest";
import { aiLinks, claudeCodeCommand, postToMarkdown, postUrls, shareLinks } from "./share";

const post = {
  title: "Vercel + Lovable: o que vazou & como mitigar?",
  url: "https://brunoguimaraes.dev/blog/vercel-lovable",
};

describe("shareLinks", () => {
  it("builds the four share links with the title and url encoded", () => {
    expect(shareLinks(post)).toEqual({
      whatsapp:
        "https://wa.me/?text=Vercel%20%2B%20Lovable%3A%20o%20que%20vazou%20%26%20como%20mitigar%3F%20https%3A%2F%2Fbrunoguimaraes.dev%2Fblog%2Fvercel-lovable",
      x: "https://x.com/intent/post?text=Vercel%20%2B%20Lovable%3A%20o%20que%20vazou%20%26%20como%20mitigar%3F&url=https%3A%2F%2Fbrunoguimaraes.dev%2Fblog%2Fvercel-lovable",
      linkedin:
        "https://www.linkedin.com/sharing/share-offsite/?url=https%3A%2F%2Fbrunoguimaraes.dev%2Fblog%2Fvercel-lovable",
      reddit:
        "https://www.reddit.com/submit?url=https%3A%2F%2Fbrunoguimaraes.dev%2Fblog%2Fvercel-lovable&title=Vercel%20%2B%20Lovable%3A%20o%20que%20vazou%20%26%20como%20mitigar%3F",
    });
  });

  it("encodes accents as UTF-8 and never turns spaces into +", () => {
    const { x } = shareLinks({ title: "Segurança é ação", url: post.url });
    expect(x).toContain("text=Seguran%C3%A7a%20%C3%A9%20a%C3%A7%C3%A3o&");
  });
});

describe("postUrls", () => {
  it("points to the page and to its Markdown twin on the site domain", () => {
    expect(postUrls("vercel-lovable")).toEqual({
      page: "https://brunoguimaraes.dev/blog/vercel-lovable",
      markdown: "https://brunoguimaraes.dev/blog/vercel-lovable.md",
    });
  });
});

describe("aiLinks", () => {
  it("opens Claude and ChatGPT with the same request about the Markdown url", () => {
    const links = aiLinks("https://brunoguimaraes.dev/blog/vercel-lovable.md");
    const request =
      "Leia%20https%3A%2F%2Fbrunoguimaraes.dev%2Fblog%2Fvercel-lovable.md%20e%20me%20ajude%20a%20entender%20e%20aplicar%20o%20que%20ele%20explica.";
    expect(links).toEqual({
      claude: `https://claude.ai/new?q=${request}`,
      chatgpt: `https://chatgpt.com/?q=${request}`,
    });
  });
});

describe("claudeCodeCommand", () => {
  it("wraps the request in a claude call that reads the Markdown url", () => {
    expect(claudeCodeCommand("https://brunoguimaraes.dev/blog/vercel-lovable.md")).toBe(
      'claude "Leia https://brunoguimaraes.dev/blog/vercel-lovable.md e confira este projeto contra o que ele explica"'
    );
  });
});

describe("postToMarkdown", () => {
  const body = [
    "# Vercel + Lovable",
    "",
    "![Linha do tempo](/uploads/blog/linha.svg)",
    "",
    "Veja [o outro post](/blog/outro) e [a Vercel](https://vercel.com).",
  ].join("\n");

  it("puts title, author, date and canonical link before the body", () => {
    const markdown = postToMarkdown({
      title: "Vercel + Lovable",
      author: "Bruno Guimarães",
      date: "2026-04-22",
      url: "https://brunoguimaraes.dev/blog/vercel-lovable",
      body,
    });
    expect(markdown).toBe(
      [
        "# Vercel + Lovable",
        "",
        "Bruno Guimarães · 2026-04-22",
        "Fonte: https://brunoguimaraes.dev/blog/vercel-lovable",
        "",
        "![Linha do tempo](https://brunoguimaraes.dev/uploads/blog/linha.svg)",
        "",
        "Veja [o outro post](https://brunoguimaraes.dev/blog/outro) e [a Vercel](https://vercel.com).",
        "",
      ].join("\n")
    );
  });
});
