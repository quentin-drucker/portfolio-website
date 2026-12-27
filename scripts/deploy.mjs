// Puts the finished site online: builds it, checks every link and that nothing in the gallery collides, and sends only the built files to the public site repo.
// Each run replaces the public copy with one fresh commit, so old versions and large films do not pile up there.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const target = process.env.DEPLOY_TO ?? "https://github.com/quentin-drucker/quentin-drucker.github.io.git";
const run = (cmd, args, stdio = "inherit") => execFileSync(cmd, args, { stdio, encoding: "utf8" });
if (run("git", ["status", "--porcelain", "--untracked-files=no"], "pipe").trim()) { console.error("Commit your changes first, so the public site matches a saved version."); process.exit(1); }

run(process.execPath, [process.env.npm_execpath, "run", "build"]);
const pagesWith = mark => readdirSync("dist", { recursive: true }).map(String).filter(f => f.endsWith(".html") && readFileSync(join("dist", f), "utf8").includes(mark));
const gaps = pagesWith("data-todo"), open = pagesWith("data-review");
if (gaps.length) { console.error("Not published. These pages still have gaps to fill (dashed boxes):\n  " + gaps.join("\n  ")); process.exit(1); }
run(process.execPath, ["scripts/check-links.mjs"]); run(process.execPath, ["scripts/check-gallery.mjs"]);
// .env stays out of git, so a fresh copy of the project would publish the site without its email button.
if (!pagesWith("mailto:").length) { console.error("Not published. The email button is missing: copy .env from the main project folder."); process.exit(1); }
const version = run("git", ["rev-parse", "--short", "HEAD"], "pipe").trim(), store = mkdtempSync(join(tmpdir(), "site-"));
const git = (...args) => run("git", [`--git-dir=${store}`, "--work-tree=dist", "-c", "core.autocrlf=false", "-c", "user.name=Quentin Drucker", "-c", "user.email=170393405+quentin-drucker@users.noreply.github.com", ...args]);
try {
  git("init", "-q", "-b", "main"); git("add", "-Af", "."); git("commit", "-qm", `Site ${version}`);
  git("push", "-q", "--force", target, "main");
  console.log(`Sent version ${version} to ${target}`);
} finally { rmSync(store, { recursive: true, force: true }); }
if (open.length) console.log("\nREMINDER: Quentin still has to review these pages. Each shows an open note until its <Review> line is deleted:\n  " + open.join("\n  "));
