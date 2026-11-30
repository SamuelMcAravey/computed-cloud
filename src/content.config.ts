import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

// Only files under src/content/blog are part of the published content graph.
// Rougher drafts can live in src/content_inprogress without being built.
const blog = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/blog" }),
  schema: z.object({
    title: z.string(),
    slug: z.string().optional(),
    description: z.string(),
    pubDate: z.coerce.date(),
    publishAt: z.coerce.date().optional(),
    updatedDate: z.coerce.date().optional(),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
    heroImage: z.string().optional(),
  }),
});

const noteLink = z.object({
  label: z.string(),
  href: z.string(),
});

const noteEntry = z.object({
  id: z.string(),
  permalink: z.string().optional(),
  title: z.string(),
  summary: z.string(),
  body: z.array(z.string()).default([]),
  tags: z.array(z.string()).default([]),
  context: z.string().optional(),
  published: z.string(),
  publishAt: z.coerce.date().optional(),
  links: z.array(noteLink).default([]),
});

const notes = defineCollection({
  loader: glob({ pattern: "**/*.{yml,yaml}", base: "./src/content/notes" }),
  schema: z.object({
    month: z.string(),
    entries: z.array(noteEntry),
  }),
});

export const collections = { blog, notes };
