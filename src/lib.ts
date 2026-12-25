import { getCollection } from "astro:content";

/** An address inside the site, wherever the site is hosted. */
export const at = (path = "") => import.meta.env.BASE_URL.replace(/\/$/, "") + "/" + path;
export const projects = async () => (await getCollection("projects")).sort((a, b) => a.data.order - b.data.order);
export const HOME = { sand: "#d8a545", accent: "#1c140c" };
