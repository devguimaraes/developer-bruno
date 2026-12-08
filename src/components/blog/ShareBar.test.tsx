import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { aiLinks, postUrls, shareLinks } from "@/lib/blog/share";
import { ShareBar } from "./ShareBar";

const props = {
  title: "Vercel e Lovable: o que aconteceu de verdade",
  slug: "vercel-lovable-incidentes-seguranca-abril-2026",
  markdown: "# Post\n\nCorpo do post.",
};

let writeText: ReturnType<typeof vi.fn>;

function mockClipboard(impl: () => Promise<void>) {
  writeText = vi.fn(impl);
  Object.defineProperty(navigator, "clipboard", {
    value: { writeText },
    configurable: true,
  });
}

describe("ShareBar", () => {
  beforeEach(() => {
    mockClipboard(() => Promise.resolve());
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("links the four share targets with the post title and url", () => {
    render(<ShareBar {...props} />);
    const expected = shareLinks({ title: props.title, url: postUrls(props.slug).page });

    const targets = [
      ["Compartilhar no WhatsApp", expected.whatsapp],
      ["Compartilhar no X", expected.x],
      ["Compartilhar no LinkedIn", expected.linkedin],
      ["Compartilhar no Reddit", expected.reddit],
    ] as const;
    for (const [name, href] of targets) {
      const link = screen.getByRole("link", { name });
      expect(link).toHaveAttribute("href", href);
      expect(link).toHaveAttribute("target", "_blank");
      expect(link).toHaveAttribute("rel", "noopener noreferrer");
    }
  });

  it("copies the post link and shows the copied state", async () => {
    mockClipboard(() => Promise.resolve());
    render(<ShareBar {...props} />);

    fireEvent.click(screen.getByRole("button", { name: "Copiar link" }));

    expect(writeText).toHaveBeenCalledWith(postUrls(props.slug).page);
    expect(await screen.findByRole("button", { name: "Link copiado" })).toBeInTheDocument();
  });

  it("shows a visible error when copying the link fails", async () => {
    mockClipboard(() => Promise.reject(new Error("denied")));
    render(<ShareBar {...props} />);

    fireEvent.click(screen.getByRole("button", { name: "Copiar link" }));

    expect(await screen.findByRole("status")).toHaveTextContent("Não deu para copiar");
  });

  it("shows a visible error when the Clipboard API is unavailable", async () => {
    Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true });
    render(<ShareBar {...props} />);

    fireEvent.click(screen.getByRole("button", { name: "Copiar link" }));

    expect(await screen.findByRole("status")).toHaveTextContent("Não deu para copiar");
  });

  it("opens the AI menu with the Claude and ChatGPT links", async () => {
    render(<ShareBar {...props} />);
    const toggle = screen.getByRole("button", { name: /Usar com IA/ });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    fireEvent.click(toggle);

    expect(toggle).toHaveAttribute("aria-expanded", "true");
    const ai = aiLinks(postUrls(props.slug).markdown);
    expect(screen.getByRole("link", { name: /Abrir no Claude/ })).toHaveAttribute(
      "href",
      ai.claude
    );
    expect(screen.getByRole("link", { name: /Abrir no ChatGPT/ })).toHaveAttribute(
      "href",
      ai.chatgpt
    );
    // Sem o CSS no jsdom o botão de fechar (só do celular) também é visível: o foco vai para dentro do menu.
    expect(screen.getByRole("dialog")).toContainElement(document.activeElement as HTMLElement);
  });

  it("closes with Escape and gives focus back to the toggle", async () => {
    render(<ShareBar {...props} />);
    const toggle = screen.getByRole("button", { name: /Usar com IA/ });
    fireEvent.click(toggle);
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(toggle).toHaveFocus();
    expect(toggle).toHaveAttribute("aria-expanded", "false");
  });

  it("closes when clicking outside", async () => {
    render(
      <>
        <p>fora</p>
        <ShareBar {...props} />
      </>
    );
    fireEvent.click(screen.getByRole("button", { name: /Usar com IA/ }));

    fireEvent.pointerDown(screen.getByText("fora"));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("closes on the ClientRouter navigation event", async () => {
    render(<ShareBar {...props} />);
    fireEvent.click(screen.getByRole("button", { name: /Usar com IA/ }));

    fireEvent(document, new Event("astro:before-preparation"));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("copies the markdown prop as is", async () => {
    render(<ShareBar {...props} />);
    fireEvent.click(screen.getByRole("button", { name: /Usar com IA/ }));

    fireEvent.click(screen.getByRole("button", { name: /Copiar como Markdown/ }));

    expect(writeText).toHaveBeenCalledWith(props.markdown);
    expect(await screen.findByText("Markdown copiado")).toBeInTheDocument();
  });

  it("copies the Claude Code command", async () => {
    render(<ShareBar {...props} />);
    fireEvent.click(screen.getByRole("button", { name: /Usar com IA/ }));

    fireEvent.click(screen.getByRole("button", { name: "Copiar comando" }));

    expect(writeText).toHaveBeenCalledWith(expect.stringContaining(`${props.slug}.md`));
    expect(await screen.findByRole("button", { name: "Copiado" })).toBeInTheDocument();
  });

  it("shows a visible error when copying the markdown fails", async () => {
    mockClipboard(() => Promise.reject(new Error("denied")));
    render(<ShareBar {...props} />);
    fireEvent.click(screen.getByRole("button", { name: /Usar com IA/ }));

    fireEvent.click(screen.getByRole("button", { name: /Copiar como Markdown/ }));

    expect(await screen.findByText("Não deu para copiar")).toBeInTheDocument();
  });
});
