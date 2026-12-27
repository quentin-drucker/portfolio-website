// The small pictures on All work: the object's half of each project's link preview, so a new project needs no extra picture.
import { existsSync } from "node:fs";
import type { APIRoute } from "astro";
import sharp from "sharp";
import { projects } from "../../lib";

const file = (id: string) => `public/previews/${id}.jpg`;
export const pictured = (id: string) => existsSync(file(id));
export const getStaticPaths = async () => (await projects()).filter(p => pictured(p.id)).map(p => ({ params: { id: p.id }, props: { senior: p.data.senior } }));
export const GET: APIRoute = async ({ params, props }) => {
  const part = props.senior ? { left: 0, top: 60, width: 640, height: 480 } : { left: 10, top: 48, width: 530, height: 398 };   // the name at the top left and the title on the right stay out
  return new Response(new Uint8Array(await sharp(file(params.id!)).extract(part).webp({ quality: 80 }).toBuffer()), { headers: { "content-type": "image/webp" } });
};
