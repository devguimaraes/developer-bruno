import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { setLocale } from "@/lib/i18n";
import type { ScriptDetail, ScriptEntry } from "@/lib/scripts/schema";
import ScriptDetailPage from "./ScriptDetailPage";
import ScriptsPage from "./ScriptsPage";

const SAMPLE_SCRIPT: ScriptEntry = {
  slug: "limpeza-windows-11",
  title: { pt: "limpeza-windows-11", en: "limpeza-windows-11" },
  summary: {
    pt: "Limpa arquivos temporários e caches seguros do Windows 11.",
    en: "Cleans safe temporary files and caches on Windows 11.",
  },
  note: {
    text: {
      pt: "Ideal para rodar antes de backups.",
      en: "Great to run before backups.",
    },
    linkLabel: { pt: "Ver notas", en: "Read notes" },
    linkHref: "/blog",
  },
  githubUrl: "https://github.com/devguimaraes",
  publishedAt: "2026-12-06",
  variants: [
    {
      extension: ".ps1",
      file: "limpeza-windows-11.ps1",
      fileHref: "/scripts/limpeza-windows-11/limpeza-windows-11.ps1",
      lang: "powershell",
      runtimeLabel: { pt: "PowerShell", en: "PowerShell" },
      requirements: [
        { pt: "PowerShell 5.1+", en: "PowerShell 5.1+" },
        { pt: "Administrador", en: "Administrator" },
      ],
      os: ["windows"],
      usageSteps: [
        {
          text: {
            pt: "Abra o PowerShell como administrador.",
            en: "Open PowerShell as administrator.",
          },
          code: ".\\limpeza-windows-11.ps1",
        },
      ],
      code: 'Write-Host "ps1"',
      highlightedLines: [
        { number: 1, tokens: [{ offset: 0, text: 'Write-Host "ps1"', color: "#d2ff4d" }] },
      ],
      sizeBytes: 3200,
      sizeLabel: "~3 KB",
      lineCount: 1,
    },
    {
      extension: ".bat",
      file: "limpeza-windows-11.bat",
      fileHref: "/scripts/limpeza-windows-11/limpeza-windows-11.bat",
      lang: "bat",
      runtimeLabel: { pt: "Batch", en: "Batch" },
      requirements: [{ pt: "CMD", en: "CMD" }],
      os: ["windows"],
      usageSteps: [
        {
          text: { pt: "Execute o .bat como administrador.", en: "Run the .bat as administrator." },
        },
      ],
      code: "@echo off\necho bat",
      highlightedLines: [
        { number: 1, tokens: [{ offset: 0, text: "@echo off" }] },
        { number: 2, tokens: [{ offset: 0, text: "echo bat" }] },
      ],
      sizeBytes: 900,
      sizeLabel: "< 1 KB",
      lineCount: 2,
    },
  ],
};

const SAMPLE_DETAIL: ScriptDetail = {
  ...SAMPLE_SCRIPT,
  variants: SAMPLE_SCRIPT.variants.map(
    ({ code: _code, highlightedLines: _lines, ...variant }) => variant
  ),
};

afterEach(() => {
  vi.unstubAllGlobals();
  act(() => {
    setLocale("pt");
  });
  window.history.replaceState({}, "", "/");
  vi.restoreAllMocks();
});

describe("ScriptsPage", () => {
  it("mostra o estado vazio do Giro e a grade decorativa quando ainda não há scripts", () => {
    const { container } = render(<ScriptsPage scripts={[]} />);
    expect(container.querySelector(".scripts-page__grid canvas")).not.toBeNull();
    expect(screen.getByRole("heading", { level: 1, name: "Scripts" })).toBeTruthy();
    expect(screen.getByRole("status")).toBeTruthy();
    expect(screen.getByText("Nenhum script publicado ainda.")).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "Enquanto isso, leia o blog" }).getAttribute("href")
    ).toBe("/blog");
  });

  it("alterna variantes no card atualizando link, requisitos, tamanho e código copiado", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    const fetchMock = vi.fn().mockResolvedValue(new Response("@echo off\necho bat"));
    vi.stubGlobal("fetch", fetchMock);

    render(<ScriptsPage scripts={[SAMPLE_SCRIPT]} />);

    expect(screen.getByText("1 script")).toBeTruthy();
    const titleLink = screen.getByRole("link", { name: "limpeza-windows-11" });
    expect(titleLink.getAttribute("href")).toBe("/scripts/limpeza-windows-11?ext=ps1");
    expect(screen.getByText("PowerShell 5.1+")).toBeTruthy();
    expect(screen.getByText("~3 KB")).toBeTruthy();

    const switcher = screen.getByRole("group", { name: "Versões de limpeza-windows-11" });
    fireEvent.click(within(switcher).getByRole("button", { name: ".bat" }));

    expect(titleLink.getAttribute("href")).toBe("/scripts/limpeza-windows-11?ext=bat");
    expect(screen.getByText("CMD")).toBeTruthy();
    expect(screen.getByText("< 1 KB")).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", { name: "Copiar código de limpeza-windows-11.bat" })
    );

    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith("@echo off\necho bat");
    });
    expect(fetchMock).toHaveBeenCalledWith("/scripts/limpeza-windows-11/limpeza-windows-11.bat");
  });

  it("traduz rótulos e metadados ao trocar o idioma para inglês", () => {
    setLocale("en");
    render(<ScriptsPage scripts={[SAMPLE_SCRIPT]} />);
    expect(screen.getByText("Cleans safe temporary files and caches on Windows 11.")).toBeTruthy();
    expect(screen.getByText("Requirements:")).toBeTruthy();
    expect(screen.getByText("Administrator")).toBeTruthy();
  });
});

describe("ScriptDetailPage", () => {
  it("carrega a variante da query ?ext= no primeiro render e baixa o arquivo estático", () => {
    window.history.replaceState({}, "", "/scripts/limpeza-windows-11?ext=bat");

    const { container } = render(
      <ScriptDetailPage script={SAMPLE_DETAIL}>
        <pre data-script-variant=".ps1">ps1</pre>
        <pre data-script-variant=".bat" hidden>
          bat
        </pre>
      </ScriptDetailPage>
    );

    expect(screen.getByRole("heading", { name: "Como usar (Batch)" })).toBeTruthy();
    expect(screen.getByText("// limpeza-windows-11.bat")).toBeTruthy();
    expect(screen.getByText("2 linhas")).toBeTruthy();

    const download = screen.getByRole("link", { name: "Baixar limpeza-windows-11.bat" });
    expect(download.getAttribute("href")).toBe(
      "/scripts/limpeza-windows-11/limpeza-windows-11.bat"
    );
    expect(download.getAttribute("download")).toBe("limpeza-windows-11.bat");

    const block = (ext: string) =>
      container.querySelector<HTMLElement>(`[data-script-variant="${ext}"]`);
    expect(block(".bat")?.hidden).toBe(false);
    expect(block(".ps1")?.hidden).toBe(true);

    const switcher = screen.getByRole("group", { name: "Versões de limpeza-windows-11" });
    fireEvent.click(within(switcher).getByRole("button", { name: ".ps1" }));
    expect(screen.getByRole("heading", { name: "Como usar (PowerShell)" })).toBeTruthy();
    expect(window.location.search).toBe("?ext=ps1");
    expect(block(".ps1")?.hidden).toBe(false);
    expect(block(".bat")?.hidden).toBe(true);
  });
});
