import { cpSync, mkdirSync, rmSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const files = ["index.html", "style.css", "js/core.js", "js/app.js", "js/stego-vis.js"];

rmSync(dist, { recursive: true, force: true });
mkdirSync(join(dist, "js"), { recursive: true });

for (const file of files) {
  const from = join(root, file);
  if (!existsSync(from)) throw new Error("File mancante per la build: " + file);
  cpSync(from, join(dist, file));
}

writeFileSync(join(dist, ".nojekyll"), "");

const html = readFileSync(join(dist, "index.html"), "utf8");
const abs = [...html.matchAll(/\b(?:href|src)=["'](\/[^"']+)["']/g)].map((m) => m[1]);
if (abs.length) {
  throw new Error("Percorsi assoluti non validi per GitHub Pages: " + abs.join(", "));
}
for (const asset of ["./style.css", "./js/core.js", "./js/app.js", "./js/stego-vis.js"]) {
  if (!html.includes(asset)) throw new Error("Asset relativo mancante in index.html: " + asset);
}

console.log("Build completata in dist/ (" + files.length + " file + .nojekyll)");
