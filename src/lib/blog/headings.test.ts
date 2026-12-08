import { describe, expect, it } from "vitest";
import {
  articleHeadings,
  headingsFromMarkdown,
  rehypeHeadingIds,
  rehypePostContent,
} from "./headings";

const markdown = `# Título

## Introdução

Texto.

\`\`\`md
## Não conta
\`\`\`

### Detalhe do \`useState\`

## Introdução
`;

describe("headingsFromMarkdown", () => {
  it("lista só os h2, ignora fence e repete o slug", () => {
    expect(headingsFromMarkdown(markdown)).toEqual([
      { id: "introducao", title: "Introdução", level: 2 },
      { id: "introducao-2", title: "Introdução", level: 2 },
    ]);
  });

  it("usa o mesmo id que o HTML do heading", () => {
    const tree = {
      type: "root",
      children: [
        {
          type: "element",
          tagName: "h2",
          properties: {},
          children: [{ type: "text", value: "Introdução" }],
        },
        {
          type: "element",
          tagName: "h3",
          properties: {},
          children: [
            { type: "text", value: "Detalhe do " },
            {
              type: "element",
              tagName: "code",
              properties: {},
              children: [{ type: "text", value: "useState" }],
            },
          ],
        },
        {
          type: "element",
          tagName: "h2",
          properties: {},
          children: [{ type: "text", value: "Introdução" }],
        },
      ],
    };

    rehypeHeadingIds()(tree);

    const ids = articleHeadings(markdown).map(heading => heading.id);
    const htmlIds = tree.children.map(child => (child.properties as { id?: string }).id);
    expect(htmlIds).toEqual(ids);
  });
});

interface TestNode {
  type: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: TestNode[];
}

function element(tagName: string, children: TestNode[], properties = {}): TestNode {
  return { type: "element", tagName, properties, children };
}

const text = (value: string): TestNode => ({ type: "text", value });

describe("rehypePostContent", () => {
  it("põe a âncora ao lado do h2, fora do heading, e deixa h3 e notas sem ela", () => {
    const tree = element("root", [
      element("h2", [text("Contexto rápido")]),
      element("h3", [text("Em 24 horas")]),
      element("section", [element("h2", [text("Fontes")], { id: "footnote-label" })], {
        dataFootnotes: true,
      }),
    ]);

    rehypePostContent()(tree);

    const [wrapper, h3, section] = tree.children ?? [];
    expect(wrapper?.tagName).toBe("div");
    expect(wrapper?.properties?.className).toEqual(["post-heading"]);
    const [heading, anchor] = wrapper?.children ?? [];
    expect(heading?.tagName).toBe("h2");
    expect(heading?.properties?.id).toBe("contexto-rapido");
    expect(heading?.children).toEqual([text("Contexto rápido")]);
    expect(anchor?.tagName).toBe("a");
    expect(anchor?.properties).toMatchObject({
      href: "#contexto-rapido",
      ariaLabel: "Link para esta seção",
    });
    expect(h3?.tagName).toBe("h3");
    expect(section?.children?.[0]?.tagName).toBe("h2");
  });
});
