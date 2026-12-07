import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { loadScripts } from "./loader";
import { formatScriptSize } from "./schema";

const tempDirs: string[] = [];

async function createTempScriptsDir(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "giro-scripts-test-"));
  tempDirs.push(dir);
  return dir;
}

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map(dir => rm(dir, { recursive: true, force: true })));
});

describe("formatScriptSize", () => {
  it("formata arquivos menores que 1 KB e arredonda em KB acima disso", () => {
    expect(formatScriptSize(512)).toBe("< 1 KB");
    expect(formatScriptSize(1024)).toBe("~1 KB");
    expect(formatScriptSize(4200)).toBe("~4 KB");
  });
});

describe("loadScripts", () => {
  it("carrega os scripts publicados no repositório sem erro de schema", async () => {
    const scripts = await loadScripts();
    expect(scripts.map(item => item.slug)).toEqual(["windows-11-cleanup", "convert-to-webp"]);
    const cleanup = scripts.find(item => item.slug === "windows-11-cleanup");
    expect(cleanup?.variants[0]?.extension).toBe(".ps1");
    expect(cleanup?.variants[0]?.highlightedLines.length).toBeGreaterThan(50);

    const webp = scripts.find(item => item.slug === "convert-to-webp");
    expect(webp?.variants[0]?.extension).toBe(".ts");
    expect(webp?.variants[0]?.os).toEqual(["linux", "macos", "windows"]);
    expect(webp?.variants[0]?.highlightedLines.length).toBeGreaterThan(50);
  });

  it("retorna lista vazia quando a pasta ainda não existe", async () => {
    const scripts = await loadScripts(join(tmpdir(), "nao-existe-giro-scripts-xyz"));
    expect(scripts).toEqual([]);
  });

  it("carrega scripts com múltiplas variantes, realça com Shiki e ordena por order/publishedAt", async () => {
    const root = await createTempScriptsDir();

    const firstDir = join(root, "limpeza-windows-11");
    await mkdir(firstDir);
    await writeFile(
      join(firstDir, "meta.json"),
      JSON.stringify({
        title: "limpeza-windows-11",
        summary: {
          pt: "Remove caches e arquivos temporários do Windows 11.",
          en: "Clears caches and temporary files on Windows 11.",
        },
        publishedAt: "2026-12-06",
        order: 1,
        variants: [
          {
            extension: ".ps1",
            file: "limpeza-windows-11.ps1",
            lang: "powershell",
            runtimeLabel: "PowerShell",
            requirements: ["PowerShell 5.1+", { pt: "Administrador", en: "Administrator" }],
            os: ["windows"],
            usageSteps: [
              {
                text: { pt: "Execute no PowerShell:", en: "Run in PowerShell:" },
                code: ".\\limpeza-windows-11.ps1",
              },
            ],
          },
          {
            extension: ".bat",
            file: "limpeza-windows-11.bat",
            lang: "bat",
            runtimeLabel: "Batch",
            requirements: [{ pt: "Administrador", en: "Administrator" }],
            os: ["windows"],
            usageSteps: [
              {
                text: { pt: "Execute como administrador.", en: "Run as administrator." },
              },
            ],
          },
        ],
      })
    );
    await writeFile(join(firstDir, "limpeza-windows-11.ps1"), '# Limpeza\nWrite-Host "OK"\n');
    await writeFile(join(firstDir, "limpeza-windows-11.bat"), "@echo off\necho OK\n");

    const secondDir = join(root, "folder-sizes");
    await mkdir(secondDir);
    await writeFile(
      join(secondDir, "meta.json"),
      JSON.stringify({
        title: "folder-sizes",
        summary: { pt: "Lista tamanhos de pastas.", en: "Lists folder sizes." },
        publishedAt: "2026-12-07",
        variants: [
          {
            extension: ".ts",
            file: "folder-sizes.ts",
            lang: "unknown-lang",
            runtimeLabel: "TypeScript",
            requirements: ["Bun"],
            os: ["linux", "macos"],
            usageSteps: [{ text: { pt: "Execute com bun.", en: "Run with bun." } }],
          },
        ],
      })
    );
    await writeFile(join(secondDir, "folder-sizes.ts"), "console.log('hi');\n".repeat(80));

    const scripts = await loadScripts(root);
    expect(scripts.map(item => item.slug)).toEqual(["limpeza-windows-11", "folder-sizes"]);

    const win = scripts[0];
    expect(win?.variants).toHaveLength(2);
    expect(win?.variants[0]?.lineCount).toBe(2);
    expect(win?.variants[0]?.sizeLabel).toBe("< 1 KB");
    expect(win?.variants[0]?.highlightedLines).toHaveLength(2);
    expect(win?.variants[0]?.highlightedLines[0]?.tokens[0]?.italic).toBe(true);

    const ts = scripts[1];
    expect(ts?.variants[0]?.sizeLabel).toBe("~1 KB");
    expect(ts?.variants[0]?.highlightedLines).toHaveLength(80);
  });

  it("falha com mensagem clara quando o arquivo de código listado não existe", async () => {
    const root = await createTempScriptsDir();
    const dir = join(root, "quebrado");
    await mkdir(dir);
    await writeFile(
      join(dir, "meta.json"),
      JSON.stringify({
        title: "quebrado",
        summary: { pt: "Teste", en: "Test" },
        publishedAt: "2026-12-06",
        variants: [
          {
            extension: ".sh",
            file: "nao-existe.sh",
            lang: "bash",
            runtimeLabel: "Bash",
            os: ["linux"],
            usageSteps: [{ text: { pt: "Rodar", en: "Run" } }],
          },
        ],
      })
    );

    await expect(loadScripts(root)).rejects.toThrow(/nao-existe\.sh/);
  });

  it("falha quando há extensões duplicadas no mesmo script", async () => {
    const root = await createTempScriptsDir();
    const dir = join(root, "duplicado");
    await mkdir(dir);
    await writeFile(
      join(dir, "meta.json"),
      JSON.stringify({
        title: "duplicado",
        summary: { pt: "Teste", en: "Test" },
        publishedAt: "2026-12-06",
        variants: [
          {
            extension: ".sh",
            file: "a.sh",
            lang: "bash",
            runtimeLabel: "Bash",
            os: ["linux"],
            usageSteps: [{ text: { pt: "Rodar", en: "Run" } }],
          },
          {
            extension: ".SH",
            file: "b.sh",
            lang: "bash",
            runtimeLabel: "Bash",
            os: ["linux"],
            usageSteps: [{ text: { pt: "Rodar", en: "Run" } }],
          },
        ],
      })
    );

    await expect(loadScripts(root)).rejects.toThrow(/Extensão duplicada/);
  });
});
