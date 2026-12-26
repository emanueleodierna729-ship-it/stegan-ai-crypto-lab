import { createServer } from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { extname, join, normalize, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import assert from "node:assert/strict";

const require = createRequire(import.meta.url);
const puppeteer = require("puppeteer-core");

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const prefix = "/stegan-ai-crypto-lab";
const chromeCandidates = [
  process.env.CHROME_PATH,
  "/usr/local/bin/google-chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/google-chrome-stable",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
].filter(Boolean);
const chrome = chromeCandidates.find((p) => existsSync(p));

const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
};

function startServer() {
  const server = createServer((req, res) => {
    const url = new URL(req.url || "/", "http://127.0.0.1");
    let path = decodeURIComponent(url.pathname);
    if (!path.startsWith(prefix + "/") && path !== prefix) {
      res.writeHead(404);
      res.end("Not found");
      return;
    }
    let rel = path === prefix ? "index.html" : path.slice(prefix.length + 1) || "index.html";
    if (rel.endsWith("/")) rel += "index.html";
    const file = normalize(join(dist, rel));
    if (!file.startsWith(dist) || !existsSync(file) || !statSync(file).isFile()) {
      res.writeHead(404);
      res.end("Not found");
      return;
    }
    res.writeHead(200, { "Content-Type": types[extname(file)] || "application/octet-stream" });
    res.end(readFileSync(file));
  });
  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => resolve(server));
  });
}

async function main() {
  if (!chrome) throw new Error("Chrome/Chromium non trovato per i test e2e.");
  if (!existsSync(join(dist, "index.html"))) {
    throw new Error("Esegui prima npm run build");
  }
  const server = await startServer();
  const { port } = server.address();
  const base = "http://127.0.0.1:" + port + prefix + "/";

  const browser = await puppeteer.launch({
    executablePath: chrome,
    headless: true,
    args: ["--no-sandbox", "--disable-gpu"],
  });

  try {
    const page = await browser.newPage();
    const failed = [];
    page.on("requestfailed", (req) => failed.push(req.url() + " " + req.failure()?.errorText));
    page.on("response", (res) => {
      if (res.status() >= 400 && !res.url().endsWith("/favicon.ico")) {
        failed.push(res.url() + " HTTP " + res.status());
      }
    });

    const resp = await page.goto(base, { waitUntil: "networkidle0" });
    assert.equal(resp.status(), 200);
    assert.equal(await page.title(), "STEGAN AI — Crypto Lab");

    for (const asset of ["style.css", "js/core.js", "js/app.js", "js/stego-vis.js"]) {
      const r = await page.goto(base + asset, { waitUntil: "networkidle0" });
      assert.equal(r.status(), 200, asset);
    }
    await page.goto(base, { waitUntil: "networkidle0" });

    await page.type("#source", "Ciao è — Δ");
    await page.click("#analyze");
    await page.waitForFunction(() => document.getElementById("diagnostics").innerText.includes("Statistiche"));

    await page.select("#encodingType", "base64encode");
    await page.click("#decode");
    const b64 = await page.$eval("#decodeText", (el) => el.textContent);
    assert.match(b64, /^[A-Za-z0-9+/=]+$/);
    await page.click("#useResult");
    await page.select("#encodingType", "base64");
    await page.click("#decode");
    assert.equal(await page.$eval("#decodeText", (el) => el.textContent), "Ciao è — Δ");

    await page.click('.tab[data-tab="hash"]');
    await page.click("#sha");
    await page.waitForFunction(() => /^[0-9a-f]{64}$/.test(document.getElementById("decodeText").textContent || ""));

    await page.evaluate(() => {
      document.querySelector('.tab[data-tab="classical"]').click();
    });
    await page.$eval("#source", (el) => {
      el.value = "Ciao";
    });
    await page.select("#cipherType", "rot13");
    await page.click("#runCipher");
    const rot = await page.$eval("#decodeText", (el) => el.textContent);
    await page.$eval("#source", (el, v) => {
      el.value = v;
    }, rot);
    await page.click("#runCipher");
    assert.equal(await page.$eval("#decodeText", (el) => el.textContent), "Ciao");

    const pngPath = join(root, "dist", "..", "tests", "_e2e.png");
    await page.evaluate(async () => {
      const canvas = document.createElement("canvas");
      canvas.width = 32;
      canvas.height = 32;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#336699";
      ctx.fillRect(0, 0, 32, 32);
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
      const buf = await blob.arrayBuffer();
      window.__pngBytes = Array.from(new Uint8Array(buf));
    });
    const bytes = await page.evaluate(() => window.__pngBytes);
    const { writeFileSync } = await import("node:fs");
    writeFileSync(pngPath, Buffer.from(bytes));

    await page.evaluate(() => {
      document.querySelector('.tab[data-tab="stego"]').click();
    });
    const input = await page.$("#stegoFile");
    await input.uploadFile(pngPath);
    await page.waitForFunction(() => document.getElementById("stegoInfo").textContent.includes("Immagine caricata"));

    await page.$eval("#source", (el) => {
      el.value = "Messaggio segreto è";
    });
    await page.click("#stegoEncode");
    await page.waitForFunction(() => (document.getElementById("decodeText").textContent || "").includes("Messaggio nascosto"));
    await page.click("#stegoDecode");
    await page.waitForFunction(() => document.getElementById("decodeText").textContent === "Messaggio segreto è");

    await page.click("#btnAmplifyLsb");
    await page.waitForFunction(() => document.getElementById("visTitleA").textContent.includes("LSB"));

    const unexpected = failed.filter((item) => !item.includes("/style.css HTTP 404"));
    const rootAsset = await page.goto("http://127.0.0.1:" + port + "/style.css");
    assert.equal(rootAsset.status(), 404, "gli asset non devono stare sulla root del dominio");

    assert.deepEqual(unexpected, []);
    console.log("E2E OK su base path " + prefix + "/");
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
