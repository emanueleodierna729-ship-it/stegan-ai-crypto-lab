(() => {
  "use strict";

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  const inputEl = $("#input");
  const outputEl = $("#output");
  const analysisEl = $("#analysis-results");
  const inputStats = $("#input-stats");

  const dropzone = $("#dropzone");
  const imageInput = $("#image-input");
  const canvasOriginal = $("#canvas-original");
  const canvasStego = $("#canvas-stego");
  const noImageMsg = $("#no-image-msg");
  const imgMeta = $("#img-meta");
  const capacityInfo = $("#capacity-info");
  const stegoMessage = $("#stego-message");
  const stegoPassword = $("#stego-password");
  const extractedOutput = $("#extracted-output");
  const btnDownloadStego = $("#btn-download-stego");
  const btnShowBitplanes = $("#btn-show-bitplanes");
  const bitplaneGrid = $("#bitplane-grid");

  let originalImageData = null;
  let originalWidth = 0;
  let originalHeight = 0;
  let stegoImageData = null;

  $$(".tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      $$(".tab").forEach((t) => t.classList.remove("active"));
      $$(".tab-content").forEach((c) => c.classList.remove("active"));
      tab.classList.add("active");
      const id = "tab-" + tab.dataset.tab;
      const panel = document.getElementById(id);
      if (panel) panel.classList.add("active");
    });
  });

  function getInput() { return inputEl.value.trim(); }
  function setOutput(text) { outputEl.textContent = text; }
  function setOutputHTML(html) { outputEl.innerHTML = html; }
  function updateStats() {
    const t = inputEl.value;
    inputStats.textContent = `${t.length} caratteri · ${t.split(/\s+/).filter(Boolean).length} parole`;
  }
  inputEl.addEventListener("input", updateStats);
  updateStats();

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
    let entropy = 0;
    const len = text.length || 1;
    for (const c in freq) {
      const p = freq[c] / len;
      entropy -= p * Math.log2(p);
    }
    return { letters, digits, spaces, others, entropy: entropy.toFixed(2), unique: Object.keys(freq).length };
  }

  function isBase64(s) {
    if (!s || s.length < 4) return { ok: false, score: 0 };
    const cleaned = s.replace(/\s/g, "");
    if (!/^[A-Za-z0-9+/]*={0,2}$/.test(cleaned)) return { ok: false, score: 0 };
    if (cleaned.length % 4 !== 0) return { ok: false, score: 0.3 };
    try {
      const decoded = atob(cleaned);
      const printable = [...decoded].filter((c) => {
        const code = c.charCodeAt(0);
        return (code >= 32 && code <= 126) || code === 9 || code === 10 || code === 13;
      }).length;
      const ratio = printable / (decoded.length || 1);
      return { ok: ratio > 0.7, score: Math.min(0.95, 0.5 + ratio * 0.5), decoded };
    } catch { return { ok: false, score: 0.2 }; }
  }

  function isHex(s) {
    const cleaned = s.replace(/[\s:]/g, "");
    if (cleaned.length < 2 || cleaned.length % 2 !== 0) return { ok: false, score: 0 };
    if (!/^[0-9a-fA-F]+$/.test(cleaned)) return { ok: false, score: 0 };
    try {
      const bytes = cleaned.match(/.{1,2}/g).map((h) => parseInt(h, 16));
      const decoded = String.fromCharCode(...bytes);
      const printable = [...decoded].filter((c) => {
        const code = c.charCodeAt(0);
        return (code >= 32 && code <= 126) || code === 9 || code === 10 || code === 13;
      }).length;
      const ratio = printable / (decoded.length || 1);
      return { ok: ratio > 0.6, score: Math.min(0.9, 0.4 + ratio * 0.5), decoded };
    } catch { return { ok: false, score: 0.3 }; }
  }

  function isBinary(s) {
    const cleaned = s.replace(/\s/g, "");
    if (cleaned.length < 8 || cleaned.length % 8 !== 0) return { ok: false, score: 0 };
    if (!/^[01]+$/.test(cleaned)) return { ok: false, score: 0 };
    try {
      const bytes = cleaned.match(/.{1,8}/g).map((b) => parseInt(b, 2));
      const decoded = String.fromCharCode(...bytes);
      const printable = [...decoded].filter((c) => {
        const code = c.charCodeAt(0);
        return (code >= 32 && code <= 126) || code === 9 || code === 10 || code === 13;
      }).length;
      const ratio = printable / (decoded.length || 1);
      return { ok: ratio > 0.6, score: Math.min(0.9, 0.4 + ratio * 0.5), decoded };
    } catch { return { ok: false, score: 0.3 }; }
  }

  function isUrlEncoded(s) {
    if (!/%[0-9a-fA-F]{2}/.test(s)) return { ok: false, score: 0 };
    try {
      const decoded = decodeURIComponent(s.replace(/\+/g, " "));
      return { ok: true, score: 0.75, decoded };
    } catch { return { ok: false, score: 0.2 }; }
  }

  const IT_WORDS = new Set(["il","lo","la","i","gli","le","un","una","di","a","da","in","con","su","per","tra","fra","che","non","si","è","sono","essere","avere","questo","quello","come","anche","più","molto","tutto","ogni","quando","dove","perché","cosa","chi","mio","tuo","suo","nostro","vostro","loro","ciao","grazie","prego","buongiorno","buonasera","arrivederci"]);
  const EN_WORDS = new Set(["the","be","to","of","and","a","in","that","have","i","it","for","not","on","with","he","as","you","do","at","this","but","his","by","from","they","we","say","her","she","or","an","will","my","one","all","would","there","their","what","so","up","out","if","about","who","get","which","go","me","when","make","can","like","time","no","just","him","know","take","people","into","year","your","good","some","could","them","see","other","than","then","now","look","only","come","its","over","think","also","back","after","use","two","how","our","work","first","well","way","even","new","want","because","any","these","give","day","most","us"]);

  function scoreText(text) {
    const words = text.toLowerCase().replace(/[^a-zàèéìòù\s]/gi, " ").split(/\s+/).filter((w) => w.length > 1);
    if (words.length === 0) return 0;
    let hits = 0;
    for (const w of words) { if (IT_WORDS.has(w) || EN_WORDS.has(w)) hits++; }
    return hits / words.length;
  }

  function caesar(text, shift, encrypt = true) {
    const s = encrypt ? shift : (26 - (shift % 26)) % 26;
    return [...text].map((c) => {
      const code = c.charCodeAt(0);
      if (code >= 65 && code <= 90) return String.fromCharCode(((code - 65 + s) % 26) + 65);
      if (code >= 97 && code <= 122) return String.fromCharCode(((code - 97 + s) % 26) + 97);
      return c;
    }).join("");
  }

  function atbash(text) {
    return [...text].map((c) => {
      const code = c.charCodeAt(0);
      if (code >= 65 && code <= 90) return String.fromCharCode(90 - (code - 65));
      if (code >= 97 && code <= 122) return String.fromCharCode(122 - (code - 97));
      return c;
    }).join("");
  }

  function rot13(text) { return caesar(text, 13, true); }

  function vigenere(text, key, encrypt = true) {
    if (!key) return text;
    const k = key.toLowerCase().replace(/[^a-z]/g, "");
    if (!k) return text;
    let ki = 0;
    return [...text].map((c) => {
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

  function xorText(text, key) {
    if (!key) return text;
    const result = [];
    for (let i = 0; i < text.length; i++) {
      result.push(String.fromCharCode(text.charCodeAt(i) ^ key.charCodeAt(i % key.length)));
    }
    return result.join("");
  }

  function toHex(text) {
    return [...text].map((c) => c.charCodeAt(0).toString(16).padStart(2, "0")).join("");
  }

  function fromHex(hex) {
    const cleaned = hex.replace(/[\s:]/g, "");
    if (cleaned.length % 2 !== 0) throw new Error("Lunghezza hex non valida");
    return cleaned.match(/.{1,2}/g).map((h) => String.fromCharCode(parseInt(h, 16))).join("");
  }

  function toBinary(text) {
    return [...text].map((c) => c.charCodeAt(0).toString(2).padStart(8, "0")).join(" ");
  }

  function fromBinary(bin) {
    const cleaned = bin.replace(/\s/g, "");
    if (cleaned.length % 8 !== 0) throw new Error("Lunghezza binaria non valida");
    return cleaned.match(/.{1,8}/g).map((b) => String.fromCharCode(parseInt(b, 2))).join("");
  }

  function unicodeEscape(text) {
    return [...text].map((c) => {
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
    return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  function escapeHtml(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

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
    const caesarTop = [];
    for (let shift = 0; shift < 26; shift++) {
      const decoded = caesar(text, shift, false);
      caesarTop.push({ shift, decoded, score: scoreText(decoded) });
    }
    caesarTop.sort((a, b) => b.score - a.score);
    const bestCaesar = caesarTop[0];
    if (bestCaesar && bestCaesar.score > 0.15) {
      detections.push({ name: `Cesare (shift ${bestCaesar.shift})`, score: bestCaesar.score, preview: bestCaesar.decoded.slice(0, 80) });
    }
    detections.sort((a, b) => b.score - a.score);
    let html = "";
    if (detections.length === 0) {
      html += `<p class="muted">Nessuna codifica evidente rilevata. Prova i cifrari classici o le conversioni manuali.</p>`;
    } else {
      for (const d of detections) {
        const level = d.score > 0.7 ? "high" : d.score > 0.4 ? "medium" : "low";
        html += `<div class="detect-item ${level}"><span class="detect-label">${d.name}</span><span>${d.preview ? escapeHtml(d.preview) + (d.preview.length >= 80 ? "…" : "") : "—"}</span><span class="detect-score">${(d.score * 100).toFixed(0)}%</span></div>`;
      }
    }
    html += `<div class="char-stats"><span>Lettere: ${stats.letters}</span><span>Cifre: ${stats.digits}</span><span>Spazi: ${stats.spaces}</span><span>Altri: ${stats.others}</span><span>Unici: ${stats.unique}</span><span>Entropia: ${stats.entropy} bit</span></div>`;
    analysisEl.innerHTML = html;
  }

  const actions = {
    "b64-encode": () => { try { setOutput(btoa(unescape(encodeURIComponent(getInput())))); } catch (e) { setOutput("Errore Base64 encode: " + e.message); } },
    "b64-decode": () => { try { const cleaned = getInput().replace(/\s/g, ""); setOutput(decodeURIComponent(escape(atob(cleaned)))); } catch (e) { setOutput("Errore Base64 decode: " + e.message); } },
    "hex-encode": () => setOutput(toHex(getInput())),
    "hex-decode": () => { try { setOutput(fromHex(getInput())); } catch (e) { setOutput("Errore Hex decode: " + e.message); } },
    "url-encode": () => setOutput(encodeURIComponent(getInput())),
    "url-decode": () => { try { setOutput(decodeURIComponent(getInput().replace(/\+/g, " "))); } catch (e) { setOutput("Errore URL decode: " + e.message); } },
    "bin-encode": () => { try { setOutput(fromBinary(getInput())); } catch (e) { setOutput("Errore Binario → Testo: " + e.message); } },
    "bin-decode": () => setOutput(toBinary(getInput())),
    "unicode-escape": () => setOutput(unicodeEscape(getInput())),
    "unicode-unescape": () => setOutput(unicodeUnescape(getInput())),
    "caesar-bruteforce": () => {
      const text = getInput();
      if (!text) return setOutput("Inserisci del testo.");
      const results = [];
      for (let s = 0; s < 26; s++) {
        const decoded = caesar(text, s, false);
        results.push({ s, decoded, score: scoreText(decoded) });
      }
      results.sort((a, b) => b.score - a.score);
      let html = "";
      for (const r of results) {
        const cls = r.score > 0.2 ? "highlight" : "";
        html += `<span class="shift-line ${cls}">[shift ${String(r.s).padStart(2, "0")}] ${escapeHtml(r.decoded.slice(0, 120))}${r.decoded.length > 120 ? "…" : ""}</span>`;
      }
      setOutputHTML(html);
    },
    rot13: () => setOutput(rot13(getInput())),
    atbash: () => setOutput(atbash(getInput())),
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
    xor: () => {
      const key = $("#xor-key").value;
      if (!key) return setOutput("Inserisci una chiave XOR.");
      const result = xorText(getInput(), key);
      const hasNonPrint = [...result].some((c) => { const code = c.charCodeAt(0); return code < 32 || code > 126; });
      if (hasNonPrint) setOutput(`XOR (hex):\n${toHex(result)}\n\nXOR (raw):\n${result}`);
      else setOutput(result);
    },
    sha256: async () => {
      try { setOutput(await sha256(getInput())); }
      catch (e) { setOutput("Errore SHA-256 (serve HTTPS o localhost): " + e.message); }
    }
  };

  $("#btn-analyze").addEventListener("click", analyze);
  $("#btn-clear").addEventListener("click", () => {
    inputEl.value = "";
    outputEl.textContent = "I risultati appariranno qui...";
    analysisEl.innerHTML = `<p class="muted">Incolla del testo e premi Analizza per il rilevamento euristico.</p>`;
    updateStats();
  });
  $("#btn-paste").addEventListener("click", async () => {
    try { const text = await navigator.clipboard.readText(); inputEl.value = text; updateStats(); }
    catch { setOutput("Impossibile leggere dagli appunti (permesso negato)."); }
  });
  $("#btn-copy").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(outputEl.textContent);
      const btn = $("#btn-copy"); const old = btn.textContent; btn.textContent = "Copiato!";
      setTimeout(() => (btn.textContent = old), 1200);
    } catch {}
  });
  $("#btn-use-as-input").addEventListener("click", () => { inputEl.value = outputEl.textContent; updateStats(); });
  $$("[data-action]").forEach((btn) => {
    btn.addEventListener("click", () => { const action = btn.dataset.action; if (actions[action]) actions[action](); });
  });
  inputEl.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); analyze(); }
  });

  // ═══ STEGANOGRAPHY LSB ═══
  function numberToBits32(n) {
    const bits = [];
    for (let i = 31; i >= 0; i--) bits.push((n >> i) & 1);
    return bits;
  }
  function bitsToNumber32(bits) {
    let n = 0;
    for (let i = 0; i < 32; i++) n = (n << 1) | bits[i];
    return n >>> 0;
  }
  function xorBytes(bytes, password) {
    if (!password) return bytes;
    const key = new TextEncoder().encode(password);
    const out = new Uint8Array(bytes.length);
    for (let i = 0; i < bytes.length; i++) out[i] = bytes[i] ^ key[i % key.length];
    return out;
  }
  function getCapacity() {
    if (!originalImageData) return 0;
    const totalBits = originalWidth * originalHeight * 3;
    return Math.max(0, Math.floor((totalBits - 32) / 8));
  }
  function updateCapacityDisplay() {
    if (!originalImageData) {
      capacityInfo.textContent = "Carica un'immagine per vedere la capacità.";
      capacityInfo.classList.add("muted");
      return;
    }
    const cap = getCapacity();
    capacityInfo.innerHTML = `Capacità LSB: <strong>${cap.toLocaleString()} byte</strong> (~${(cap / 1024).toFixed(1)} KB) · ${originalWidth}×${originalHeight} px`;
    capacityInfo.classList.remove("muted");
  }

  function loadImageFile(file) {
    if (!file || !file.type.startsWith("image/")) { alert("Seleziona un file immagine valido (PNG, JPEG, WebP, BMP)."); return; }
    if (file.size > 12 * 1024 * 1024) { alert("Immagine troppo grande (max ~12 MB)."); return; }
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        originalWidth = img.naturalWidth;
        originalHeight = img.naturalHeight;
        canvasOriginal.width = originalWidth;
        canvasOriginal.height = originalHeight;
        const ctx = canvasOriginal.getContext("2d");
        ctx.drawImage(img, 0, 0);
        originalImageData = ctx.getImageData(0, 0, originalWidth, originalHeight);
        noImageMsg.style.display = "none";
        imgMeta.textContent = `${originalWidth} × ${originalHeight} · ${(file.size / 1024).toFixed(1)} KB · ${file.type}`;
        canvasStego.width = 0; canvasStego.height = 0;
        stegoImageData = null;
        btnDownloadStego.disabled = true;
        btnShowBitplanes.disabled = false;
        bitplaneGrid.innerHTML = "";
        extractedOutput.textContent = "L'estrazione apparirà qui...";
        updateCapacityDisplay();
      };
      img.onerror = () => alert("Impossibile caricare l'immagine.");
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  dropzone.addEventListener("click", () => imageInput.click());
  $("#btn-browse").addEventListener("click", (e) => { e.stopPropagation(); imageInput.click(); });
  imageInput.addEventListener("change", () => { if (imageInput.files && imageInput.files[0]) loadImageFile(imageInput.files[0]); });
  dropzone.addEventListener("dragover", (e) => { e.preventDefault(); dropzone.classList.add("dragover"); });
  dropzone.addEventListener("dragleave", () => dropzone.classList.remove("dragover"));
  dropzone.addEventListener("drop", (e) => {
    e.preventDefault();
    dropzone.classList.remove("dragover");
    if (e.dataTransfer.files && e.dataTransfer.files[0]) loadImageFile(e.dataTransfer.files[0]);
  });

  $("#btn-hide").addEventListener("click", () => {
    if (!originalImageData) { alert("Carica prima un'immagine."); return; }
    const message = stegoMessage.value;
    if (!message) { alert("Inserisci un messaggio da nascondere."); return; }
    const password = stegoPassword.value;
    let payloadBytes = new TextEncoder().encode(message);
    payloadBytes = xorBytes(payloadBytes, password);
    const capacity = getCapacity();
    if (payloadBytes.length > capacity) {
      alert(`Messaggio troppo lungo.\nCapacità: ${capacity} byte\nMessaggio: ${payloadBytes.length} byte`);
      return;
    }
    const lengthBits = numberToBits32(payloadBytes.length);
    const payloadBits = [];
    for (const b of payloadBytes) {
      for (let i = 7; i >= 0; i--) payloadBits.push((b >> i) & 1);
    }
    const allBits = lengthBits.concat(payloadBits);
    const data = new Uint8ClampedArray(originalImageData.data);
    let bitIndex = 0;
    for (let i = 0; i < data.length && bitIndex < allBits.length; i += 4) {
      if (bitIndex < allBits.length) data[i] = (data[i] & 0xfe) | allBits[bitIndex++];
      if (bitIndex < allBits.length) data[i + 1] = (data[i + 1] & 0xfe) | allBits[bitIndex++];
      if (bitIndex < allBits.length) data[i + 2] = (data[i + 2] & 0xfe) | allBits[bitIndex++];
    }
    stegoImageData = new ImageData(data, originalWidth, originalHeight);
    canvasStego.width = originalWidth;
    canvasStego.height = originalHeight;
    canvasStego.getContext("2d").putImageData(stegoImageData, 0, 0);
    btnDownloadStego.disabled = false;
    extractedOutput.textContent = `✓ Messaggio nascosto (${payloadBytes.length} byte).\nScarica il PNG stego e verifica con "Estrai Messaggio".`;
  });

  $("#btn-extract").addEventListener("click", () => {
    let sourceData = stegoImageData || originalImageData;
    if (!sourceData) { alert("Carica un'immagine (preferibilmente stego) prima di estrarre."); return; }
    const data = sourceData.data;
    const bits = [];
    const maxBits = Math.min((data.length / 4) * 3, 32 + getCapacity() * 8 + 64);
    for (let i = 0; i < data.length && bits.length < maxBits; i += 4) {
      bits.push(data[i] & 1);
      bits.push(data[i + 1] & 1);
      bits.push(data[i + 2] & 1);
    }
    if (bits.length < 32) { extractedOutput.textContent = "Immagine troppo piccola per contenere un header."; return; }
    const length = bitsToNumber32(bits.slice(0, 32));
    if (length <= 0 || length > getCapacity() + 100) {
      extractedOutput.textContent = `Nessun payload valido trovato (lunghezza header: ${length}).\nProva senza password o verifica che l'immagine contenga davvero un messaggio LSB.`;
      return;
    }
    const neededBits = 32 + length * 8;
    if (bits.length < neededBits) {
      extractedOutput.textContent = `Payload incompleto. Servono ${neededBits} bit, ne ho letti ${bits.length}.`;
      return;
    }
    const payloadBits = bits.slice(32, neededBits);
    const payloadBytes = new Uint8Array(length);
    for (let i = 0; i < length; i++) {
      let byte = 0;
      for (let j = 0; j < 8; j++) byte = (byte << 1) | payloadBits[i * 8 + j];
      payloadBytes[i] = byte;
    }
    const password = stegoPassword.value;
    const decrypted = xorBytes(payloadBytes, password);
    let text = "";
    try { text = new TextDecoder("utf-8", { fatal: false }).decode(decrypted); }
    catch { text = "[decodifica UTF-8 fallita]"; }
    extractedOutput.textContent = text || "[messaggio vuoto o non decodificabile]";
  });

  btnDownloadStego.addEventListener("click", () => {
    if (!stegoImageData) return;
    canvasStego.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = "stego-image.png"; a.click();
      URL.revokeObjectURL(url);
    }, "image/png");
  });

  $("#btn-copy-extracted").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(extractedOutput.textContent);
      const btn = $("#btn-copy-extracted"); const old = btn.textContent; btn.textContent = "Copiato!";
      setTimeout(() => (btn.textContent = old), 1200);
    } catch {}
  });

  $("#btn-send-to-crypto").addEventListener("click", () => {
    inputEl.value = extractedOutput.textContent;
    updateStats();
    $$(".tab").forEach((t) => t.classList.remove("active"));
    $$(".tab-content").forEach((c) => c.classList.remove("active"));
    document.querySelector('.tab[data-tab="crypto"]').classList.add("active");
    $("#tab-crypto").classList.add("active");
  });

  btnShowBitplanes.addEventListener("click", () => {
    const source = stegoImageData || originalImageData;
    if (!source) return;
    bitplaneGrid.innerHTML = "";
    const w = originalWidth, h = originalHeight, src = source.data;
    for (let plane = 0; plane < 8; plane++) {
      const canvas = document.createElement("canvas");
      const scale = Math.min(1, 200 / Math.max(w, h));
      const dw = Math.max(1, Math.floor(w * scale));
      const dh = Math.max(1, Math.floor(h * scale));
      canvas.width = dw; canvas.height = dh;
      const ctx = canvas.getContext("2d");
      const imgData = ctx.createImageData(dw, dh);
      const out = imgData.data;
      for (let y = 0; y < dh; y++) {
        for (let x = 0; x < dw; x++) {
          const sx = Math.floor(x / scale), sy = Math.floor(y / scale);
          const si = (sy * w + sx) * 4;
          const bit = (src[si] >> plane) & 1;
          const val = bit * 255;
          const oi = (y * dw + x) * 4;
          out[oi] = val; out[oi + 1] = val; out[oi + 2] = val; out[oi + 3] = 255;
        }
      }
      ctx.putImageData(imgData, 0, 0);
      const item = document.createElement("div");
      item.className = "bitplane-item";
      item.appendChild(canvas);
      const label = document.createElement("span");
      label.textContent = plane === 0 ? "Bit 0 (LSB)" : `Bit ${plane}`;
      item.appendChild(label);
      bitplaneGrid.appendChild(item);
    }
  });
})();
