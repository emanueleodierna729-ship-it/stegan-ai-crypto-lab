(() => {
  "use strict";

  const S = window.STEGAN;
  /** @param {string} id @returns {any} */
  const $ = (id) => document.getElementById(id);

  function drawPixels(canvas, frame, titleEl, title) {
    if (!canvas || !frame) return;
    canvas.width = frame.width;
    canvas.height = frame.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const img = ctx.createImageData(frame.width, frame.height);
    img.data.set(frame.data);
    ctx.putImageData(img, 0, 0);
    if (titleEl) titleEl.textContent = title;
  }

  function currentSource() {
    const app = window.STEGAN_APP;
    if (!app) return { orig: null, stego: null, source: null };
    const orig = app.getOriginal();
    const stego = app.getStego();
    return { orig, stego, source: stego || orig };
  }

  function init() {
    const btnShowDiff = $("btnShowDiff");
    const btnAmplifyLsb = $("btnAmplifyLsb");
    const btnLsbHeatmap = $("btnLsbHeatmap");
    const visA = $("visA");
    const visB = $("visB");
    const visTitleA = $("visTitleA");
    const visTitleB = $("visTitleB");
    const visInfo = $("visInfo");
    if (!btnShowDiff || !S) return;

    const enable = () => {
      const { orig, stego } = currentSource();
      btnAmplifyLsb.disabled = !orig;
      btnLsbHeatmap.disabled = !orig;
      btnShowDiff.disabled = !(orig && stego);
    };

    window.addEventListener("stegan-image-loaded", enable);
    window.addEventListener("stegan-stego-ready", enable);
    enable();

    btnAmplifyLsb.addEventListener("click", () => {
      const { orig, stego, source } = currentSource();
      if (!source) return;
      drawPixels(visA, S.amplifyLsb(source.data, source.width, source.height), visTitleA, "LSB amplificato (fonte corrente)");
      if (stego && orig) {
        drawPixels(visB, S.amplifyLsb(orig.data, orig.width, orig.height), visTitleB, "LSB amplificato (originale)");
        visInfo.textContent = "Confronto LSB: stego vs originale. Un pattern più denso indica payload nascosto.";
      } else {
        visB.width = 0;
        visB.height = 0;
        visTitleB.textContent = "—";
        visInfo.textContent = "LSB amplificato: bit 0 di R/G/B mappato a 0/255.";
      }
    });

    btnLsbHeatmap.addEventListener("click", () => {
      const { orig, stego, source } = currentSource();
      if (!source) return;
      drawPixels(visA, S.lsbHeatmap(source.data, source.width, source.height), visTitleA, "Heatmap LSB (0–3 bit attivi)");
      if (stego && orig) {
        drawPixels(visB, S.lsbHeatmap(orig.data, orig.width, orig.height), visTitleB, "Heatmap LSB originale");
      } else {
        visB.width = 0;
        visB.height = 0;
        visTitleB.textContent = "—";
      }
      visInfo.textContent = "Nero=0 · Blu=1 · Verde=2 · Rosso=3 bit LSB accesi nei canali RGB.";
    });

    btnShowDiff.addEventListener("click", () => {
      const { orig, stego } = currentSource();
      if (!orig || !stego) {
        visInfo.textContent = "Serve sia l'originale sia lo stego. Nascondi prima un messaggio.";
        return;
      }
      const diff = S.differenceAmplified(orig.data, stego.data, 255);
      drawPixels(visA, { data: diff.data, width: orig.width, height: orig.height }, visTitleA, "Differenza amplificata ×255");
      const mask = new Uint8ClampedArray(orig.data.length);
      for (let i = 0; i < orig.data.length; i += 4) {
        const d = orig.data[i] !== stego.data[i] || orig.data[i + 1] !== stego.data[i + 1] || orig.data[i + 2] !== stego.data[i + 2];
        const v = d ? 255 : 0;
        mask[i] = v;
        mask[i + 1] = v;
        mask[i + 2] = v;
        mask[i + 3] = 255;
      }
      drawPixels(visB, { data: mask, width: orig.width, height: orig.height }, visTitleB, "Mappa pixel modificati");
      const total = orig.width * orig.height;
      const pct = ((diff.changed / total) * 100).toFixed(2);
      visInfo.textContent = "Pixel modificati: " + diff.changed.toLocaleString("it-IT") + " / " + total.toLocaleString("it-IT") + " (" + pct + "%).";
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
