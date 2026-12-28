// The gallery is laid out in areas, in this order. A project's area follows from what its file already says, so a new one finds its own place.
// Research outside the multi-year projects is all about board games so far. The first that is not needs a wider name here and on the sign.
export const AREAS = { senior: "Multi-year research", studies: "Board game research", games: "Games", art: "Art and pictures", toys: "Just for fun", tools: "Tools and data" } as const;
export type Area = keyof typeof AREAS;
interface Sorted { senior: boolean; course: boolean; kinds: string[] }
export const areaOf = (p: Sorted): Area => p.senior ? "senior" : p.kinds.includes("research") ? "studies" : (p.kinds.find(k => k in AREAS) ?? "tools") as Area;
/** Everything a project counts as. These are the filters on All work, and are shown on each project. */
export const TAGS = { research: "Research", games: AREAS.games, art: AREAS.art, toys: AREAS.toys, tools: AREAS.tools, course: "Made for a class" } as const;
export type Tag = keyof typeof TAGS;
export const tagsOf = (p: Sorted) => [...p.kinds, ...(p.course ? ["course"] : [])] as Tag[];
