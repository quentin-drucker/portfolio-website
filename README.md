# Quentin Drucker's portfolio

**[Visit the site](https://quentin-drucker.github.io/)**

Every project is an object standing on raked sand, in an endless ring that turns around you. Drag the sand to rake it, turn the ring to look around, and open an object to read about it.

![The gallery: five projects standing on raked sand](public/preview.jpg)

[![Every project as an object on its own color of sand](.github/all-work.jpg)](https://quentin-drucker.github.io/work/)

**[Search all of them by name, topic or tool](https://quentin-drucker.github.io/work/)**

- **The ring never gets heavier.** Only the objects near the front are loaded, so it can hold any number of projects. Most objects are built from code and have no model file to download.
- **The sand is a shader.** Its grooves bend around whatever stands in it, and your strokes are drawn into the same pattern.
- **It can be heard.** Sand hisses under the rake and drags as the ring turns, a light wind comes and goes, and buttons press softly into the sand. Sound is on unless a visitor has switched it off, and starts with their first click, tap or key, because browsers allow nothing earlier. The sand and wind are made in code and follow the speed of what moves (`src/scripts/sound.ts`). Every project has a sound of its own, such as bubbles for the fish tank (`src/scripts/voices.ts`). It plays once, when the project is opened, and never while the ring passes by. Pointing at the sound button says what is heard. Most are short recordings in `src/assets/sounds/`; to add one, put an MP3 there and add a `take(…)` line to the table in `src/scripts/voices.ts`.
- **The opening screen** (`src/components/Dawn.astro`, `src/scripts/dawn.ts`) covers the first page of a visit, on Home and the gallery, until everything in view stands. It has a Skip button and leaves after 20 seconds at most.
- **It works without 3D.** Every page is plain HTML first. Without WebGL, the gallery is a list of links. It can be used with a keyboard, and it respects reduced motion.
- **The figures run on real results.** The charts and replays come from each project's recorded data, and the export scripts stop if the numbers do not match.

Built with Astro, TypeScript and three.js.

## Run it

Needs Node.js 22.23.4 or later.

```
npm install
npm run dev            # work on it
npm run build          # type check, build to dist/, check the site's own links
npm run check:links    # after a build: also test every link to other sites
npm test               # check the CARLA replays against the recorded results, the search, and that every project has a sound
```

## Add a project

Add one `.mdx` file to `src/content/projects/`. The top of the file holds the name, note, description, order, links and color; `src/content.config.ts` lists every field, and the build stops if one is missing or a link is not a full address.

- **Areas:** the ring is grouped into the areas in `src/areas.ts`. A project finds its own from its file: `senior: true` (with `years`, for its brass plate), then research, then the first of its `kinds` that is an area. Everything else it counts as is shown as tags on the gallery label, its page and All work. `src/scripts/signs.ts` makes each area's sign, fence and plates. **Fences stand still; only a project and its own plate or plaque come forward when it is centered.** So never attach anything to a project that reaches past its pedestal, or it will cut through its neighbor. After changing an object, sign or fence, run `npm run build` and `npm run check:gallery`: it turns the ring and names anything that passes through something else. `npm run deploy` stops if it finds one.
- **Outside links** open in a new tab on their own (`src/middleware.ts`).
- **Name and mist on the opening page:** `python scripts/make-opening.py` (needs numpy and Pillow) draws both. After changing the letters, update the two heights in the `writeName` calls in `src/scripts/scene.ts` if the picture sizes it prints have changed.
- **Stones:** `scripts/make-stones.py` sculpts and bakes them in Blender. Then save `tone.npy` and `normal.npy` as 1536 x 1152 WebP (quality 70) in `public/textures/stones-Diffuse.webp` and `stones-nor_gl.webp`, and pack the model with `npx @gltf-transform/cli meshopt stones.glb public/models/stones.glb`.
- **The garden:** `src/scripts/garden.ts` holds the hours of the day (`HOURS`), the mountains and what grows where (`grow`); `src/scripts/plinths.ts` carves the pedestals.
- **How much to write:** match the work. Research, class projects with results, and anything that took weeks get a case study with a figure drawn from its real data, like Catan and Pandemic. A small toy gets a short page.
- **AI:** `ai: true` adds the line "I used AI to speed up development." to the side panel. Leave it out where the page already says more.
- **A short page:** write a few paragraphs, with a picture from `src/assets/toys` or a `<Film>` at the top. `feed-the-fish.mdx` is the model. Films start silently when a visitor reaches them. `sections` marks parts of a film on its time bar, as `[seconds, title]`. If the file is over about 15 MB, add a 540p copy in `public/media/small` and name it in `small`, for phones and slow connections. If the film has sound, `level` (0 to 1) sets its starting volume: aim for about -20 LUFS overall, with no moment above -13. Set `course: true` if it was made for a class.
- **A case study:** use `##` headings. The page then gets the full-width layout. `learning-to-swerve.mdx` and `carcassonne-research-lab.mdx` are the models.
- **Only a link:** set `external`, and it appears in All work.
- **An object in the gallery:** every project gets one. Add its name to the `object` list in `src/content.config.ts` and its size to `EX` in `src/scripts/scene.ts`. Build a small one from simple shapes in `src/scripts/toys.ts`, which costs no download; load a model in `make` only for a major project, and compress it first (`npx @gltf-transform/cli optimize in.glb out.glb --compress meshopt`). Set `glow` in its text file to the color its block takes when it is centered. The gallery is an endless ring: only the objects near the front are loaded, so it can hold any number.

- **The bar that says a page goes on:** it appears by itself. A case study can set its wording with `more`, such as "See the photographs".
- **A prize:** `award: 1st place` adds a blue ribbon to its tags, its page, its picture on All work and its pedestal. Say what it won in `note`, which stands beside the ribbon.
- **Its place on All work:** set `kinds` to one or more of research, games, toys, art and tools, which are the filters and its tags, and `course: true` if it was made for a class. The search already reads the name, description, credits and page text, and forgives spelling mistakes (`src/scripts/find.ts`); in `find`, add other words people may type, such as "wordle" for a word game. `npm test` checks the search after a build.
- **Search engines:** the hidden labels come from the same fields (`src/facts.ts`). If you made it with someone, put their name in `partner` as well as `made`.
- **A link preview:** after a build, `node scripts/make-previews.mjs <file name without .mdx>` photographs the object for shared links, and its tile on All work is cut from the same picture. It also remakes the picture of all projects at the top of this file. Until then the page uses the gallery picture. With no name it redoes them all.

Link to files on GitHub with `blob/HEAD/`, never a branch name, so the link survives a renamed branch. Run `npm run check:links` before publishing.

## Settings

`SITE_URL` and `BASE_PATH` set the address it is built for. `CONTACT_EMAIL` in `.env` adds the email to the About page and the résumé; publishing stops without it.

## Put it online

Commit, then run `npm run deploy`. It builds the site, stops if a link is dead, and sends only the built files to the public repo `quentin-drucker/quentin-drucker.github.io`, which GitHub Pages serves at https://quentin-drucker.github.io/.

## Open reviews

None open.

`npm run deploy` lists every page that still has a `<Review>` note.

## The data in the figures

`python -X utf8 scripts/export-swerve.py <path to the CARLA project>` rebuilds `src/data/swerve.json` and `public/data/swerve/`. It stops if the outcomes differ from the paper.

`python -X utf8 scripts/export-carcassonne.py <path to the Carcassonne project>` rebuilds `src/data/carcassonne.json`. It stops if the raw games or win shares differ from the published ones.

`python -B scripts/export-studies.py <Catan project> <Pandemic project>` rebuilds `src/data/catan.json` and `src/data/pandemic.json`. It stops if the averages, wins or win rates differ from the published ones.

`<senior project>/.venv/Scripts/python.exe -X utf8 scripts/export-worlds.py <senior project>` rebuilds `src/data/worlds.json` and the pictures in `public/media/worlds`. It stops if the analyzer's measurements differ from the ones each world was built with. The seven sample photographs there are by unknown photographers.

`python -X utf8 scripts/export-claus.py <path to the game>` rebuilds `src/data/claus.json` from the recorded bot matches. It stops if they differ from the game's own balance record. The film and pictures in `public/media/claus` were captured from the game while the same bots played.

`node scripts/export-streets.mjs <street-names project>` rebuilds `src/data/streets.json`, the piece of the Seattle map on the gallery object. It stops if the totals the project page quotes have changed.

`src/components/jelly/physics.js` and `shapes.js` are unchanged copies from the poke-the-jelly repository, so the figure runs the toy's real simulation. Copy them again if the toy changes. The film is the toy's own trailer.

`node scripts/export-land.mjs <path to slow-motion-internet>` rebuilds `src/data/land.json`, the coastlines on the Slow-Motion Internet globe.

`python scripts/turn-globe.py <path to window-through-the-earth>` rebuilds `src/assets/toys/earth-through-spain.webp`, the satellite map on the Window Through the Earth globe, turned so that its poles are the two ends of the shaft.

`src/assets/toys/portrait-in-letters.webp`, the page in the Every Pixel a Letter typewriter, was saved from that app: its first sample on black paper, with Detail at 52. To redo it, save the image there and shrink it to 720 pixels wide.

`python -X utf8 scripts/import-photographs.py <folder with the edited photographs>` makes the site's copies in `src/assets/photographs`. To add one, name it in that script, run it, then place it in a row in `src/content/projects/photographs.mdx`.

## Credits and rights

Credits for the 3D models and textures are on the site's [About page](https://quentin-drucker.github.io/about/), and each project page credits its own sources. The seven sample landscape photographs in `public/media/worlds` are by unknown photographers.

My writing, photographs and artwork are not licensed for reuse. Please ask first.
