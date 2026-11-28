import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const units = defineCollection({
  loader: glob({ base: "./src/content/units", pattern: "**/*.{md,mdx}" }),
  schema: z.object({
    title: z.string(),
    subtitle: z.string().optional(),
    order: z.number(),
    slug: z.string(),
    lede: z.string(),
    status: z.enum(["published", "draft"]).default("draft"),
    objectives: z.array(z.string()).default([]),
    prerequisites: z.array(z.string()).default([]),
    labs: z.array(z.string()).default([]),
    updated: z.string().optional(),
  }),
});

export const collections = { units };
