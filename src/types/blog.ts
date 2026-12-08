import type { z } from "astro/zod";
import type { coverSchema } from "@/lib/blog/schema";

export type BlogCover = z.infer<typeof coverSchema>;

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  date: string;
  readTime: string;
  tags: string[];
  author: string;
  excerpt: string;
  content: string;
  image?: BlogCover;
  summary?: string[];
  coverWord?: string;
  featured?: boolean;
  readingTime?: number;
  wordCount?: number;
}
