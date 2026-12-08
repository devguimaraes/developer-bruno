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

describe("blogSchema cover", () => {
  const post = { ...base, date: "2026-04-22" };

  it("leaves a post without cover and summary valid", () => {
    const parsed = blogSchema.parse(post);
    expect(parsed.image).toBeUndefined();
    expect(parsed.summary).toBeUndefined();
  });

  it("turns the legacy string image into an image cover", () => {
    const parsed = blogSchema.parse({ ...post, image: "/uploads/blog/capa.png" });
    expect(parsed.image).toEqual({ type: "image", src: "/uploads/blog/capa.png", alt: "" });
  });

  it("accepts a video cover with poster, caption and focal point", () => {
    const image = {
      type: "video",
      src: "/uploads/blog/demo.mp4",
      poster: "/uploads/blog/demo.jpg",
      alt: "Painel da Vercel",
      caption: "Rotação de variáveis",
      credit: "gravação de tela",
      focus: "left center",
      captions: "/uploads/blog/demo.vtt",
    };
    expect(blogSchema.parse({ ...post, image }).image).toEqual(image);
  });

  it("rejects a video without captions", () => {
    expect(() =>
      blogSchema.parse({ ...post, image: { type: "video", src: "/v.mp4", alt: "Demo" } })
    ).toThrow();
  });

  it("rejects an unknown media type", () => {
    expect(() =>
      blogSchema.parse({ ...post, image: { type: "audio", src: "/a.mp3", alt: "" } })
    ).toThrow();
  });

  it("caps the summary at three items", () => {
    expect(blogSchema.parse({ ...post, summary: ["a", "b", "c"] }).summary).toHaveLength(3);
    expect(() => blogSchema.parse({ ...post, summary: ["a", "b", "c", "d"] })).toThrow();
  });

  it("keeps an optional cover word", () => {
    expect(blogSchema.parse({ ...post, coverWord: "npm" }).coverWord).toBe("npm");
  });
});
