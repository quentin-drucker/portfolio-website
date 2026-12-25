// What search engines read about the site, in the schema.org vocabulary. Visitors never see it, so it may only say what the pages also say.
import { getImage } from "astro:assets";
import type { CollectionEntry } from "astro:content";
import portrait from "./assets/portrait.jpg";
import { at } from "./lib";

const full = (path: string) => new URL(path, import.meta.env.SITE).href;
const name = "Quentin Drucker", me = { "@type": "Person", "@id": full(at()) + "#quentin", name, url: full(at()) };

const person = async () => ({
  ...me,
  description: "Computer science student with a minor in art at Connecticut College, and an Ammerman Center scholar.",
  image: full((await getImage({ src: portrait, width: 720 })).src),
  affiliation: { "@type": "CollegeOrUniversity", name: "Connecticut College", url: "https://www.conncoll.edu/" },
  knowsAbout: ["Computer graphics", "Computer vision", "Reinforcement learning", "Simulation", "Procedural generation", "Game development", "Photography"],
  sameAs: ["https://github.com/quentin-drucker", "https://www.linkedin.com/in/quentin-drucker"],
});
export const home = async () => [{ "@type": "WebSite", name, url: full(at()) }, await person()];
export const about = async () => [{ "@type": "ProfilePage", url: full(at("about/")), mainEntity: await person() }];
export const work = ({ id, data: p }: CollectionEntry<"projects">, preview: string) => [{
  "@type": "CreativeWork", name: p.name, headline: p.headline, description: p.description, url: full(at(`work/${id}/`)), image: full(at(preview)),
  author: p.partner ? [me, { "@type": "Person", name: p.partner }] : me,
}];
