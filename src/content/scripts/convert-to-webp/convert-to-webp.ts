#!/usr/bin/env bun
/**
 * convert-to-webp.ts
 *
 * Cross-platform (Windows, macOS, Linux) recursive PNG/JPG/JPEG -> WebP converter.
 * Runs with Bun (`bun convert-to-webp.ts`) or Node.js 22.18+ (`node convert-to-webp.ts`)
 * with zero external dependencies. Requires `ffmpeg` on PATH.
 */

import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { readdir, rename, stat, unlink } from "node:fs/promises";
import { availableParallelism, cpus } from "node:os";
import { extname, join, relative, resolve } from "node:path";
import { parseArgs, promisify } from "node:util";

const execFileAsync = promisify(execFile);

const IMAGE_EXTENSIONS = new Set([".png", ".jpg", ".jpeg"]);
const IGNORED_DIRS = new Set([
  "node_modules",
  ".git",
  ".astro",
  ".next",
  ".nuxt",
  ".svelte-kit",
  ".vercel",
  ".turbo",
  ".cache",
  ".temp",
  ".tmp",
  "dist",
  "build",
  "out",
  "coverage",
  "vendor",
  "__pycache__",
  ".venv",
  "venv",
]);

interface CliOptions {
  targetDir: string;
  quality: number;
  concurrency: number;
  dryRun: boolean;
  force: boolean;
  deleteOriginals: boolean;
  help: boolean;
}

interface ScanResult {
  toConvert: string[];
  upToDate: number;
  collisions: { target: string; sources: string[] }[];
}

interface ItemResult {
  file: string;
  originalBytes: number;
  webpBytes: number;
  status: "converted" | "dry-run" | "error";
  deletedOriginal?: boolean;
  error?: string;
}

function defaultConcurrency(): number {
  if (typeof availableParallelism === "function") {
    return Math.max(1, availableParallelism());
  }
  return Math.max(1, cpus().length);
}

function printHelp(): void {
  console.log(`Usage:
  bun convert-to-webp.ts [dir] [options]
  node convert-to-webp.ts [dir] [options]

Options:
  -q, --quality <1-100>      WebP quality (default: 82)
  -c, --concurrency <n>      Parallel workers (default: CPU count)
      --dry-run              List files that would be converted without writing
      --force                Reconvert even when .webp is already newer
      --delete-originals     Delete source file only if WebP succeeds and is smaller
  -h, --help                 Show this help message

Examples:
  bun convert-to-webp.ts ./public --dry-run
  bun convert-to-webp.ts ./assets -q 85
  node convert-to-webp.ts . --force --delete-originals`);
}

function parseIntInRange(
  raw: string | undefined,
  fallback: number,
  min: number,
  max: number,
  flag: string
): number {
  if (raw === undefined) return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) {
    throw new Error(
      `Invalid value for ${flag}: "${raw}". Expected an integer between ${min} and ${max}.`
    );
  }
  return parsed;
}

function parseCli(argv: string[]): CliOptions {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      quality: { type: "string", short: "q" },
      concurrency: { type: "string", short: "c" },
      "dry-run": { type: "boolean", default: false },
      force: { type: "boolean", default: false },
      "delete-originals": { type: "boolean", default: false },
      help: { type: "boolean", short: "h", default: false },
    },
  });

  const targetDir = resolve(positionals[0] ?? process.cwd());
  const quality = parseIntInRange(values.quality, 82, 1, 100, "--quality");
  const concurrency = parseIntInRange(
    values.concurrency,
    defaultConcurrency(),
    1,
    64,
    "--concurrency"
  );

  return {
    targetDir,
    quality,
    concurrency,
    dryRun: Boolean(values["dry-run"]),
    force: Boolean(values.force),
    deleteOriginals: Boolean(values["delete-originals"]),
    help: Boolean(values.help),
  };
}

function formatBytes(bytes: number): string {
  const abs = Math.abs(bytes);
  const sign = bytes < 0 ? "-" : "";
  if (abs >= 1024 * 1024) return `${sign}${(abs / (1024 * 1024)).toFixed(2)} MB`;
  if (abs >= 1024) return `${sign}${(abs / 1024).toFixed(1)} KB`;
  return `${sign}${abs} B`;
}

function toWebpPath(imagePath: string): string {
  return imagePath.replace(/\.(png|jpe?g)$/i, ".webp");
}

function ffmpegInstallHint(): string {
  if (process.platform === "win32") return "Install with: winget install Gyan.FFmpeg";
  if (process.platform === "darwin") return "Install with: brew install ffmpeg";
  return "Install with: sudo apt install ffmpeg (or your distro package manager)";
}

async function ensureFfmpeg(): Promise<void> {
  try {
    await execFileAsync("ffmpeg", ["-version"], { windowsHide: true });
  } catch {
    throw new Error(`ffmpeg not found on PATH. ${ffmpegInstallHint()}`);
  }
}

async function isUpToDate(imagePath: string): Promise<boolean> {
  try {
    const [src, dst] = await Promise.all([stat(imagePath), stat(toWebpPath(imagePath))]);
    return dst.mtimeMs >= src.mtimeMs;
  } catch {
    return false;
  }
}

async function scanImages(dir: string, force: boolean): Promise<ScanResult> {
  const candidates: string[] = [];

  async function walk(current: string): Promise<void> {
    const entries = await readdir(current, { withFileTypes: true }).catch((error: unknown) => {
      const msg = error instanceof Error ? error.message : String(error);
      console.error(`  [warn] Could not read ${current}: ${msg}`);
      return null;
    });
    if (!entries) return;

    for (const entry of entries) {
      const fullPath = join(current, entry.name);
      if (entry.isDirectory()) {
        if (IGNORED_DIRS.has(entry.name)) continue;
        await walk(fullPath);
        continue;
      }

      if (!entry.isFile()) continue;
      if (!IMAGE_EXTENSIONS.has(extname(entry.name).toLowerCase())) continue;
      candidates.push(fullPath);
    }
  }

  await walk(dir);
  candidates.sort();

  // Detect same-stem collisions (e.g. photo.png + photo.jpg -> photo.webp),
  // using a case-insensitive key so macOS/Windows filesystems are also protected.
  const byTarget = new Map<string, { target: string; sources: string[] }>();
  for (const file of candidates) {
    const target = toWebpPath(file);
    const key = target.toLowerCase();
    const group = byTarget.get(key);
    if (group) {
      group.sources.push(file);
    } else {
      byTarget.set(key, { target, sources: [file] });
    }
  }

  const toConvert: string[] = [];
  const collisions: { target: string; sources: string[] }[] = [];
  let upToDate = 0;

  for (const group of byTarget.values()) {
    if (group.sources.length > 1) {
      collisions.push(group);
      continue;
    }

    const source = group.sources[0];
    if (!source) continue;
    if (!force && (await isUpToDate(source))) {
      upToDate += 1;
      continue;
    }
    toConvert.push(source);
  }

  return { toConvert, upToDate, collisions };
}

async function convertOne(imagePath: string, options: CliOptions): Promise<ItemResult> {
  const relPath = relative(options.targetDir, imagePath) || imagePath;
  const webpPath = toWebpPath(imagePath);
  const tempPath = `${webpPath}.tmp-${process.pid}-${randomUUID().slice(0, 8)}.webp`;

  try {
    const srcStat = await stat(imagePath);
    if (options.dryRun) {
      return {
        file: relPath,
        originalBytes: srcStat.size,
        webpBytes: 0,
        status: "dry-run",
      };
    }

    await execFileAsync(
      "ffmpeg",
      [
        "-v",
        "error",
        "-y",
        "-i",
        imagePath,
        "-c:v",
        "libwebp",
        "-quality",
        String(options.quality),
        tempPath,
      ],
      { windowsHide: true }
    );

    await rename(tempPath, webpPath);
    const dstStat = await stat(webpPath);
    let deletedOriginal = false;
    if (options.deleteOriginals && dstStat.size < srcStat.size) {
      await unlink(imagePath);
      deletedOriginal = true;
    }

    return {
      file: relPath,
      originalBytes: srcStat.size,
      webpBytes: dstStat.size,
      status: "converted",
      deletedOriginal,
    };
  } catch (error) {
    await unlink(tempPath).catch(() => {});
    const msg = error instanceof Error ? error.message : String(error);
    return {
      file: relPath,
      originalBytes: 0,
      webpBytes: 0,
      status: "error",
      error: msg.split("\n")[0],
    };
  }
}

async function runPool(files: string[], options: CliOptions): Promise<ItemResult[]> {
  const results: ItemResult[] = new Array(files.length);
  let nextIndex = 0;
  let completed = 0;

  async function worker(): Promise<void> {
    while (nextIndex < files.length) {
      const idx = nextIndex;
      nextIndex += 1;
      const target = files[idx];
      if (!target) continue;

      const result = await convertOne(target, options);
      results[idx] = result;
      completed += 1;

      const prefix = `[${completed}/${files.length}]`;
      if (result.status === "dry-run") {
        console.log(`  ${prefix} [dry-run] ${result.file} (${formatBytes(result.originalBytes)})`);
      } else if (result.status === "converted") {
        const saved = result.originalBytes - result.webpBytes;
        const pct =
          result.originalBytes > 0 ? ((saved / result.originalBytes) * 100).toFixed(1) : "0.0";
        const arrow = saved >= 0 ? "-" : "+";
        const suffix = result.deletedOriginal ? " [original removed]" : "";
        console.log(
          `  ${prefix} OK  ${result.file}  ${formatBytes(result.originalBytes)} -> ${formatBytes(result.webpBytes)} (${arrow}${Math.abs(Number(pct)).toFixed(1)}%)${suffix}`
        );
      } else {
        console.error(`  ${prefix} ERR ${result.file}: ${result.error}`);
      }
    }
  }

  const workerCount = Math.min(options.concurrency, files.length);
  await Promise.all(Array.from({ length: workerCount }, () => worker()));
  return results;
}

async function main(): Promise<void> {
  const options = parseCli(process.argv.slice(2));
  if (options.help) {
    printHelp();
    return;
  }

  const dirStat = await stat(options.targetDir).catch(() => null);
  if (!dirStat?.isDirectory()) {
    throw new Error(`Target directory does not exist: ${options.targetDir}`);
  }

  if (!options.dryRun) {
    await ensureFfmpeg();
  }

  const rule = "=".repeat(64);
  const divider = "-".repeat(64);

  console.log("");
  console.log("  convert-to-webp");
  console.log(`  ${rule}`);
  console.log(`  Directory   : ${options.targetDir}`);
  console.log(`  Quality     : ${options.quality}`);
  console.log(`  Workers     : ${options.concurrency}`);
  console.log(`  Mode        : ${options.dryRun ? "dry-run (no files written)" : "convert"}`);
  console.log(`  ${rule}`);
  console.log("");

  const startedAt = Date.now();
  const { toConvert, upToDate, collisions } = await scanImages(options.targetDir, options.force);

  if (collisions.length > 0) {
    console.warn(
      `  [warn] Skipped ${collisions.length} same-name collision(s) to avoid overwriting:`
    );
    for (const collision of collisions) {
      const relTarget = relative(options.targetDir, collision.target) || collision.target;
      const relSources = collision.sources
        .map(src => relative(options.targetDir, src) || src)
        .join(", ");
      console.warn(`         ${relSources} -> ${relTarget}`);
    }
    console.warn("");
  }

  if (toConvert.length === 0) {
    console.log(
      `  Nothing to convert (${upToDate} up to date, ${collisions.length} collision(s) skipped).`
    );
    return;
  }

  console.log(
    `  Found ${toConvert.length} image(s) to convert (${upToDate} skipped as up to date):\n`
  );
  const results = await runPool(toConvert, options);
  const elapsedSec = ((Date.now() - startedAt) / 1000).toFixed(2);

  const converted = results.filter(r => r.status === "converted");
  const failed = results.filter(r => r.status === "error");

  console.log("");
  console.log(`  ${divider}`);
  if (options.dryRun) {
    const totalSrc = results.reduce((sum, r) => sum + r.originalBytes, 0);
    console.log(
      `  Dry run complete in ${elapsedSec}s: ${toConvert.length} image(s), ${formatBytes(totalSrc)} source total.`
    );
  } else {
    const origBytes = converted.reduce((sum, r) => sum + r.originalBytes, 0);
    const webpBytes = converted.reduce((sum, r) => sum + r.webpBytes, 0);
    const savedBytes = origBytes - webpBytes;
    const savedPct = origBytes > 0 ? ((savedBytes / origBytes) * 100).toFixed(1) : "0.0";

    console.log(
      `  Converted : ${converted.length}  |  Skipped : ${upToDate}  |  Failed : ${failed.length}  (${elapsedSec}s)`
    );
    console.log(`  Original  : ${formatBytes(origBytes)}`);
    console.log(`  WebP      : ${formatBytes(webpBytes)}`);
    console.log(`  Saved     : ${formatBytes(savedBytes)} (${savedPct}%)`);
  }
  console.log(`  ${divider}`);

  if (failed.length > 0) {
    process.exitCode = 1;
  }
}

main().catch(error => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`\n  Error: ${message}\n`);
  process.exitCode = 1;
});
