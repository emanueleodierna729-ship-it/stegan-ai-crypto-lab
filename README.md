# STEGAN AI — Crypto Lab

Laboratorio web **client-side** per analisi, codifiche, cifrari classici, SHA-256 e steganografia LSB. Nessun dato esce dal browser.

**Demo:** https://emanueleodierna729-ship-it.github.io/stegan-ai-crypto-lab/  
**Report test v1.2:** [REPORT.md](REPORT.md)

## Attivazione GitHub Pages

Il sito è pubblicato su `/stegan-ai-crypto-lab/`. Gli asset usano percorsi relativi (`./style.css`, `./js/...`) così CSS e JavaScript non si rompono sulla sottocartella di Pages.

1. Vai su **Settings → Pages** del repo.
2. In **Build and deployment → Source** scegli **GitHub Actions**.
3. Il workflow `.github/workflows/deploy-pages.yml` esegue lint, typecheck, test, build e pubblica solo `dist/`.

Il token predefinito di Actions non può creare da zero il sito Pages: il primo enable va fatto dalle impostazioni del repository. Senza questo passaggio la demo resta in 404.

## Sviluppo

```bash
npm ci
npm test
npm run lint
npm run typecheck
npm run build
npm run test:e2e
npm run preview
```

`npm run preview` serve `dist/` su `http://127.0.0.1:4173/stegan-ai-crypto-lab/`.

## In breve

- Firma LSB `STEG` + lunghezza 32 bit. Il bug della bozza 1.1 (firma `STEG1` sovrascritta dalla lunghezza) resta corretto.
- PNG obbligatorio per rileggere il messaggio. JPEG e screenshot distruggono i bit.
- v1.4: moduli `js/core.js`, `js/app.js`, `js/stego-vis.js`, test automatici, build di produzione, forense visiva LSB, drag-and-drop e analisi più efficiente sui testi lunghi.

## Licenza

MIT
