import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const hex = z.string().regex(/^#[0-9a-f]{6}$/i);

const projects = defineCollection({
  loader: glob({ pattern: "*.mdx", base: "./src/content/projects" }),
  schema: z.object({
    name: z.string(),                       // short name, used on labels and lists
    note: z.string(),                       // what kind of thing it is, in a few words
    headline: z.string().optional(),        // the page's title when the finding says more than the name
    description: z.string(),                // one sentence for search results and link previews
    find: z.string().default(""),           // other words people may type when they look for it on All work
    order: z.number(),
    kinds: z.array(z.enum(["research", "games", "toys", "art", "tools"])).min(1),   // the filters on All work that show it
    object: z.enum(["photograph-to-world", "swerve", "carcassonne", "love-letter", "claus-for-alarm", "photographs", "jelly", "feed-the-fish", "walk-the-planet", "slow-motion-internet", "window-through-the-earth", "stir-the-stars", "stitch-the-sky", "rattle-the-desk", "marble-run-music-box", "beat-the-market", "fake-sale-detector", "what-a-dollar-was", "museum-of-one-color", "wobbly-creatures", "pandemic", "catan", "north-pole", "cpu-scheduler", "word-tectonics", "street-names", "every-pixel-a-letter", "shipwrecks", "kitchens", "pixel-office-for-ai-agents", "dollhouse", "two-translations", "how-far-can-i-get"]).optional(),   // which 3D object stands for it
    paint: z.object({ sand: hex, accent: hex }).optional(),   // the color the whole scene turns
    glow: hex.optional(),                   // colors its block when it is centered in the gallery; without it, the paint color does
    links: z.array(z.object({ label: z.string(), href: z.url() })).default([]),   // the first is the main button
    senior: z.boolean().default(false),     // one of the big research projects of several years: listed first, behind the velvet ropes
    years: z.string().optional(),           // how long that took, for its brass plate: "Junior to senior year"
    course: z.boolean().default(false),     // a class project: a tag and a filter
    award: z.string().optional(),           // the place it took, "1st place": a blue ribbon wherever it is shown. `note` says what it won
  more: z.string().default("Read the study"),   // the link down to a case study
    partner: z.string().optional(),         // who it was made with, for search engines; say so in `made` too
    made: z.string().optional(),            // tools, credits, advisor
    ai: z.boolean().default(false),         // adds one line saying AI sped up the work; leave it out where `made` or the text says more
    external: z.url().optional(),           // no page here: the list links straight out
  }).refine(p => p.senior === !!p.years, "`senior` and `years` go together")
    .refine(p => p.external || p.paint, "A project with its own page needs a paint color"),
});

export const collections = { projects };
