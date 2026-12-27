/**
 * STEGAN AI Crypto Lab — funzioni pure (browser + Node).
 * Formato LSB invariato: firma "STEG" (4 byte) + lunghezza uint32 BE + payload UTF-8.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.STEGAN = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const HEADER_BYTES = 8;
  const MAGIC = Object.freeze([83, 84, 69, 71]); // "STEG"
  const MAX_IMAGE_EDGE = 4096;
  const MAX_IMAGE_PIXELS = 4096 * 4096;
  const MAX_FILE_BYTES = 8 * 1024 * 1024;
  const RECOMMENDED_IMAGE_EDGE = 256;
  const ACCEPTED_IMAGE_TYPES = Object.freeze(["image/png", "image/jpeg", "image/webp", "image/gif"]);

  const textEncoder = new TextEncoder();
  const utf8Fatal = new TextDecoder("utf-8", { fatal: true });

  function fail(message) {
    throw new Error(message);
  }

  function textToBytes(s) {
    return textEncoder.encode(String(s ?? ""));
  }

  function bytesToText(bytes) {
    try {
      return utf8Fatal.decode(bytes);
    } catch {
      fail("I byte non sono testo UTF-8 valido.");
    }
  }

  function bytesToBinaryString(bytes) {
    let s = "";
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      s += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return s;
  }

  function isPrintableText(s) {
    if (!s) return true;
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      if (c === 9 || c === 10 || c === 13) continue;
      if (c < 32 || (c >= 127 && c < 160)) return false;
    }
    return true;
  }

  function b64decode(s) {
    let clean = String(s ?? "").replace(/\s/g, "");
    if (!clean) fail("Inserisci una stringa Base64.");
    if (!/^[A-Za-z0-9+/_-]*={0,2}$/.test(clean)) fail("Caratteri non validi per Base64.");
    clean = clean.replace(/-/g, "+").replace(/_/g, "/");
    if (clean.length % 4 === 1) fail("Lunghezza Base64 non valida.");
    while (clean.length % 4) clean += "=";
    let bin;
    try {
      bin = atob(clean);
    } catch {
      fail("Base64 non decodificabile.");
    }
    return bytesToText(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
  }

  function b64encode(s) {
    return btoa(bytesToBinaryString(textToBytes(s)));
  }

  function hexdecode(s) {
    const raw = String(s ?? "").trim();
    if (!raw) fail("Inserisci una stringa esadecimale.");
    const tokens = raw.split(/[\s,;:]+/).filter(Boolean);
    const parts = tokens.map((tok) => tok.replace(/^0x/i, ""));
    const h = parts.join("");
    if (!h || h.length % 2 || !/^[0-9a-f]+$/i.test(h)) {
      fail("Esadecimale non valido: servono coppie di cifre (es. 48 65 6c 6c 6f).");
    }
    return bytesToText(Uint8Array.from(h.match(/../g), (x) => parseInt(x, 16)));
  }

  function hexencode(s) {
    return [...textToBytes(s)].map((b) => b.toString(16).padStart(2, "0")).join(" ");
  }

  function binarydecode(s) {
    const raw = String(s ?? "").trim();
    if (!raw) fail("Inserisci una stringa binaria.");
    const grouped = raw.split(/[\s,]+/).filter(Boolean);
    let bits;
    if (grouped.length > 1 || (grouped.length === 1 && grouped[0].length === 8)) {
      if (grouped.some((x) => !/^[01]{8}$/.test(x))) {
        fail("Formato binario non valido: usa gruppi da 8 bit oppure una sequenza continua multipla di 8.");
      }
      bits = grouped;
    } else {
      const compact = raw.replace(/\s/g, "");
      if (!compact || compact.length % 8 || !/^[01]+$/.test(compact)) {
        fail("Formato binario non valido: usa gruppi da 8 bit oppure una sequenza continua multipla di 8.");
      }
      bits = compact.match(/.{8}/g);
    }
    return bytesToText(Uint8Array.from(bits, (x) => parseInt(x, 2)));
  }

  function binaryencode(s) {
    return [...textToBytes(s)].map((b) => b.toString(2).padStart(8, "0")).join(" ");
  }

  function urldecode(s) {
    try {
      return decodeURIComponent(String(s ?? "").replace(/\+/g, " "));
    } catch {
      fail("Sequenza URL non valida.");
    }
  }

  function urlencode(s) {
    return encodeURIComponent(String(s ?? ""));
  }

  function unicodeUnescape(s) {
    return String(s ?? "")
      .replace(/\\u\{([0-9a-fA-F]{1,6})\}/g, (_, h) => {
        const cp = parseInt(h, 16);
        if (cp > 0x10ffff) fail("Code point Unicode fuori intervallo.");
        return String.fromCodePoint(cp);
      })
      .replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
      .replace(/\\x([0-9a-fA-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
  }

  function unicodeEscape(s) {
    return [...String(s ?? "")]
      .map((c) => {
        const cp = c.codePointAt(0);
        if (cp > 0xffff) return "\\u{" + cp.toString(16) + "}";
        if (cp > 127) return "\\u" + cp.toString(16).padStart(4, "0");
        return c;
      })
      .join("");
  }

  function caesar(s, n) {
    const shift = Number(n) || 0;
    return String(s ?? "").replace(/[a-z]/gi, (c) => {
      const base = c === c.toUpperCase() ? 65 : 97;
      return String.fromCharCode((c.charCodeAt(0) - base + shift + 2600) % 26 + base);
    });
  }

  function atbash(s) {
    return String(s ?? "").replace(/[a-z]/gi, (c) => {
      const base = c === c.toUpperCase() ? 65 : 97;
      return String.fromCharCode(base + 25 - (c.charCodeAt(0) - base));
    });
  }

  function vigenere(s, key, decode) {
    const k = String(key ?? "")
      .toLowerCase()
      .replace(/[^a-z]/g, "");
    if (!k) fail("La chiave Vigenère deve contenere almeno una lettera A-Z.");
    const decrypt = decode !== false;
    let j = 0;
    return String(s ?? "").replace(/[a-z]/gi, (c) => {
      const base = c === c.toUpperCase() ? 65 : 97;
      const shift = k.charCodeAt(j++ % k.length) - 97;
      return String.fromCharCode((c.charCodeAt(0) - base + (decrypt ? -shift : shift) + 26) % 26 + base);
    });
  }

  /**
   * XOR sui byte UTF-8. Se il risultato non è UTF-8 stampabile, viene restituito
   * in esadecimale con prefisso "hex:" così il secondo passaggio resta reversibile.
   */
  function xorText(s, key) {
    if (!key) fail("Inserisci una chiave testuale.");
    const input = String(s ?? "");
    const payload = /^hex:[0-9a-fA-F\s]+$/.test(input.trim())
      ? hexToBytesLoose(input.trim().slice(4))
      : textToBytes(input);
    const keyBytes = textToBytes(key);
    const out = new Uint8Array(payload.length);
    for (let i = 0; i < payload.length; i++) out[i] = payload[i] ^ keyBytes[i % keyBytes.length];
    try {
      const text = utf8Fatal.decode(out);
      if (isPrintableText(text)) return text;
    } catch {
      /* risultato binario */
    }
    return "hex:" + [...out].map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  function hexToBytesLoose(s) {
    const h = String(s ?? "").replace(/[\s,:-]/g, "").replace(/^0x/i, "");
    if (!h || h.length % 2 || !/^[0-9a-f]+$/i.test(h)) fail("Esadecimale XOR non valido.");
    return Uint8Array.from(h.match(/../g), (x) => parseInt(x, 16));
  }

  function countOccurrences(haystack, needle) {
    if (!needle) return 0;
    let count = 0;
    let from = 0;
    while (from <= haystack.length - needle.length) {
      const at = haystack.indexOf(needle, from);
      if (at === -1) break;
      count++;
      from = at + needle.length;
    }
    return count;
  }

  function scoreEnglishItalian(s) {
    const t = String(s ?? "").toLowerCase();
    const common = [" che ", " di ", " e ", " il ", " la ", " the ", " and ", "ing", "zione", " per ", " un "];
    let score = 0;
    for (const w of common) score += countOccurrences(t, w) * w.length;
    const letters = (t.match(/[a-zàèéìòù]/g) || []).length;
    const printable = (t.match(/[a-zàèéìòù0-9 .,;:!?'"()-]/g) || []).length;
    return score + printable * 0.01 + letters * 0.001;
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function buildPayload(msgBytes) {
    if (!msgBytes || !msgBytes.length) fail("Inserisci prima il messaggio nel box 01.");
    if (msgBytes.length > 0xffffffff) fail("Messaggio troppo lungo.");
    const header = new Uint8Array(HEADER_BYTES);
    header.set(MAGIC);
    new DataView(header.buffer).setUint32(4, msgBytes.length, false);
    const payload = new Uint8Array(header.length + msgBytes.length);
    payload.set(header, 0);
    payload.set(msgBytes, header.length);
    return payload;
  }

  function availablePayloadBits(pixelData) {
    if (!pixelData || pixelData.length < 4 || pixelData.length % 4 !== 0) {
      fail("Buffer pixel non valido.");
    }
    return (pixelData.length / 4) * 3;
  }

  function embedLsb(pixelData, msgBytes) {
    const payload = buildPayload(msgBytes);
    const data = new Uint8ClampedArray(pixelData);
    const totalBits = payload.length * 8;
    const bits = availablePayloadBits(data);
    if (totalBits > bits) {
      const cap = Math.max(0, Math.floor(bits / 8) - HEADER_BYTES);
      fail("Messaggio troppo lungo (" + msgBytes.length + " byte). Capacità: " + cap + " byte.");
    }
    let bitIdx = 0;
    for (let i = 0; i < data.length && bitIdx < totalBits; i += 4) {
      for (let c = 0; c < 3 && bitIdx < totalBits; c++) {
        const byteVal = payload[bitIdx >> 3];
        const bit = (byteVal >> (7 - (bitIdx & 7))) & 1;
        data[i + c] = (data[i + c] & 0xfe) | bit;
        bitIdx++;
      }
    }
    return data;
  }

  function extractLsb(pixelData) {
    const data = pixelData;
    const maxBits = availablePayloadBits(data);
    const readBytes = (startBit, byteCount) => {
      if (byteCount < 0 || startBit < 0 || startBit + byteCount * 8 > maxBits) {
        fail("Dati insufficienti nell'immagine.");
      }
      const out = new Uint8Array(byteCount);
      let bitIdx = startBit;
      for (let b = 0; b < byteCount; b++) {
        let val = 0;
        for (let bit = 0; bit < 8; bit++) {
          const px = ((bitIdx / 3) | 0) * 4;
          const ch = bitIdx % 3;
          val = (val << 1) | (data[px + ch] & 1);
          bitIdx++;
        }
        out[b] = val;
      }
      return out;
    };
    const header = readBytes(0, HEADER_BYTES);
    for (let i = 0; i < MAGIC.length; i++) {
      if (header[i] !== MAGIC[i]) fail("Nessun messaggio STEG valido nei bit LSB di questa immagine.");
    }
    const msgLen = new DataView(header.buffer, header.byteOffset, header.byteLength).getUint32(4, false);
    const cap = Math.max(0, Math.floor(maxBits / 8) - HEADER_BYTES);
    if (msgLen < 1 || msgLen > cap) fail("Header non valido (lunghezza " + msgLen + ").");
    return bytesToText(readBytes(HEADER_BYTES * 8, msgLen));
  }

  function payloadCapacity(width, height) {
    const w = Number(width) || 0;
    const h = Number(height) || 0;
    if (w <= 0 || h <= 0) return 0;
    return Math.max(0, Math.floor((w * h * 3) / 8) - HEADER_BYTES);
  }

  function validateImageMetrics(width, height, fileBytes) {
    if (fileBytes != null && fileBytes > MAX_FILE_BYTES) {
      fail("Immagine troppo grande (max 8 MB).");
    }
    if (!width || !height) fail("Dimensioni immagine non valide.");
    if (width > MAX_IMAGE_EDGE || height > MAX_IMAGE_EDGE) {
      fail("Immagine troppo grande: lato massimo " + MAX_IMAGE_EDGE + " px.");
    }
    if (width * height > MAX_IMAGE_PIXELS) {
      fail("Immagine troppo grande: massimo " + MAX_IMAGE_PIXELS.toLocaleString("it-IT") + " pixel.");
    }
    if (payloadCapacity(width, height) < 1) {
      fail("Immagine troppo piccola per contenere un header STEG.");
    }
  }

  function hasTransparentPixels(pixelData) {
    for (let i = 3; i < pixelData.length; i += 4) {
      if (pixelData[i] !== 255) return true;
    }
    return false;
  }

  function shannonEntropy(s) {
    const text = String(s ?? "");
    if (!text) return 0;
    const freq = new Map();
    for (const ch of text) freq.set(ch, (freq.get(ch) || 0) + 1);
    let entropy = 0;
    for (const count of freq.values()) {
      const p = count / text.length;
      entropy -= p * Math.log2(p);
    }
    return entropy;
  }

  function analyzeText(input) {
    const s = String(input ?? "");
    const items = [];
    const notes = [];
    if (!s.trim()) return { items, notes, empty: true };

    const compact = s.trim().replace(/\s/g, "");
    if (/^[A-Za-z0-9+/_-]+={0,2}$/.test(compact) && compact.length >= 8 && compact.length % 4 !== 1) {
      try {
        items.push(["Possibile Base64", "Decodifica valida: " + b64decode(s).slice(0, 180)]);
      } catch {
        /* non UTF-8 o Base64 spurio */
      }
    }
    if (/^(?:[0-9a-fA-F]{2}[\s,:-]*){4,}$/.test(s.trim()) || /^(?:0x)?[0-9a-fA-F]{8,}$/i.test(compact)) {
      try {
        items.push(["Possibile esadecimale", "Decodifica: " + hexdecode(s).slice(0, 180)]);
      } catch {
        /* ignore */
      }
    }
    if (/^(?:[01]{8}[\s,]*){4,}$/.test(s.trim()) || (/^[01\s]+$/.test(s.trim()) && compact.length >= 32 && compact.length % 8 === 0)) {
      try {
        items.push(["Possibile binario", "Decodifica: " + binarydecode(s).slice(0, 180)]);
      } catch {
        /* ignore */
      }
    }
    if (/%[0-9a-f]{2}/i.test(s)) {
      try {
        items.push(["Escape URL", "Decodifica: " + urldecode(s).slice(0, 180)]);
      } catch {
        /* ignore */
      }
    }
    const sample = s.length > 8000 ? s.slice(0, 8000) : s;
    if (/[A-Za-z]/.test(sample)) {
      const ranked = Array.from({ length: 26 }, (_, i) => {
        const text = caesar(sample, -i);
        return { shift: i, text, score: scoreEnglishItalian(text) };
      }).sort((a, b) => b.score - a.score);
      const best = ranked[0];
      const base = ranked.find((x) => x.shift === 0);
      if (best && base && best.shift !== 0 && best.score > base.score * 1.15 + 0.05) {
        items.push([
          "Cesare — ipotesi (non una prova)",
          ranked
            .slice(0, 3)
            .map((x) => "Shift " + x.shift + ": " + x.text.slice(0, 110))
            .join("\n"),
        ]);
      }
    }

    const freq = (s.match(/[A-Za-z]/g) || []).length;
    const unique = new Set(s.replace(/\s/g, "")).size;
    const entropy = shannonEntropy(s);
    items.push([
      "Statistiche",
      "Caratteri: " +
        s.length +
        " · Lettere: " +
        freq +
        " · Simboli distinti (senza spazi): " +
        unique +
        " · Rapporto lettere: " +
        (s.length ? ((freq / s.length) * 100).toFixed(1) : 0) +
        "% · Entropia: " +
        entropy.toFixed(2) +
        " bit",
    ]);
    if (s.length > 40 && freq / Math.max(s.length, 1) < 0.35) {
      notes.push("Molti simboli o poche lettere: potrebbe trattarsi di dati codificati o binari, non è una prova.");
    }
    if (/^[A-Fa-f0-9]{32}$/.test(compact)) notes.push("Lunghezza compatibile con MD5 (128 bit). Identificazione solo per formato.");
    if (/^[A-Fa-f0-9]{40}$/.test(compact)) notes.push("Lunghezza compatibile con SHA-1 (160 bit). Un hash non è decifrabile.");
    if (/^[A-Fa-f0-9]{64}$/.test(compact)) notes.push("Lunghezza compatibile con SHA-256 (256 bit). Altri algoritmi possono avere la stessa lunghezza.");
    return { items, notes, empty: false };
  }

  async function sha256Hex(s) {
    if (!globalThis.crypto || !globalThis.crypto.subtle) {
      fail("SHA-256 non disponibile in questo contesto. Apri la pagina su localhost o HTTPS.");
    }
    const digest = await crypto.subtle.digest("SHA-256", textToBytes(s));
    return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  function convertEncoding(type, s) {
    if (type === "base64") return b64decode(s);
    if (type === "hex") return hexdecode(s);
    if (type === "url") return urldecode(s);
    if (type === "binary") return binarydecode(s);
    if (type === "unicode") return unicodeUnescape(s);
    if (type === "base64encode") return b64encode(s);
    if (type === "hexencode") return hexencode(s);
    if (type === "urlencode") return urlencode(s);
    if (type === "binaryencode") return binaryencode(s);
    if (type === "unicodeescape") return unicodeEscape(s);
    fail("Conversione sconosciuta.");
  }

  function amplifyLsb(pixelData, width, height) {
    const out = new Uint8ClampedArray(pixelData.length);
    for (let i = 0; i < pixelData.length; i += 4) {
      out[i] = (pixelData[i] & 1) * 255;
      out[i + 1] = (pixelData[i + 1] & 1) * 255;
      out[i + 2] = (pixelData[i + 2] & 1) * 255;
      out[i + 3] = 255;
    }
    return { data: out, width, height };
  }

  function lsbHeatmap(pixelData, width, height) {
    const out = new Uint8ClampedArray(pixelData.length);
    for (let i = 0; i < pixelData.length; i += 4) {
      const score = (pixelData[i] & 1) + (pixelData[i + 1] & 1) + (pixelData[i + 2] & 1);
      if (score === 0) {
        out[i] = 0;
        out[i + 1] = 0;
        out[i + 2] = 0;
      } else if (score === 1) {
        out[i] = 30;
        out[i + 1] = 80;
        out[i + 2] = 200;
      } else if (score === 2) {
        out[i] = 40;
        out[i + 1] = 200;
        out[i + 2] = 90;
      } else {
        out[i] = 240;
        out[i + 1] = 60;
        out[i + 2] = 40;
      }
      out[i + 3] = 255;
    }
    return { data: out, width, height };
  }

  function differenceAmplified(orig, stego, gain) {
    if (orig.length !== stego.length) fail("Le immagini da confrontare hanno dimensioni diverse.");
    const out = new Uint8ClampedArray(orig.length);
    let changed = 0;
    const g = gain == null ? 255 : gain;
    for (let i = 0; i < orig.length; i += 4) {
      const dr = Math.abs(orig[i] - stego[i]);
      const dg = Math.abs(orig[i + 1] - stego[i + 1]);
      const db = Math.abs(orig[i + 2] - stego[i + 2]);
      if (dr || dg || db) changed++;
      out[i] = Math.min(255, dr * g);
      out[i + 1] = Math.min(255, dg * g);
      out[i + 2] = Math.min(255, db * g);
      out[i + 3] = 255;
    }
    return { data: out, changed };
  }

  return {
    HEADER_BYTES,
    MAGIC,
    MAX_IMAGE_EDGE,
    MAX_FILE_BYTES,
    RECOMMENDED_IMAGE_EDGE,
    ACCEPTED_IMAGE_TYPES,
    textToBytes,
    bytesToText,
    bytesToBinaryString,
    isPrintableText,
    b64decode,
    b64encode,
    hexdecode,
    hexencode,
    binarydecode,
    binaryencode,
    urldecode,
    urlencode,
    unicodeUnescape,
    unicodeEscape,
    caesar,
    atbash,
    vigenere,
    xorText,
    scoreEnglishItalian,
    escapeHtml,
    buildPayload,
    embedLsb,
    extractLsb,
    payloadCapacity,
    validateImageMetrics,
    hasTransparentPixels,
    shannonEntropy,
    analyzeText,
    sha256Hex,
    convertEncoding,
    amplifyLsb,
    lsbHeatmap,
    differenceAmplified,
  };
});
