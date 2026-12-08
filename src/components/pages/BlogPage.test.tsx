import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { setLocale } from "@/lib/i18n";
import type { BlogPost } from "@/types/blog";
import BlogPage from "./BlogPage";

// Renderização pesada: com a suíte inteira em paralelo passa dos 5s padrão.
vi.setConfig({ testTimeout: 20_000 });

function makePost(overrides: Partial<BlogPost> & Pick<BlogPost, "slug" | "title">): BlogPost {
  return {
    id: overrides.slug,
    date: "22 ABR 2026",
    readTime: "8 min",
    tags: ["Frontend"],
    author: "Bruno Guimarães",
    excerpt: "Um resumo curto.",
    content: "",
    ...overrides,
  };
}

const posts: BlogPost[] = [
  makePost({
    slug: "design-system",
    title: "Design System Dark-First",
    tags: ["Frontend"],
    excerpt: "Construindo sistemas de design.",
  }),
  makePost({
    slug: "performance",
    title: "Performance Front-End 2026",
    tags: ["Performance"],
    excerpt: "Budget de JS e Core Web Vitals.",
  }),
  makePost({
    slug: "astro-islands",
    title: "Astro 5 + React Islands",
    tags: ["Arquitetura", "Frontend"],
    excerpt: "Arquitetura de ilhas reativas.",
  }),
];

describe("BlogPage", () => {
  afterEach(() => {
    setLocale("pt");
  });

  it("mostra rótulo, título, descrição e a linha com total e data do mais recente", () => {
    const { container } = render(<BlogPage initialPosts={posts} />);

    expect(container.querySelector(".blog-page")).toHaveClass("g-papel");
    expect(screen.getByText("// blog")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Blog" })).toBeInTheDocument();
    expect(
      screen.getByText("Artigos sobre programação, engenharia de software e tecnologia.")
    ).toBeInTheDocument();
    expect(screen.getByText("3 posts · atualizado em 22 abr 2026")).toBeInTheDocument();
  });

  it("sem featured, o primeiro post vira destaque e os três seguintes vão para últimas", () => {
    const five = Array.from({ length: 5 }, (_, index) =>
      makePost({ slug: `p-${index}`, title: `Post ${index}`, tags: ["Notas"] })
    );
    render(<BlogPage initialPosts={five} />);

    const feature = screen.getByRole("region", { name: "Destaque" });
    expect(within(feature).getByRole("heading", { level: 2, name: "Post 0" })).toBeInTheDocument();
    expect(within(feature).getAllByText(/em destaque/).length).toBeGreaterThan(0);
    expect(within(feature).getByText("Bruno Guimarães")).toBeInTheDocument();

    const latest = screen.getByRole("complementary");
    expect(within(latest).getByText("// últimas")).toBeInTheDocument();
    expect(within(latest).getAllByRole("heading", { level: 3 })).toHaveLength(3);
    expect(within(latest).getByRole("link", { name: "Post 3" })).toHaveAttribute(
      "href",
      "/blog/p-3"
    );

    const more = screen.getByRole("region", { name: "// mais posts" });
    expect(within(more).getAllByRole("heading", { level: 3 })).toHaveLength(1);
    expect(within(more).getByRole("link", { name: "Post 4" })).toBeInTheDocument();
  });

  it("o post com featured vira destaque mesmo fora da primeira posição", () => {
    render(
      <BlogPage
        initialPosts={[
          makePost({ slug: "a", title: "Post A" }),
          makePost({ slug: "b", title: "Post B", featured: true }),
        ]}
      />
    );

    const feature = screen.getByRole("region", { name: "Destaque" });
    expect(within(feature).getByRole("heading", { level: 2, name: "Post B" })).toBeInTheDocument();
    expect(
      within(screen.getByRole("complementary")).getByRole("link", { name: "Post A" })
    ).toBeInTheDocument();
  });

  it("cada post tem um único link, o do título, e a capa não repete o link", () => {
    render(<BlogPage initialPosts={posts} />);

    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(posts.length);
    expect(screen.getAllByRole("link", { name: /Design System Dark-First/ })).toHaveLength(1);
    expect(screen.getByRole("link", { name: /Design System Dark-First/ })).toHaveAttribute(
      "href",
      "/blog/design-system"
    );
  });

  it("escolher uma categoria esconde destaque e últimas e lista os filtrados em mais posts", () => {
    render(<BlogPage initialPosts={posts} />);

    expect(screen.getByRole("button", { name: "Todos" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("region", { name: "Destaque" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Frontend" }));

    expect(screen.getByRole("button", { name: "Frontend" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(screen.getByRole("button", { name: "Todos" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.queryByRole("region", { name: "Destaque" })).not.toBeInTheDocument();
    expect(screen.queryByRole("complementary")).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 2 })).not.toBeInTheDocument();
    const more = screen.getByRole("region", { name: "// mais posts" });
    expect(
      within(more).getByRole("link", { name: /Design System Dark-First/ })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /Performance Front-End 2026/ })
    ).not.toBeInTheDocument();
    expect(screen.queryByText("Nenhum post nessa categoria ainda.")).not.toBeInTheDocument();
  });

  it("categoria sem posts mostra a frase vazia e Ver todos devolve a lista", () => {
    const front = makePost({ slug: "front", title: "Post de front", tags: ["Frontend"] });
    const back = makePost({ slug: "back", title: "Post de back", tags: ["Backend"] });
    const { container, rerender } = render(<BlogPage initialPosts={[front, back]} />);

    fireEvent.click(screen.getByRole("button", { name: "Backend" }));
    // A categoria continua selecionada quando os posts deixam de pertencer a ela.
    rerender(<BlogPage initialPosts={[front, { ...back, tags: ["Frontend"] }]} />);

    expect(screen.getByRole("status")).toHaveTextContent("Nenhum post nessa categoria ainda.");
    expect(container.querySelector('[data-state="empty"]')).toHaveStyle({ fontSize: "72px" });
    expect(screen.queryByRole("link", { name: /Post de front/ })).not.toBeInTheDocument();
    expect(screen.queryByText(/você viu os/)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Ver todos" }));

    expect(screen.getByRole("link", { name: /Post de front/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Post de back/ })).toBeInTheDocument();
    expect(screen.queryByText("Nenhum post nessa categoria ainda.")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Todos" })).toHaveAttribute("aria-pressed", "true");
  });

  it("Carregar mais revela o restante só em mais posts e o fim aparece depois", () => {
    const many = Array.from({ length: 12 }, (_, index) => {
      const n = String(index + 1).padStart(2, "0");
      return makePost({ slug: `nota-${n}`, title: `Nota ${n}`, tags: ["Notas"] });
    });
    render(<BlogPage initialPosts={many} />);

    // 1 destaque + 3 últimas + 8 em mais posts, com 6 por vez.
    expect(screen.getByRole("link", { name: /Nota 10/ })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Nota 11/ })).not.toBeInTheDocument();
    expect(screen.queryByText(/você viu os/)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Carregar mais (2 restantes)" }));

    expect(screen.getByRole("link", { name: /Nota 12/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Carregar mais/ })).not.toBeInTheDocument();
    expect(screen.getByText("// você viu os 12 posts")).toBeInTheDocument();
  });

  it("em inglês, cada post avisa que está em português", () => {
    setLocale("en");
    render(<BlogPage initialPosts={posts.slice(0, 1)} />);

    expect(screen.getByText(/In Portuguese/)).toBeInTheDocument();
    expect(screen.getByText("Apr 22, 2026")).toBeInTheDocument();
    expect(screen.getByText("8 min read · In Portuguese")).toBeInTheDocument();
    expect(
      screen.getByText("Articles on programming, software engineering and technology.")
    ).toBeInTheDocument();
  });
});
