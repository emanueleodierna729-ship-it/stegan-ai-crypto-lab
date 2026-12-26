"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const S = require("../js/core.js");

function blankPixels(width, height, fill) {
  const pixels = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < pixels.length; i += 4) {
    pixels[i] = fill ? fill[0] : (i * 17) & 255;
    pixels[i + 1] = fill ? fill[1] : (i * 31) & 255;
    pixels[i + 2] = fill ? fill[2] : (i * 13) & 255;
    pixels[i + 3] = 255;
  }
  return pixels;
}

describe("codifiche", () => {
  it("Base64 roundtrip con Unicode", () => {
    const t = "Ciao è — Δ";
    assert.equal(S.b64decode(S.b64encode(t)), t);
  });

  it("Base64 URL-safe e senza padding", () => {
    const enc = S.b64encode("?>");
    assert.equal(S.b64decode(enc.replace(/\+/g, "-").replace(/\//g, "_")), "?>");
    assert.equal(S.b64decode(S.b64encode("ab").replace(/=+$/, "")), "ab");
  });

  it("Base64 di 120000 caratteri è senza overflow", () => {
    const t = "è".repeat(120000);
    assert.equal(S.b64decode(S.b64encode(t)), t);
  });

  it("Base64 rifiuta input vuoto, caratteri invalidi e UTF-8 rotto", () => {
    assert.throws(() => S.b64decode(""), /Base64/);
    assert.throws(() => S.b64decode("@@@@"), /Base64/);
    assert.throws(() => S.b64decode(Buffer.from([0xff, 0xfe, 0xfd]).toString("base64")), /UTF-8/);
  });

  it("Hex UTF-8 con prefissi 0x per token", () => {
    const t = "àèì";
    const enc = S.hexencode(t);
    assert.equal(S.hexdecode(enc), t);
    assert.equal(S.hexdecode("0x" + enc.replace(/ /g, "")), t);
    assert.equal(S.hexdecode("0x48 0x65 0x6c 0x6c 0x6f"), "Hello");
  });

  it("Hex rifiuta stringhe dispari o vuote", () => {
    assert.throws(() => S.hexdecode(""), /esadecimale/i);
    assert.throws(() => S.hexdecode("abc"), /Esadecimale/);
  });

  it("Binario a gruppi e continuo", () => {
    assert.equal(S.binarydecode("01001000 01100101 01101100 01101100 01101111"), "Hello");
    assert.equal(S.binarydecode("0100100001100101011011000110110001101111"), "Hello");
    assert.equal(S.binarydecode(S.binaryencode("Ciao è")), "Ciao è");
  });

  it("URL encode/decode e Unicode escape", () => {
    assert.equal(S.urldecode(S.urlencode("a b+è")), "a b+è");
    assert.throws(() => S.urldecode("%E0%A4%A"), /URL/);
    assert.equal(S.unicodeUnescape(S.unicodeEscape("è Δ 😀")), "è Δ 😀");
    assert.equal(S.unicodeUnescape("\\u0041\\x42"), "AB");
  });
});

describe("cifrari", () => {
  it("ROT13 e Atbash sono involuzioni", () => {
    const t = "Ciao Mondo";
    assert.equal(S.caesar(S.caesar(t, 13), 13), t);
    assert.equal(S.atbash(S.atbash(t)), t);
  });

  it("Cesare gestisce wrap e shift negativi", () => {
    assert.equal(S.caesar("Zebra", 1), "Afcsb");
    assert.equal(S.caesar("a", -1), "z");
  });

  it("Vigenère cifra e decifra", () => {
    const t = "Attacco all alba";
    const enc = S.vigenere(t, "lemon", false);
    assert.equal(enc, "Lxfopns mzy lpno");
    assert.equal(S.vigenere(enc, "lemon", true), t);
    assert.throws(() => S.vigenere("abc", "123", true), /Vigenère/);
  });

  it("XOR UTF-8 è reversibile anche con accenti e output hex", () => {
    const t = "perché è così";
    const once = S.xorText(t, "chiave");
    assert.equal(S.xorText(once, "chiave"), t);
    const bin = S.xorText("hello", "\u0001");
    assert.equal(S.xorText(bin, "\u0001"), "hello");
    assert.throws(() => S.xorText("abc", ""), /chiave/);
    assert.equal(S.xorText(S.xorText("hex:not-binary", "k"), "k"), "hex:not-binary");
  });
});

describe("LSB STEG", () => {
  it("header: firma STEG e lunghezza non si sovrappongono", () => {
    const payload = S.buildPayload(S.textToBytes("A"));
    assert.deepEqual([...payload.slice(0, 4)], [83, 84, 69, 71]);
    assert.equal(payload[4], 0);
    assert.equal(payload[7], 1);
  });

  it("nasconde ed estrae UTF-8, modifica solo LSB RGB", () => {
    const pixels = blankPixels(16, 16);
    const original = new Uint8ClampedArray(pixels);
    const msg = "Ciao è — Δ STEG";
    const embedded = S.embedLsb(pixels, S.textToBytes(msg));
    for (let i = 0; i < original.length; i++) {
      if (i % 4 === 3) assert.equal(embedded[i], original[i]);
      else assert.equal(embedded[i] & 0xfe, original[i] & 0xfe);
    }
    assert.equal(S.extractLsb(embedded), msg);
  });

  it("capacità 8×8 = 16 byte, riempimento esatto e overflow", () => {
    assert.equal(S.payloadCapacity(8, 8), 16);
    const pixels = blankPixels(8, 8, [10, 20, 30]);
    const exact = "x".repeat(16);
    assert.equal(S.extractLsb(S.embedLsb(pixels, S.textToBytes(exact))), exact);
    assert.throws(() => S.embedLsb(pixels, S.textToBytes("x".repeat(17))), /troppo lungo/);
  });

  it("rifiuta immagini senza firma, corte o con header corrotto", () => {
    assert.throws(() => S.extractLsb(blankPixels(16, 16)), /STEG/);
    assert.throws(() => S.extractLsb(blankPixels(2, 2)), /insufficienti|pixel/);
    const embedded = S.embedLsb(blankPixels(16, 16), S.textToBytes("ok"));
    embedded[0] ^= 1;
    assert.throws(() => S.extractLsb(embedded), /STEG/);
    const again = S.embedLsb(blankPixels(16, 16), S.textToBytes("ok"));
    // flip bits of length field (bits 32-63)
    for (let bit = 32; bit < 64; bit++) {
      const px = ((bit / 3) | 0) * 4;
      const ch = bit % 3;
      again[px + ch] ^= 1;
    }
    assert.throws(() => S.extractLsb(again), /Header non valido|UTF-8|STEG/);
  });

  it("rifiuta payload vuoto e capacità negativa su immagini nulle", () => {
    assert.throws(() => S.buildPayload(new Uint8Array()), /messaggio/);
    assert.equal(S.payloadCapacity(0, 0), 0);
    assert.equal(S.payloadCapacity(1, 1), 0);
  });
});

describe("analisi e hash", () => {
  it("analyzeText scrive le statistiche", () => {
    const result = S.analyzeText("Il cane e il gatto sono in casa con la famiglia");
    assert.equal(result.empty, false);
    assert.ok(result.items.some(([title]) => title === "Statistiche"));
  });

  it("analyzeText riconosce Base64 UTF-8", () => {
    const result = S.analyzeText(S.b64encode("Ciao è — Δ"));
    assert.ok(result.items.some(([title]) => title === "Possibile Base64"));
  });

  it("analyzeText resta rapida su testi lunghi", () => {
    const long = ("Il cane e il gatto sono in casa. ").repeat(4000);
    const t0 = Date.now();
    const result = S.analyzeText(long);
    assert.equal(result.empty, false);
    assert.ok(Date.now() - t0 < 1500);
  });

  it("SHA-256 di abc", async () => {
    assert.equal(
      await S.sha256Hex("abc"),
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
    );
  });

  it("escapeHtml neutralizza markup", () => {
    assert.equal(S.escapeHtml('<img src=x onerror=alert(1)>'), "&lt;img src=x onerror=alert(1)&gt;");
  });
});

describe("forense e limiti immagine", () => {
  it("amplify/heatmap/diff producono buffer coerenti", () => {
    const orig = blankPixels(16, 16, [10, 20, 30]);
    const stego = S.embedLsb(orig, S.textToBytes("A"));
    const amp = S.amplifyLsb(stego, 16, 16);
    assert.equal(amp.data.length, stego.length);
    const heat = S.lsbHeatmap(stego, 16, 16);
    assert.equal(heat.data[3], 255);
    const diff = S.differenceAmplified(orig, stego, 255);
    assert.ok(diff.changed > 0);
  });

  it("validateImageMetrics rifiuta file e lati eccessivi", () => {
    assert.throws(() => S.validateImageMetrics(9000, 10, 100), /lato massimo/);
    assert.throws(() => S.validateImageMetrics(10, 10, S.MAX_FILE_BYTES + 1), /15 MB/);
    assert.throws(() => S.validateImageMetrics(2, 2, 100), /troppo piccola/);
    S.validateImageMetrics(32, 32, 1000);
  });
});
