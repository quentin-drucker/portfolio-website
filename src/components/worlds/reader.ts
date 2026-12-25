import worlds from "../../data/worlds.json";

/** What is measured, what it sets in the world, and the rule in words. "bright" counts every pixel, so it has no mask. */
export const RULES = [
  { id: "plants", name: "Plants", sets: "Planting", text: "Green pixels, plus autumn leaves. The more of them, the more thickly trees and shrubs are planted." },
  { id: "upright", name: "Upright lines", sets: "Trees", text: "Edges that run up and down. Trunks make them and open grass does not, so they decide how much of the planting becomes trees." },
  { id: "sky", name: "Open sky", sets: "Clearings", text: "Blue, or bright and smooth, in the top third of the picture. An open view opens clearings in the forest." },
  { id: "autumn", name: "Autumn leaves", sets: "Fall color", text: "Strong orange to gold. It turns the leaves and grass, and pines stay green." },
  { id: "bright", name: "Brightness", sets: "Sun height", text: "The average of every pixel. A bright picture raises the sun; golden light and haze bring it back down." },
  { id: "warm", name: "Warm light", sets: "Light color", text: "The color of bright surfaces that are not plants. 50% is neutral, and a lower temperature is a more golden light." },
  { id: "haze", name: "Haze", sets: "Fog", text: "How far the darkest spots are from black, below the top third. Haze lifts shadows, so pale shadows become fog." },
  { id: "detail", name: "Fine detail", sets: "Rough ground", text: "Every sharp edge. A busy picture gets bumpier ground and livelier water." },
] as const;
type World = typeof worlds[number];

export class Reader extends HTMLElement {
  connectedCallback() {
    const q = <E extends HTMLElement>(s: string) => this.querySelector<E>(s)!, all = (s: string) => this.querySelectorAll<HTMLElement>(s);
    const photo = q<HTMLImageElement>("[data-photo]"), counted = q<HTMLImageElement>("[data-counted]"), built = q<HTMLImageElement>("[data-built]"), say = q("[data-say]"), plain = say.textContent;
    const file = (name: string) => `${this.dataset.base}${name}.webp`;
    let world: World = worlds[0], rule: typeof RULES[number] | undefined;
    const draw = () => {
      all("[data-world]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.world === world.id)));
      all("[data-rule]").forEach(b => {
        const [seen, set] = world.values[b.dataset.rule as typeof RULES[number]["id"]];
        b.setAttribute("aria-pressed", String(b.dataset.rule === rule?.id)); b.querySelector("[data-in]")!.textContent = seen; b.querySelector("[data-out]")!.textContent = set;
      });
      const mask = rule && rule.id !== "bright" ? `url("${file(`${world.id}-${rule.id}`)}")` : "";
      counted.hidden = !mask; counted.style.maskImage = counted.style.webkitMaskImage = mask;
      photo.parentElement!.classList.toggle("reading", !!mask); photo.parentElement!.classList.toggle("lines", rule?.id === "upright" || rule?.id === "detail"); photo.parentElement!.classList.toggle("gray", rule?.id === "bright");
      say.textContent = rule ? rule.text : plain;
    };
    all("[data-world]").forEach(b => b.onclick = () => {
      world = worlds.find(w => w.id === b.dataset.world)!;
      photo.width = world.size[0]; photo.height = world.size[1]; photo.src = counted.src = file(`${world.id}-photo`); built.src = file(world.id);
      photo.alt = `Photograph: ${world.name}`; built.alt = `The world built from: ${world.name}`; draw();
    });
    all("[data-rule]").forEach(b => b.onclick = () => { rule = rule?.id === b.dataset.rule ? undefined : RULES.find(r => r.id === b.dataset.rule); draw(); });
  }
}
