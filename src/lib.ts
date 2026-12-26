import { getCollection } from "astro:content";
import { AREAS, areaOf } from "./areas";

/** An address inside the site, wherever the site is hosted. */
export const at = (path = "") => import.meta.env.BASE_URL.replace(/\/$/, "") + "/" + path;
const place = Object.keys(AREAS);
/** Every project, area by area as the gallery shows them, and by `order` within each. */
export const projects = async () => (await getCollection("projects")).sort((a, b) => place.indexOf(areaOf(a.data)) - place.indexOf(areaOf(b.data)) || a.data.order - b.data.order);
export const HOME = { sand: "#d8a545", accent: "#1c140c" };
