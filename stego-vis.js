(() => {
  "use strict";

  const $ = (sel) => document.querySelector(sel);

  function waitForState(cb) {
    const tryAttach = () => {
      if (window.__steganState) {
        cb(window.__steganState);
        return true;
      }
      return false;
    };
    if (!tryAttach()) {
      const id = setInterval(() => {
        if (tryAttach()) clearInterval(id);
      }, 200);
    }
  }

  function drawToCanvas(canvas, imageData, titleEl, title) {
    if (!canvas || !imageData) return;
    canvas.width = imageData.width;
    canvas.height = imageData.height;
    canvas.getContext("2d").putImageData(imageData, 0, 0);
    if (titleEl) titleEl.textContent = title;
  }

  function amplifyLsb(imageData) {
    const src = imageData.data;
    const out = new Uint8ClampedArray(src.length);
    for (let i = 0; i < src.length; i += 4) {
      out[i] = (src[i] & 1) * 255;
      out[i + 1] = (src[i + 1] & 1) * 255;
      out[i + 2] = (src[i + 2] & 1) * 255;
      out[i + 3] = 255;
    }
    return new ImageData(out, imageData.width, imageData.height);
  }

  function lsbHeatmap(imageData) {
    const src = imageData.data;
    const out = new Uint8ClampedArray(src.length);
    for (let i = 0; i < src.length; i += 4) {
      const score = (src[i] & 1) + (src[i + 1] & 1) + (src[i + 2] & 1);
      if (score === 0) { out[i] = 0; out[i + 1] = 0; out[i + 2] = 0; }
      else if (score === 1) { out[i] = 30; out[i + 1] = 80; out[i + 2] = 200; }
      else if (score === 2) { out[i] = 40; out[i + 1] = 200; out[i + 2] = 90; }
      else { out[i] = 240; out[i + 1] = 60; out[i + 2] = 40; }
      out[i + 3] = 255;
    }
    return new ImageData(out, imageData.width, imageData.height);
  }

  function differenceAmplified(orig, stego, gain) {
    const a = orig.data, b = stego.data;
    const out = new Uint8ClampedArray(a.length);
    let changed = 0;
    for (let i = 0; i < a.length; i += 4) {
      const dr = Math.abs(a[i] - b[i]);
      const dg = Math.abs(a[i + 1] - b[i + 1]);
      const db = Math.abs(a[i + 2] - b[i + 2]);
      if (dr || dg || db) changed++;
      out[i] = Math.min(255, dr * gain);
      out[i + 1] = Math.min(255, dg * gain);
      out[i + 2] = Math.min(255, db * gain);
      out[i + 3] = 255;
    }
    return { image: new ImageData(out, orig.width, orig.height), changed };
  }

  function init(state) {
    const btnShowDiff = $("#btn-show-diff");
    const btnAmplifyLsb = $("#btn-amplify-lsb");
    const btnLsbHeatmap = $("#btn-lsb-heatmap");
    const canvasVisA = $("#canvas-vis-a");
    const canvasVisB = $("#canvas-vis-b");
    const visTitleA = $("#vis-title-a");
    const visTitleB = $("#vis-title-b");
    const visInfo = $("#vis-info");
    if (!btnShowDiff) return;

    const enable = () => {
      const hasOrig = !!state.getOriginal();
      btnAmplifyLsb.disabled = !hasOrig;
      btnLsbHeatmap.disabled = !hasOrig;
      btnShowDiff.disabled = !(state.getOriginal() && state.getStego());
    };

    window.addEventListener("stegan-image-loaded", enable);
    window.addEventListener("stegan-stego-ready", enable);
    enable();

    btnAmplifyLsb.addEventListener("click", () => {
      const stego = state.getStego();
      const orig = state.getOriginal();
      const source = stego || orig;
      if (!source) return;
      drawToCanvas(canvasVisA, amplifyLsb(source), visTitleA, "LSB amplificato (fonte corrente)");
      if (stego && orig) {
        drawToCanvas(canvasVisB, amplifyLsb(orig), visTitleB, "LSB amplificato (originale)");
        if (visInfo) visInfo.textContent = "Confronto LSB: stego vs originale. Pattern denso = payload nascosto.";
      } else {
        canvasVisB.width = 0; canvasVisB.height = 0;
        if (visTitleB) visTitleB.textContent = "—";
        if (visInfo) visInfo.textContent = "LSB amplificato: bit 0 di R/G/B mappato a 0/255.";
      }
    });

    btnLsbHeatmap.addEventListener("click", () => {
      const stego = state.getStego();
      const orig = state.getOriginal();
      const source = stego || orig;
      if (!source) return;
      drawToCanvas(canvasVisA, lsbHeatmap(source), visTitleA, "Heatmap LSB (0–3 bit attivi)");
      if (stego && orig) {
        drawToCanvas(canvasVisB, lsbHeatmap(orig), visTitleB, "Heatmap LSB originale");
      } else {
        canvasVisB.width = 0; canvasVisB.height = 0;
        if (visTitleB) visTitleB.textContent = "—";
      }
      if (visInfo) visInfo.textContent = "Nero=0 · Blu=1 · Verde=2 · Rosso=3 bit LSB accesi nei canali RGB.";
    });

    btnShowDiff.addEventListener("click", () => {
      const orig = state.getOriginal();
      const stego = state.getStego();
      if (!orig || !stego) {
        alert("Serve sia l'originale sia lo stego. Nascondi prima un messaggio.");
        return;
      }
      const { image, changed } = differenceAmplified(orig, stego, 255);
      drawToCanvas(canvasVisA, image, visTitleA, "Differenza amplificata ×255");
      const a = orig.data, b = stego.data;
      const mask = new Uint8ClampedArray(a.length);
      for (let i = 0; i < a.length; i += 4) {
        const d = (a[i] !== b[i]) || (a[i + 1] !== b[i + 1]) || (a[i + 2] !== b[i + 2]);
        const v = d ? 255 : 0;
        mask[i] = v; mask[i + 1] = v; mask[i + 2] = v; mask[i + 3] = 255;
      }
      drawToCanvas(canvasVisB, new ImageData(mask, orig.width, orig.height), visTitleB, "Mappa pixel modificati");
      const total = orig.width * orig.height;
      const pct = ((changed / total) * 100).toFixed(2);
      if (visInfo) visInfo.textContent = `Pixel modificati: ${changed.toLocaleString()} / ${total.toLocaleString()} (${pct}%). Zone chiare = payload.`;
    });
  }

  waitForState(init);
})();
