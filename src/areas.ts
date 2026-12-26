// The gallery is laid out in areas, in this order. A project's area follows from what its file already says, so a new one finds its own place.
export const AREAS = { senior: "Senior research", games: "Games", art: "Art and pictures", toys: "Just for fun", tools: "Tools and data", course: "Made for a class" } as const;
export type Area = keyof typeof AREAS;
export const areaOf = (p: { senior: boolean; course: boolean; kinds: string[] }): Area => p.senior ? "senior" : p.course ? "course" : (p.kinds.find(k => k in AREAS) ?? "tools") as Area;
