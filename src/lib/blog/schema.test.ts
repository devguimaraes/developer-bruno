import { describe, expect, it } from "vitest";
import { blogSchema } from "./schema";

const base = { title: "Post", excerpt: "Resumo" };

describe("blogSchema date", () => {
  it("accepts the legacy pt-BR format", () => {
    expect(blogSchema.parse({ ...base, date: "15 NOV 2025" }).date).toBe("15 NOV 2025");
  });

  it("accepts a quoted ISO date", () => {
    expect(blogSchema.parse({ ...base, date: "2026-04-22" }).date).toBe("2026-04-22");
  });

  // Pages CMS writes `date: 2026-04-22` without quotes, which YAML parses as a Date.
  it("turns an unquoted YAML date into an ISO string", () => {
    expect(blogSchema.parse({ ...base, date: new Date("2026-04-22") }).date).toBe("2026-04-22");
  });

  it("rejects an unknown format", () => {
    expect(() => blogSchema.parse({ ...base, date: "22/04/2026" })).toThrow();
  });
});
