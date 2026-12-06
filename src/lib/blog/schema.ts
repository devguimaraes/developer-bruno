import { z } from "astro/zod";

// "15 NOV 2025" (pt-BR) ou ISO. Mês errado quebraria a lista do blog, então falha no build.
const dateString = z
  .string()
  .regex(
    /^(\d{1,2} (JAN|FEV|MAR|ABR|MAI|JUN|JUL|AGO|SET|OUT|NOV|DEZ) \d{4}|\d{4}-\d{2}-\d{2})$/i,
    'Data no formato "DD MMM AAAA" (ex.: "15 NOV 2025") ou AAAA-MM-DD'
  );

// O Pages CMS grava `date: 2026-04-22` sem aspas, e o YAML lê isso como Date (meia-noite UTC).
const yamlDate = z.date().transform(date => date.toISOString().slice(0, 10));

export const blogSchema = z.object({
  title: z.string(),
  date: z.union([dateString, yamlDate]),
  readTime: z.string().optional(),
  tags: z.array(z.string()).default([]),
  author: z.string().default("Bruno Guimarães"),
  excerpt: z.string(),
  image: z.string().optional(),
  featured: z.boolean().default(false),
});
