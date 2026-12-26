(() => {
  "use strict";

  const S = window.STEGAN;
  if (!S) {
    console.error("Modulo STEGAN non caricato.");
    return;
  }

  /** @param {string} id @returns {any} */
  const $ = (id) => document.getElementById(id);
  const setStatus = (t) => {
    const n = $("status");
    if (n) n.textContent = t;
  };

  let lastResult = "";
  let loadedImg = null;
  let loadedObjectUrl = null;
  let stegoBlobUrl = null;
  let originalPixels = null;
  let encodedPixels = null;
  let imageWidth = 0;
  let imageHeight = 0;
  let loadGeneration = 0;
  let encodeGeneration = 0;

  const showResult = (t) => {
    $("decodeResult").classList.remove("hidden");
    $("decodeText").textContent = t;
    lastResult = t;
  };

  function revokeUrl(url) {
    if (url) URL.revokeObjectURL(url);
  }

  function resetStegoOutput() {
    encodedPixels = null;
    revokeUrl(stegoBlobUrl);
    stegoBlobUrl = null;
    $("downloadStego").classList.add("hidden");
    $("forensicsPanel").classList.add("hidden");
    clearCanvas($("visA"));
    clearCanvas($("visB"));
    $("visInfo").textContent = "";
  }

  function clearCanvas(canvas) {
    if (!canvas) return;
    canvas.width = 0;
    canvas.height = 0;
  }

  function currentPixels() {
    if (encodedPixels) return encodedPixels;
    if (originalPixels) return originalPixels;
    return null;
  }

  function readLoadedPixels() {
    if (!loadedImg) return null;
    const canvas = $("stegoCanvas");
    canvas.width = loadedImg.naturalWidth || loadedImg.width;
    canvas.height = loadedImg.naturalHeight || loadedImg.height;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) throw new Error("Canvas 2D non disponibile in questo browser.");
    ctx.drawImage(loadedImg, 0, 0);
    return ctx.getImageData(0, 0, canvas.width, canvas.height);
  }

  function paintPreviewFromPixels(pixels, width, height) {
    const canvas = $("stegoCanvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) throw new Error("Canvas 2D non disponibile in questo browser.");
    const imgData = ctx.createImageData(width, height);
    imgData.data.set(pixels);
    ctx.putImageData(imgData, 0, 0);
    return canvas;
  }

  function renderAnalysis(result) {
    $("diagnostics").innerHTML = result.items
      .map(([a, b]) => '<div class="card"><strong>' + S.escapeHtml(a) + "</strong><p>" + S.escapeHtml(b) + "</p></div>")
      .join("");
    $("interpret").innerHTML =
      (result.notes.length
        ? result.notes.map((n) => '<div class="card"><p>' + S.escapeHtml(n) + "</p></div>").join("")
        : '<div class="card"><p>Nessun indicatore conclusivo. Prova i decodificatori in base al formato e alla provenienza del dato.</p></div>') +
      '<div class="card"><strong>Nota sulla steganografia</strong><p>I bit LSB restano intatti solo in PNG. Ridimensionamento, screenshot e JPEG li distruggono. Il formato usa la firma STEG e una lunghezza a 32 bit.</p></div>';
  }

  function analyze() {
    const s = $("source").value;
    const result = S.analyzeText(s);
    if (result.empty) {
      setStatus("Inserisci prima un testo.");
      return;
    }
    setStatus("Analisi completata localmente.");
    renderAnalysis(result);
  }

  $("analyze").onclick = analyze;
  $("source").addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      analyze();
    }
  });

  $("clear").onclick = () => {
    $("source").value = "";
    $("diagnostics").innerHTML = '<p class="muted small">I risultati dell\'analisi compariranno qui.</p>';
    $("interpret").innerHTML =
      '<p class="muted small">L\'analisi non presume che ogni sequenza anomala sia un messaggio segreto.</p>';
    $("decodeResult").classList.add("hidden");
    setStatus("");
  };

  $("paste").onclick = async () => {
    try {
      $("source").value = await navigator.clipboard.readText();
      setStatus("Testo incollato.");
    } catch {
      setStatus("Il browser non consente l'accesso agli appunti: incolla manualmente.");
    }
  };

  document.querySelectorAll(".tab").forEach((node) => {
    const b = /** @type {HTMLElement} */ (node);
    b.onclick = () => {
      document.querySelectorAll(".tab").forEach((other) => {
        const x = /** @type {HTMLElement} */ (other);
        const on = x === b;
        x.classList.toggle("active", on);
        x.setAttribute("aria-selected", on ? "true" : "false");
      });
      ["encoding", "classical", "hash", "stego"].forEach((id) => $(id).classList.toggle("hidden", id !== b.dataset.tab));
    };
  });

  const syncKeyVisibility = () => {
    $("keyWrap").classList.toggle("hidden", !["vigenere", "xor"].includes($("cipherType").value));
    $("vigenereModeWrap").classList.toggle("hidden", $("cipherType").value !== "vigenere");
  };
  $("cipherType").onchange = syncKeyVisibility;
  syncKeyVisibility();

  $("decode").onclick = () => {
    try {
      const s = $("source").value;
      if (!s) throw new Error("Inserisci prima un testo.");
      showResult(S.convertEncoding($("encodingType").value, s));
    } catch (e) {
      showResult("Errore: " + e.message);
    }
  };

  $("runCipher").onclick = () => {
    try {
      const s = $("source").value;
      if (!s) throw new Error("Inserisci prima un testo.");
      const type = $("cipherType").value;
      let v;
      if (type === "caesar") v = Array.from({ length: 26 }, (_, i) => "Shift " + i + ": " + S.caesar(s, -i)).join("\n\n");
      else if (type === "atbash") v = S.atbash(s);
      else if (type === "rot13") v = S.caesar(s, 13);
      else if (type === "vigenere") v = S.vigenere(s, $("key").value, $("vigenereMode").value !== "encrypt");
      else v = S.xorText(s, $("key").value);
      showResult(v);
    } catch (e) {
      showResult("Errore: " + e.message);
    }
  };

  $("sha").onclick = async () => {
    try {
      const s = $("source").value;
      if (!s) throw new Error("Inserisci prima un testo.");
      showResult(await S.sha256Hex(s));
    } catch (e) {
      showResult(e.message && e.message.startsWith("SHA-256") ? e.message : "SHA-256 non disponibile in questo contesto. Apri la pagina su localhost o HTTPS.");
    }
  };

  $("copyResult").onclick = async () => {
    try {
      await navigator.clipboard.writeText(lastResult);
      setStatus("Risultato copiato.");
    } catch {
      setStatus("Copia non disponibile: seleziona il risultato manualmente.");
    }
  };

  $("useResult").onclick = () => {
    $("source").value = lastResult;
    $("decodeResult").classList.add("hidden");
    setStatus("Risultato trasferito nell'input.");
  };

  function isImageFile(file) {
    if (!file) return false;
    if (file.type && file.type.startsWith("image/")) return true;
    return /\.(png|jpe?g|webp|gif|bmp)$/i.test(file.name || "");
  }

  $("stegoFile").onchange = (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) return;
    if (!isImageFile(file)) {
      setStatus("Seleziona un file immagine.");
      return;
    }
    if (file.size > S.MAX_FILE_BYTES) {
      setStatus("Immagine troppo grande (max 15 MB).");
      return;
    }

    const gen = ++loadGeneration;
    resetStegoOutput();
    revokeUrl(loadedObjectUrl);
    loadedObjectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      if (gen !== loadGeneration) return;
      try {
        const width = img.naturalWidth || img.width;
        const height = img.naturalHeight || img.height;
        S.validateImageMetrics(width, height, file.size);
        loadedImg = img;
        imageWidth = width;
        imageHeight = height;
        const imageData = readLoadedPixels();
        originalPixels = new Uint8ClampedArray(imageData.data);
        const maxBytes = S.payloadCapacity(width, height);
        let info = "Immagine caricata: " + width + "×" + height + " px · Capacità payload: " + maxBytes + " byte UTF-8";
        if (file.type && file.type !== "image/png") {
          info += " · Lettura LSB affidabile solo da PNG";
        }
        if (S.hasTransparentPixels(originalPixels)) {
          info += " · Attenzione: pixel trasparenti possono alterare i canali RGB sul Canvas";
        }
        $("stegoInfo").textContent = info;
        $("stegoPreview").src = loadedObjectUrl;
        $("stegoPreviewBox").classList.remove("hidden");
        $("forensicsPanel").classList.remove("hidden");
        setStatus("Immagine pronta per codifica o lettura LSB.");
        window.dispatchEvent(new Event("stegan-image-loaded"));
      } catch (err) {
        loadedImg = null;
        originalPixels = null;
        setStatus(err.message);
      }
    };
    img.onerror = () => {
      if (gen !== loadGeneration) return;
      setStatus("Impossibile leggere l'immagine.");
    };
    img.src = loadedObjectUrl;
  };

  $("stegoEncode").onclick = () => {
    try {
      if (!loadedImg || !originalPixels) throw new Error("Carica prima un'immagine.");
      const msg = $("source").value;
      if (!msg) throw new Error("Inserisci prima il messaggio nel box 01.");
      const msgBytes = S.textToBytes(msg);
      const embedded = S.embedLsb(originalPixels, msgBytes);
      const canvas = paintPreviewFromPixels(embedded, imageWidth, imageHeight);
      encodedPixels = new Uint8ClampedArray(embedded);
      const gen = ++encodeGeneration;
      canvas.toBlob((blob) => {
        if (gen !== encodeGeneration) return;
        if (!blob) {
          showResult("Errore LSB: il browser non ha prodotto il PNG.");
          return;
        }
        revokeUrl(stegoBlobUrl);
        stegoBlobUrl = URL.createObjectURL(blob);
        $("stegoPreview").src = stegoBlobUrl;
        $("downloadStego").classList.remove("hidden");
        $("forensicsPanel").classList.remove("hidden");
        showResult("Messaggio nascosto (" + msgBytes.length + " byte).\nScarica il PNG: JPEG e screenshot distruggono i bit LSB.");
        setStatus("Codifica LSB completata.");
        window.dispatchEvent(new Event("stegan-stego-ready"));
      }, "image/png");
    } catch (e) {
      showResult("Errore LSB: " + e.message);
    }
  };

  $("downloadStego").onclick = () => {
    if (!stegoBlobUrl) return;
    const a = document.createElement("a");
    a.href = stegoBlobUrl;
    a.download = "stegan-ai-lsb.png";
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  $("stegoDecode").onclick = () => {
    try {
      const pixels = currentPixels();
      if (!pixels) throw new Error("Carica prima un'immagine PNG da leggere.");
      const text = S.extractLsb(pixels);
      showResult(text);
      setStatus("Messaggio estratto (" + S.textToBytes(text).length + " byte).");
    } catch (e) {
      showResult("Lettura LSB: " + e.message);
    }
  };

  window.addEventListener("beforeunload", () => {
    revokeUrl(loadedObjectUrl);
    revokeUrl(stegoBlobUrl);
  });

  window.STEGAN_APP = {
    getOriginal: () => (originalPixels ? { data: originalPixels, width: imageWidth, height: imageHeight } : null),
    getStego: () => (encodedPixels ? { data: encodedPixels, width: imageWidth, height: imageHeight } : null),
    getSize: () => ({ w: imageWidth, h: imageHeight }),
  };
})();
