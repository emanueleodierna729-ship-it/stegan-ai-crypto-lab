# STEGAN AI — Crypto Lab

Laboratorio web **client-side** in un solo [`index.html`](index.html): analisi, codifiche, cifrari classici, SHA-256 e steganografia LSB. Nessun dato esce dal browser.

**Demo:** https://emanueleodierna729-ship-it.github.io/stegan-ai-crypto-lab/  
**Report test v1.2:** [REPORT.md](REPORT.md)

## Attivazione GitHub Pages (obbligatoria per la demo)

Il sito era in 404 perché Pages non era abilitato. Ho aggiunto il workflow `.github/workflows/deploy-pages.yml`.

Per far funzionare la pagina:

1. Vai su **Settings → Pages** del repo.
2. In **Build and deployment → Source** scegli **GitHub Actions**.
3. Salva. Il workflow partirà automaticamente (o puoi lanciarlo da Actions).

Dopo 1-2 minuti la demo sarà live.

## In breve

- Firma LSB `STEG` + lunghezza 32 bit. Il bug della bozza 1.1 (firma `STEG1` sovrascritta dalla lunghezza) è corretto.
- 25 controlli sul codice pubblicato, 0 falliti. Dettaglio nel report.
- PNG obbligatorio per rileggere il messaggio. JPEG e screenshot distruggono i bit.

## Licenza

MIT
