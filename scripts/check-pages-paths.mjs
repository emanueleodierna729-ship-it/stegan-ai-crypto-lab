import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const html = readFileSync(join(root, "index.html"), "utf8");
const css = readFileSync(join(root, "style.css"), "utf8");

const bad = [];
for (const match of html.matchAll(/\b(?:href|src)=["']([^"']+)["']/g)) {
  const url = match[1];
  if (url.startsWith("data:")) continue;
  if (url.startsWith("/")) bad.push("index.html -> " + url);
  if (url.includes("stegan-ai-crypto-lab")) bad.push("index.html hardcoda il base path: " + url);
}
for (const match of css.matchAll(/url\((['"]?)(\/[^)'"]+)\1\)/g)) {
  bad.push("style.css -> " + match[2]);
}

if (bad.length) {
  console.error("Percorsi non compatibili con GitHub Pages su /stegan-ai-crypto-lab/:");
  for (const item of bad) console.error(" - " + item);
  process.exit(1);
}

console.log("Percorsi relativi OK per GitHub Pages (/stegan-ai-crypto-lab/).");
