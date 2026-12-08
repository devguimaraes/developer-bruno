import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { highlightScriptCode } from "./highlight";
import {
  formatScriptSize,
  normalizeLocalized,
  type ScriptEntry,
  type ScriptVariant,
  scriptMetaSchema,
} from "./schema";

const DEFAULT_SCRIPTS_DIR = resolve(process.cwd(), "src/content/scripts");

function compareScripts(left: ScriptEntry, right: ScriptEntry): number {
  if (left.order !== undefined && right.order !== undefined && left.order !== right.order) {
    return left.order - right.order;
  }
  if (left.order !== undefined && right.order === undefined) return -1;
  if (left.order === undefined && right.order !== undefined) return 1;
  const dateDiff = right.publishedAt.localeCompare(left.publishedAt);
  if (dateDiff !== 0) return dateDiff;
  return left.slug.localeCompare(right.slug);
}

/**
 * Carrega e valida todos os scripts em `src/content/scripts/<slug>/`.
 * Retorna lista vazia se a pasta ainda não existir ou não tiver scripts.
 */
export async function loadScripts(
  scriptsDir: string = DEFAULT_SCRIPTS_DIR
): Promise<ScriptEntry[]> {
  if (!existsSync(scriptsDir)) return [];

  const dirEntries = await readdir(scriptsDir, { withFileTypes: true });
  const folders = dirEntries
    .filter(entry => entry.isDirectory() && !entry.name.startsWith("."))
    .map(entry => entry.name);

  const entries = await Promise.all(
    folders.map(async (slug): Promise<ScriptEntry> => {
      const folderPath = join(scriptsDir, slug);
      const metaPath = join(folderPath, "meta.json");

      let rawJson: unknown;
      try {
        const metaContent = await readFile(metaPath, "utf8");
        rawJson = JSON.parse(metaContent);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        throw new Error(`[scripts] Não foi possível ler ${slug}/meta.json: ${message}`, {
          cause: error,
        });
      }

      const parsed = scriptMetaSchema.safeParse(rawJson);
      if (!parsed.success) {
        const issues = parsed.error.issues
          .map(issue => `${issue.path.join(".") || "root"}: ${issue.message}`)
          .join("; ");
        throw new Error(`[scripts] Metadados inválidos em ${slug}/meta.json (${issues})`);
      }

      const meta = parsed.data;
      const seenExtensions = new Set<string>();
      for (const variant of meta.variants) {
        const ext = variant.extension.toLowerCase();
        if (seenExtensions.has(ext)) {
          throw new Error(
            `[scripts] Extensão duplicada "${variant.extension}" em ${slug}/meta.json`
          );
        }
        seenExtensions.add(ext);
      }

      const variants: ScriptVariant[] = await Promise.all(
        meta.variants.map(async variantMeta => {
          const filePath = join(folderPath, variantMeta.file);
          let rawBuffer: Buffer;
          try {
            rawBuffer = await readFile(filePath);
          } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            throw new Error(
              `[scripts] Arquivo "${variantMeta.file}" listado em ${slug}/meta.json não foi encontrado: ${message}`,
              { cause: error }
            );
          }

          const code = rawBuffer.toString("utf8");
          const sizeBytes = rawBuffer.byteLength;
          const highlightedLines = await highlightScriptCode(code, variantMeta.lang);

          return {
            extension: variantMeta.extension,
            file: variantMeta.file,
            lang: variantMeta.lang,
            runtimeLabel: normalizeLocalized(variantMeta.runtimeLabel),
            requirements: variantMeta.requirements.map(normalizeLocalized),
            os: variantMeta.os,
            usageSteps: variantMeta.usageSteps.map(step => ({
              text: step.text,
              code: step.code,
              linkLabel: step.linkLabel ? normalizeLocalized(step.linkLabel) : undefined,
              linkHref: step.linkHref,
            })),
            code,
            highlightedLines,
            sizeBytes,
            sizeLabel: formatScriptSize(sizeBytes),
            lineCount: highlightedLines.length,
          };
        })
      );

      return {
        slug,
        title: normalizeLocalized(meta.title),
        summary: meta.summary,
        note: meta.note,
        githubUrl: meta.githubUrl,
        publishedAt: meta.publishedAt,
        order: meta.order,
        variants,
      };
    })
  );

  return entries.sort(compareScripts);
}
