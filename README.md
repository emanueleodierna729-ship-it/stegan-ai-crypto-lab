# STEGAN AI — Crypto Lab

Laboratorio web **client-side** per analisi, codifiche, cifrari classici, SHA-256 e steganografia LSB. Nessun dato esce dal browser.

**Demo:** https://emanueleodierna729-ship-it.github.io/stegan-ai-crypto-lab/  
**Report test v1.2:** [REPORT.md](REPORT.md)

## Specifiche di utilizzo e casi d'uso

STEGAN AI Crypto Lab nasce per lavorare su testi e immagini in modo immediato, gratuito e senza installazioni:

1. **Decodifica e riconosci testi al volo**
   - Incolli una stringa codificata o cifrata e l'analisi euristica ne riconosce formato ed entropia, proponendo la decodifica immediata.
   - Supporta **Base64**, **Hex**, **Binario** (anche continuo), **URL encode/decode**, **escape Unicode**, **ROT13 / Cesare**, **Vigenère** (cifratura e decifratura), **XOR** su byte UTF-8 con output reversibile e impronte **SHA-256**.

2. **Nascondi e ispeziona dati nelle immagini PNG**
   - Inserisci o estrai messaggi invisibili dentro un'immagine tramite steganografia **LSB** (`STEG` + lunghezza a 32 bit, compatibile con immagini v1.2) con indicatore di capacità residua e caricamento **drag-and-drop**.
   - Analizza possibili alterazioni visive con gli strumenti di **forense LSB** integrati: amplificazione dei bit meno significativi, **heatmap** e confronto/differenza tra immagine originale e stego.

3. **Privacy totale senza server né installazione**
   - Tutte le operazioni vengono eseguite **al 100% nel browser** (nessun upload, nessun tracciamento, nessun backend esterno).
   - Limiti di sicurezza integrati per i file immagine: **fino a 15 MB** e lato massimo **8192 px**.
   - Per rileggere correttamente un messaggio nascosto è obbligatorio conservare l'immagine in formato **PNG** (JPEG, WhatsApp/social o screenshot ricomprimono l'immagine e distruggono i bit LSB).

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
