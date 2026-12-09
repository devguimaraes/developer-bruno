import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchScriptText } from "./fetch-script-text";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchScriptText", () => {
  it("devolve o texto do arquivo", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("echo ok", { status: 200 })));
    await expect(fetchScriptText("/scripts/a/a.sh")).resolves.toBe("echo ok");
  });

  it("falha em resposta não ok em vez de devolver a página de erro", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("<html>404</html>", { status: 404 }))
    );
    await expect(fetchScriptText("/scripts/a/a.sh")).rejects.toThrow("/scripts/a/a.sh: 404");
  });
});
