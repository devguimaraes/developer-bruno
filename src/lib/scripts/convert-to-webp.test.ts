import { execFile } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { promisify } from "node:util";
import { afterEach, describe, expect, it } from "vitest";

const execFileAsync = promisify(execFile);
const SCRIPT_PATH = resolve(
  process.cwd(),
  "src/content/scripts/convert-to-webp/convert-to-webp.ts"
);

const tempDirs: string[] = [];

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map(dir => rm(dir, { recursive: true, force: true })));
});

describe("convert-to-webp.ts", () => {
  it("pula arquivos com mesmo nome-base que gerariam o mesmo .webp (regressão)", async () => {
    const dir = await mkdtemp(join(tmpdir(), "convert-to-webp-collision-"));
    tempDirs.push(dir);

    await writeFile(join(dir, "photo.png"), "png-bytes");
    await writeFile(join(dir, "photo.jpg"), "jpg-bytes");
    await writeFile(join(dir, "unique.png"), "unique-bytes");

    const { stdout, stderr } = await execFileAsync(
      process.execPath,
      [SCRIPT_PATH, dir, "--dry-run"],
      { windowsHide: true }
    );

    expect(stderr).toContain("same-name collision");
    expect(stderr).toContain("photo.jpg");
    expect(stderr).toContain("photo.png");
    expect(stdout).toContain("unique.png");
    expect(stdout).not.toContain("photo.png");
    expect(stdout).not.toContain("photo.jpg");
  });
});
