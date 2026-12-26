"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync, existsSync } = require("node:fs");
const { join } = require("node:path");

const root = join(__dirname, "..");

describe("GitHub Pages paths", () => {
  it("index.html usa solo asset relativi", () => {
    const html = readFileSync(join(root, "index.html"), "utf8");
    const urls = [...html.matchAll(/\b(?:href|src)=["']([^"']+)["']/g)].map((m) => m[1]);
    for (const url of urls) {
      if (url.startsWith("data:")) continue;
      assert.equal(url.startsWith("/"), false, url);
      assert.equal(url.includes("://"), false, url);
    }
    for (const asset of ["./style.css", "./js/core.js", "./js/app.js", "./js/stego-vis.js"]) {
      assert.ok(html.includes(asset), asset);
      assert.equal(existsSync(join(root, asset.replace("./", ""))), true, asset);
    }
  });
});
