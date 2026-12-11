(() => {
  "use strict";

  // ─── DOM ───────────────────────────────────────────────────────────────
  const $ = (sel) => document.querySelector(sel);
  const inputEl = $("#input");
  const outputEl = $("#output");
  const analysisEl = $("#analysis-results");
  const inputStats = $("#input-stats");

  // ─── Helpers ───────────────────────────────────────────────────────────
  function getInput() {
    return inputEl.value.trim();
  }

  function setOutput(text) {
    outputEl.textContent = text;
  }

  function setOutputHTML(html) {
    outputEl.innerHTML = html;
  }

  function updateStats() {
    const t = inputEl.value;
    inputStats.textContent = `${t.length} caratteri · ${t.split(/\s+/).filter(Boolean).length} parole`;
  }

  inputEl.addEventListener("input", updateStats);
  updateStats();

  // ─── Character frequency / entropy ─────────────────────────────────────
  function charStats(text) {
    const freq = {};
    let letters = 0, digits = 0, spaces = 0, others = 0;
    for (const c of text) {
      freq[c] = (freq[c] || 0) + 1;
      if (/[a-zA-ZàèéìòùÀÈÉÌÒÙ]/.test(c)) letters++;
      else if (/\d/.test(c)) digits++;
      else if (/\s/.test(c)) spaces++;
      else others++;
    }
    // Shannon entropy
    let entropy = 0;
    const len = text.length || 1;
    for (const c in freq) {
      const p = freq[c] / len;
      entropy -= p * Math.log2(p);
    }
    return { letters, digits, spaces, others, entropy: entropy.toFixed(2), unique: Object.keys(freq).length };
  }

  // ─── Detection heuristics ──────────────────────────────────────────────
  function isBase64(s) {
    if (!s || s.length < 4) return { ok: false, score: 0 };
    const cleaned = s.replace(/\s/g, "");
    if (!/^[A-Za-z0-9+/]*={0,2}$/.test(cleaned)) return { ok: false, score: 0 };
    if (cleaned.length % 4 !== 0) return { ok: false, score: 0.3 };
    try {
      atob(cleaned);
      // printable ratio after decode
      const decoded = atob(cleaned);
      const printable = [...decoded].filter(c => {
        const code = c.charCodeAt(0);
        return (code >= 32 && code <= 126) || code === 9 || code === 10 || code === 13;
      }).length;
      const ratio = printable / (decoded.length || 1);
      return { ok: ratio > 0.7, score: Math.min(0.95, 0.5 + ratio * 0.5), decoded };
    } catch {
      return { ok: false, score: 0.2 };
    }
  }

  function isHex(s) {
    const cleaned = s.replace(/[\s:]/g, "");
    if (cleaned.length < 2 || cleaned.length % 2 !== 0) return { ok: false, score: 0 };
    if (!/^[0-9a-fA-F]+$/.test(cleaned)) return { ok: false, score: 0 };
    try {
      const bytes = cleaned.match(/.{1,2}/g).map(h => parseInt(h, 16));
      const decoded = String.fromCharCode(...bytes);
      const printable = [...decoded].filter(c => {
        const code = c.charCodeAt(0);
        return (code >= 32 && code <= 126) || code === 9 || code === 10 || code === 13;
      }).length;
      const ratio = printable / (decoded.length || 1);
      return { ok: ratio > 0.6, score: Math.min(0.9, 0.4 + ratio * 0.5), decoded };
    } catch {
      return { ok: false, score: 0.3 };
    }
  }

  function isBinary(s) {
    const cleaned = s.replace(/\s/g, "");
    if (cleaned.length < 8 || cleaned.length % 8 !== 0) return { ok: false, score: 0 };
    if (!/^[01]+$/.test(cleaned)) return { ok: false, score: 0 };
    try {
      const bytes = cleaned.match(/.{1,8}/g).map(b => parseInt(b, 2));
      const decoded = String.fromCharCode(...bytes);
      const printable = [...decoded].filter(c => {
        const code = c.charCodeAt(0);
        return (code >= 32 && code <= 126) || code === 9 || code === 10 || code === 13;
      }).length;
      const ratio = printable / (decoded.length || 1);
      return { ok: ratio > 0.6, score: Math.min(0.9, 0.4 + ratio * 0.5), decoded };
    } catch {
      return { ok: false, score: 0.3 };
    }
  }

  function isUrlEncoded(s) {
    if (!/%[0-9a-fA-F]{2}/.test(s)) return { ok: false, score: 0 };
    try {
      const decoded = decodeURIComponent(s.replace(/\+/g, " "));
      return { ok: true, score: 0.75, decoded };
    } catch {
      return { ok: false, score: 0.2 };
    }
  }

  // Simple language scoring for Caesar candidates (Italian + English common words)
  const IT_WORDS = new Set(["il", "lo", "la", "i", "gli", "le", "un", "una", "di", "a", "da", "in", "con", "su", "per", "tra", "fra", "che", "non", "si", "è", "sono", "essere", "avere", "questo", "quello", "come", "anche", "più", "molto", "tutto", "ogni", "quando", "dove", "perché", "cosa", "chi", "mio", "tuo", "suo", "nostro", "vostro", "loro", "ciao", "grazie", "prego", "buongiorno", "buonasera", "arrivederci"]);
  const EN_WORDS = new Set(["the", "be", "to", "of", "and", "a", "in", "that", "have", "i", "it", "for", "not", "on", "with", "he", "as", "you", "do", "at", "this", "but", "his", "by", "from", "they", "we", "say", "her", "she", "or", "an", "will", "my", "one", "all", "would", "there", "their", "what", "so", "up", "out", "if", "about", "who", "get", "which", "go", "me", "when", "make", "can", "like", "time", "no", "just", "him", "know", "take", "people", "into", "year", "your", "good", "some", "could", "them", "see", "other", "than", "then", "now", "look", "only", "come", "its", "over", "think", "also", "back", "after", "use", "two", "how", "our", "work", "first", "well", "way", "even", "new", "want", "because", "any", "these", "give", "day", "most", "us"]);

  function scoreText(text) {
    const words = text.toLowerCase().replace(/[^a-zàèéìòù\s]/gi, " ").split(/\s+/).filter(w => w.length > 1);
    if (words.length === 0) return 0;
    let hits = 0;
    for (const w of words) {
      if (IT_WORDS.has(w) || EN_WORDS.has(w)) hits++;
    }
    return hits / words.length;
  }

  function caesarCandidates(text, topN = 5) {
    const results = [];
    for (let shift = 0; shift < 26; shift++) {
      const decoded = caesar(text, shift, false);
      const score = scoreText(decoded);
      results.push({ shift, decoded, score });
    }
    results.sort((a, b) => b.score - a.score);
    return results.slice(0, topN);
  }

  // ─── Core transforms ───────────────────────────────────────────────────
  function caesar(text, shift, encrypt = true) {
    const s = encrypt ? shift : (26 - (shift % 26)) % 26;
    return [...text].map(c => {
      const code = c.charCodeAt(0);
      if (code >= 65 && code <= 90) return String.fromCharCode(((code - 65 + s) % 26) + 65);
      if (code >= 97 && code <= 122) return String.fromCharCode(((code - 97 + s) % 26) + 97);
      return c;
    }).join("");
  }

  function atbash(text) {
    return [...text].map(c => {
      const code = c.charCodeAt(0);
      if (code >= 65 && code <= 90) return String.fromCharCode(90 - (code - 65));
      if (code >= 97 && code <= 122) return String.fromCharCode(122 - (code - 97));
      return c;
    }).join("");
  }

  function rot13(text) {
    return caesar(text, 13, true);
  }

  function vigenere(text, key, encrypt = true) {
    if (!key) return text;
    const k = key.toLowerCase().replace(/[^a-z]/g, "");
    if (!k) return text;
    let ki = 0;
    return [...text].map(c => {
      const code = c.charCodeAt(0);
      let base = null;
      if (code >= 65 && code <= 90) base = 65;
      else if (code >= 97 && code <= 122) base = 97;
      if (base === null) return c;
      const shift = k.charCodeAt(ki % k.length) - 97;
      ki++;
      const offset = encrypt ? shift : (26 - shift) % 26;
      return String.fromCharCode(((code - base + offset) % 26) + base);
    }).join("");
  }

  function xor(text, key) {
    if (!key) return text;
    const result = [];
    for (let i = 0; i < text.length; i++) {
      result.push(String.fromCharCode(text.charCodeAt(i) ^ key.charCodeAt(i % key.length)));
    }
    return result.join("");
  }

  function toHex(text) {
    return [...text].map(c => c.charCodeAt(0).toString(16).padStart(2, "0")).join("");
  }

  function fromHex(hex) {
    const cleaned = hex.replace(/[\s:]/g, "");
    if (cleaned.length % 2 !== 0) throw new Error("Lunghezza hex non valida");
    return cleaned.match(/.{1,2}/g).map(h => String.fromCharCode(parseInt(h, 16))).join("");
  }

  function toBinary(text) {
    return [...text].map(c => c.charCodeAt(0).toString(2).padStart(8, "0")).join(" ");
  }

  function fromBinary(bin) {
    const cleaned = bin.replace(/\s/g, "");
    if (cleaned.length % 8 !== 0) throw new Error("Lunghezza binaria non valida");
    return cleaned.match(/.{1,8}/g).map(b => String.fromCharCode(parseInt(b, 2))).join("");
  }

  function unicodeEscape(text) {
    return [...text].map(c => {
      const code = c.charCodeAt(0);
      if (code > 127) return "\\u" + code.toString(16).padStart(4, "0");
      return c;
    }).join("");
  }

  function unicodeUnescape(text) {
    return text.replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
  }

  async function sha256(text) {
    const data = new TextEncoder().encode(text);
    const hash = await crypto.subtle.digest("SHA-256", data);
    return [...new Uint8Array(hash)].map(b => b.toString(16).padStart(2, "0")).join("");
  }

  // ─── Analyze ───────────────────────────────────────────────────────────
  function analyze() {
    const text = getInput();
    if (!text) {
      analysisEl.innerHTML = `<p class="muted">Incolla del testo e premi Analizza.</p>`;
      return;
    }

    const stats = charStats(text);
    const detections = [];

    const b64 = isBase64(text);
    if (b64.score > 0.3) detections.push({ name: "Base64", score: b64.score, preview: b64.decoded ? b64.decoded.slice(0, 80) : null });

    const hex = isHex(text);
    if (hex.score > 0.3) detections.push({ name: "Esadecimale", score: hex.score, preview: hex.decoded ? hex.decoded.slice(0, 80) : null });

    const bin = isBinary(text);
    if (bin.score > 0.3) detections.push({ name: "Binario", score: bin.score, preview: bin.decoded ? bin.decoded.slice(0, 80) : null });

    const url = isUrlEncoded(text);
    if (url.score > 0.3) detections.push({ name: "URL Encoding", score: url.score, preview: url.decoded ? url.decoded.slice(0, 80) : null });

    // Caesar candidates
    const caesarTop = caesarCandidates(text, 3);
    const bestCaesar = caesarTop[0];
    if (bestCaesar && bestCaesar.score > 0.15) {
      detections.push({
        name: `Cesare (shift ${bestCaesar.shift})`,
        score: bestCaesar.score,
        preview: bestCaesar.decoded.slice(0, 80)
      });
    }

    detections.sort((a, b) => b.score - a.score);

    let html = "";
    if (detections.length === 0) {
      html += `<p class="muted">Nessuna codifica evidente rilevata. Prova i cifrari classici o le conversioni manuali.</p>`;
    } else {
      for (const d of detections) {
        const level = d.score > 0.7 ? "high" : d.score > 0.4 ? "medium" : "low";
        html += `<div class="detect-item ${level}">
          <span class="detect-label">${d.name}</span>
          <span>${d.preview ? escapeHtml(d.preview) + (d.preview.length >= 80 ? "…" : "") : "—"}</span>
          <span class="detect-score">${(d.score * 100).toFixed(0)}%</span>
        </div>`;
      }
    }

    html += `<div class="char-stats">
      <span>Lettere: ${stats.letters}</span>
      <span>Cifre: ${stats.digits}</span>
      <span>Spazi: ${stats.spaces}</span>
      <span>Altri: ${stats.others}</span>
      <span>Unici: ${stats.unique}</span>
      <span>Entropia: ${stats.entropy} bit</span>
    </div>`;

    analysisEl.innerHTML = html;
  }

  function escapeHtml(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  // ─── Actions ───────────────────────────────────────────────────────────
  const actions = {
    "b64-encode": () => {
      try {
        setOutput(btoa(unescape(encodeURIComponent(getInput()))));
      } catch (e) {
        setOutput("Errore Base64 encode: " + e.message);
      }
    },
    "b64-decode": () => {
      try {
        const cleaned = getInput().replace(/\s/g, "");
        setOutput(decodeURIComponent(escape(atob(cleaned))));
      } catch (e) {
        setOutput("Errore Base64 decode: " + e.message);
      }
    },
    "hex-encode": () => setOutput(toHex(getInput())),
    "hex-decode": () => {
      try {
        setOutput(fromHex(getInput()));
      } catch (e) {
        setOutput("Errore Hex decode: " + e.message);
      }
    },
    "url-encode": () => setOutput(encodeURIComponent(getInput())),
    "url-decode": () => {
      try {
        setOutput(decodeURIComponent(getInput().replace(/\+/g, " ")));
      } catch (e) {
        setOutput("Errore URL decode: " + e.message);
      }
    },
    "bin-encode": () => {
      try {
        setOutput(fromBinary(getInput()));
      } catch (e) {
        setOutput("Errore Binario → Testo: " + e.message);
      }
    },
    "bin-decode": () => setOutput(toBinary(getInput())),
    "unicode-escape": () => setOutput(unicodeEscape(getInput())),
    "unicode-unescape": () => setOutput(unicodeUnescape(getInput())),
    "caesar-bruteforce": () => {
      const text = getInput();
      if (!text) return setOutput("Inserisci del testo.");
      const results = [];
      for (let s = 0; s < 26; s++) {
        const decoded = caesar(text, s, false);
        const score = scoreText(decoded);
        results.push({ s, decoded, score });
      }
      results.sort((a, b) => b.score - a.score);
      let html = "";
      for (const r of results) {
        const cls = r.score > 0.2 ? "highlight" : "";
        html += `<span class="shift-line ${cls}">[shift ${String(r.s).padStart(2, "0")}] ${escapeHtml(r.decoded.slice(0, 120))}${r.decoded.length > 120 ? "…" : ""}</span>`;
      }
      setOutputHTML(html);
    },
    "rot13": () => setOutput(rot13(getInput())),
    "atbash": () => setOutput(atbash(getInput())),
    "vigenere-encrypt": () => {
      const key = $("#vigenere-key").value;
      if (!key) return setOutput("Inserisci una chiave Vigenère.");
      setOutput(vigenere(getInput(), key, true));
    },
    "vigenere-decrypt": () => {
      const key = $("#vigenere-key").value;
      if (!key) return setOutput("Inserisci una chiave Vigenère.");
      setOutput(vigenere(getInput(), key, false));
    },
    "xor": () => {
      const key = $("#xor-key").value;
      if (!key) return setOutput("Inserisci una chiave XOR.");
      const result = xor(getInput(), key);
      // show both raw and hex for non-printable
      const hasNonPrint = [...result].some(c => {
        const code = c.charCodeAt(0);
        return code < 32 || code > 126;
      });
      if (hasNonPrint) {
        setOutput(`XOR (hex):\n${toHex(result)}\n\nXOR (raw):\n${result}`);
      } else {
        setOutput(result);
      }
    },
    "sha256": async () => {
      try {
        const hash = await sha256(getInput());
        setOutput(hash);
      } catch (e) {
        setOutput("Errore SHA-256 (serve HTTPS o localhost): " + e.message);
      }
    }
  };

  // ─── Event listeners ───────────────────────────────────────────────────
  $("#btn-analyze").addEventListener("click", analyze);
  $("#btn-clear").addEventListener("click", () => {
    inputEl.value = "";
    outputEl.textContent = "I risultati appariranno qui...";
    analysisEl.innerHTML = `<p class="muted">Incolla del testo e premi Analizza per il rilevamento euristico.</p>`;
    updateStats();
  });
  $("#btn-paste").addEventListener("click", async () => {
    try {
      const text = await navigator.clipboard.readText();
      inputEl.value = text;
      updateStats();
    } catch {
      setOutput("Impossibile leggere dagli appunti (permesso negato).");
    }
  });
  $("#btn-copy").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(outputEl.textContent);
      const btn = $("#btn-copy");
      const old = btn.textContent;
      btn.textContent = "Copiato!";
      setTimeout(() => (btn.textContent = old), 1200);
    } catch {
      /* ignore */
    }
  });
  $("#btn-use-as-input").addEventListener("click", () => {
    inputEl.value = outputEl.textContent;
    updateStats();
  });

  document.querySelectorAll("[data-action]").forEach(btn => {
    btn.addEventListener("click", () => {
      const action = btn.dataset.action;
      if (actions[action]) actions[action]();
    });
  });

  // Keyboard shortcut: Ctrl/Cmd + Enter → analyze
  inputEl.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      analyze();
    }
  });
})();
