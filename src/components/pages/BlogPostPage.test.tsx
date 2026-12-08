import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { setLocale } from "@/lib/i18n";
import type { BlogPost } from "@/types/blog";
import BlogPostPage from "./BlogPostPage";

const post: BlogPost = {
  id: "react-19",
  slug: "react-19-server-components",
  title: "React 19 e Server Components",
  date: "10 ABR 2026",
  readTime: "8 min",
  tags: ["React"],
  author: "Bruno Guimarães",
  excerpt: "Como o React 19 reduz o JavaScript enviado ao cliente.",
  content: "## Introdução\n\nTexto.\n\n## Fechamento\n\nFim.\n",
};

function box(top: number, height: number): DOMRect {
  return {
    x: 0,
    y: top,
    top,
    left: 0,
    right: 0,
    bottom: top + height,
    width: 0,
    height,
    toJSON() {
      return {};
    },
  } as DOMRect;
}

function mockLayout(article: { top: number; height: number }, headings: Record<string, number>) {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function mockRect(
    this: HTMLElement
  ) {
    if (this.hasAttribute("data-reading-root")) return box(article.top, article.height);
    const top = this.id ? headings[this.id] : undefined;
    if (top !== undefined) return box(top, 32);
    return box(0, 0);
  });
  Object.defineProperty(window, "innerHeight", { configurable: true, writable: true, value: 1000 });
}

function renderPost(children?: ReactNode, following: readonly BlogPost[] = []) {
  return render(
    <BlogPostPage post={post} following={following}>
      {children ?? (
        <>
          <h2 id="introducao">Introdução</h2>
          <p>Texto.</p>
          <h2 id="fechamento">Fechamento</h2>
        </>
      )}
    </BlogPostPage>
  );
}

function tocRail(container: HTMLElement) {
  const rail = container.querySelector<HTMLElement>(".post-rail");
  if (!rail) throw new Error("índice ao lado do texto não renderizou");
  return within(rail);
}

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  setLocale("pt");
  vi.restoreAllMocks();
  Object.defineProperty(window, "innerHeight", { configurable: true, writable: true, value: 768 });
});

describe("BlogPostPage — índice e progresso", () => {
  it("marca o heading que já passou da linha de leitura", () => {
    mockLayout({ top: 200, height: 4000 }, { introducao: 400, fechamento: 1200 });
    const { container } = renderPost();
    const toc = tocRail(container);

    expect(container.querySelector("article")).toHaveAttribute("data-reading-root");
    expect(container.querySelector("article")).toHaveAttribute("data-read-line", "0.7");
    expect(toc.getByRole("link", { name: "Introdução" })).toHaveAttribute("aria-current", "true");
    expect(toc.getByRole("link", { name: "Fechamento" })).not.toHaveAttribute("aria-current");
    expect(screen.getByText("13% lido")).toBeInTheDocument();
    // 8 min com 13% lido: ceil(8 × 0,87) = 7.
    expect(screen.getByText("7 min restantes")).toBeInTheDocument();
  });

  it("no fim do artigo o último item é o atual e o texto é o de concluído", () => {
    mockLayout({ top: 1000 * 0.7 - 2000, height: 2000 }, { introducao: 100, fechamento: 900 });
    const { container } = renderPost();
    const toc = tocRail(container);

    expect(toc.getByRole("link", { name: "Fechamento" })).toHaveAttribute("aria-current", "true");
    expect(toc.getByRole("link", { name: "Introdução" })).not.toHaveAttribute("aria-current");
    expect(screen.getByText("lido até o fim")).toBeInTheDocument();
    expect(screen.queryByText("100% lido")).not.toBeInTheDocument();
    expect(screen.queryByText(/min restantes/)).not.toBeInTheDocument();
  });

  it("no celular, o índice recolhido diz quantas seções o post tem", () => {
    renderPost();
    expect(screen.getByText("// neste post · 2 seções").tagName).toBe("SUMMARY");
  });
});

describe("BlogPostPage — idioma", () => {
  it("não mostra o aviso em português", () => {
    renderPost();
    expect(screen.queryByText("This post is in Portuguese.")).not.toBeInTheDocument();
  });

  it("em inglês, o aviso fica embaixo do título", () => {
    setLocale("en");
    renderPost();
    const title = screen.getByRole("heading", { level: 1, name: post.title });
    expect(title.nextElementSibling).toHaveTextContent("This post is in Portuguese.");
  });
});

describe("BlogPostPage — código", () => {
  it("mostra o rótulo da linguagem no bloco", () => {
    render(
      <BlogPostPage post={{ ...post, content: "Sem seções." }} following={[]}>
        <pre data-language="tsx">
          <code>const giro = true</code>
        </pre>
      </BlogPostPage>
    );

    expect(screen.getByText("// tsx")).toHaveClass("g-code__lang");
    expect(screen.getByRole("button", { name: "Copiar o código de tsx" })).toBeInTheDocument();
  });
});

describe("BlogPostPage — voltar e continuar lendo", () => {
  const later: BlogPost[] = [
    {
      ...post,
      id: "css",
      slug: "css-grid-moderno",
      title: "CSS Grid moderno",
      date: "01 ABR 2026",
    },
    {
      ...post,
      id: "ts",
      slug: "typescript-performance",
      title: "TypeScript na prática",
      date: "22 MAR 2026",
    },
    {
      ...post,
      id: "extra",
      slug: "extra",
      title: "Não deve aparecer",
      date: "01 MAR 2026",
    },
  ];

  it("mostra o fim do post e no máximo dois posts seguintes", () => {
    renderPost(undefined, later);

    expect(screen.getByRole("link", { name: "Blog" })).toHaveAttribute("href", "/blog");
    expect(screen.getByRole("link", { name: "Voltar para o blog" })).toHaveAttribute(
      "href",
      "/blog"
    );
    expect(screen.getByText("// fim do post")).toBeInTheDocument();
    expect(screen.getByText("// continue lendo")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /CSS Grid moderno/ })).toHaveAttribute(
      "href",
      "/blog/css-grid-moderno"
    );
    expect(screen.getByRole("link", { name: /TypeScript na prática/ })).toHaveAttribute(
      "href",
      "/blog/typescript-performance"
    );
    expect(screen.queryByRole("link", { name: /Não deve aparecer/ })).not.toBeInTheDocument();
  });

  it("sem posts seguintes, não inventa a lista", () => {
    renderPost();
    expect(screen.getByText("// fim do post")).toBeInTheDocument();
    expect(screen.queryByText("// continue lendo")).not.toBeInTheDocument();
  });
});

describe("BlogPostPage — hero", () => {
  it("mostra a capa com a legenda em pílula", () => {
    render(
      <BlogPostPage
        post={{
          ...post,
          image: {
            type: "image",
            src: "/uploads/blog/capa.svg",
            alt: "Linha do tempo",
            caption: "Linha do tempo de abril",
          },
        }}
      />
    );

    expect(screen.getByRole("img", { name: "Linha do tempo" })).toHaveAttribute(
      "fetchpriority",
      "high"
    );
    expect(screen.getByText("Linha do tempo de abril").tagName).toBe("FIGCAPTION");
  });

  it("sem capa, a capa tipográfica ocupa o lugar", () => {
    const { container } = renderPost();
    const cover = container.querySelector(".post-hero__cover .b-cover");
    expect(cover).toHaveAttribute("data-type", "type");
    expect(container.querySelector(".post-hero__caption")).toBeNull();
  });
});

describe("BlogPostPage — em 30 segundos", () => {
  it("aparece no começo do texto quando o post tem resumo", () => {
    const { container } = render(
      <BlogPostPage post={{ ...post, summary: ["Primeiro ponto.", "Segundo ponto."] }}>
        <p>Corpo.</p>
      </BlogPostPage>
    );

    const box = screen.getByRole("complementary", { name: "// em 30 segundos" });
    expect(
      within(box)
        .getAllByRole("listitem")
        .map(item => item.textContent)
    ).toEqual(["Primeiro ponto.", "Segundo ponto."]);
    expect(container.querySelector("article")?.firstElementChild).toBe(box);
  });

  it("não aparece sem resumo", () => {
    renderPost();
    expect(screen.queryByText("// em 30 segundos")).not.toBeInTheDocument();
  });
});

describe("BlogPostPage — tamanho do texto", () => {
  function bodySize(container: HTMLElement): string | undefined {
    return container.querySelector<HTMLElement>("article")?.style.getPropertyValue("--post-fs");
  }

  it("sem escolha, deixa o padrão para o CSS", () => {
    const { container } = renderPost();
    expect(bodySize(container)).toBe("");
    expect(screen.getByText("19px")).toBeInTheDocument();
  });

  it("A+ e A− andam entre 17, 19 e 21 e param nas pontas", () => {
    const { container } = renderPost();
    const bigger = screen.getByRole("button", { name: "Aumentar o texto" });
    const smaller = screen.getByRole("button", { name: "Diminuir o texto" });

    fireEvent.click(bigger);
    expect(bodySize(container)).toBe("21px");
    expect(bigger).toBeDisabled();
    expect(window.localStorage.getItem("post-text-size")).toBe("21");

    fireEvent.click(smaller);
    fireEvent.click(smaller);
    expect(bodySize(container)).toBe("17px");
    expect(smaller).toBeDisabled();
    expect(bigger).toBeEnabled();
    expect(screen.getByText("17px")).toBeInTheDocument();
  });

  it("volta com o tamanho guardado e ignora valor fora da escala", () => {
    window.localStorage.setItem("post-text-size", "21");
    const first = renderPost();
    expect(bodySize(first.container)).toBe("21px");
    first.unmount();

    window.localStorage.setItem("post-text-size", "40");
    const second = renderPost();
    expect(bodySize(second.container)).toBe("");
  });

  it("storage bloqueado não quebra a página", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("bloqueado");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("bloqueado");
    });
    const { container } = renderPost();

    fireEvent.click(screen.getByRole("button", { name: "Aumentar o texto" }));
    expect(bodySize(container)).toBe("21px");
  });
});
