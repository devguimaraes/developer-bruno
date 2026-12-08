import { describe, expect, it } from "vitest";
import { GET } from "./[slug].md";

describe("GET /blog/[slug].md", () => {
  it("answers with the post body as Markdown", async () => {
    const context = {
      params: { slug: "meu-post" },
      props: {
        title: "Meu post",
        author: "Bruno Guimarães",
        date: "15 NOV 2025",
        body: "# Meu post\n\nTexto do post.",
      },
    } as unknown as Parameters<typeof GET>[0];

    const response = await GET(context);

    expect(response.headers.get("Content-Type")).toBe("text/markdown; charset=utf-8");
    expect(await response.text()).toBe(
      "# Meu post\n\nBruno Guimarães · 2025-11-15\nFonte: https://brunoguimaraes.dev/blog/meu-post\n\nTexto do post.\n"
    );
  });
});
