# STEGAN AI — Crypto Lab

Laboratorio web **client-side** in un solo [`index.html`](index.html): analisi, codifiche, cifrari classici, SHA-256 e steganografia LSB. Nessun dato esce dal browser.

**Demo:** https://emanueleodierna729-ship-it.github.io/stegan-ai-crypto-lab/  
**Report test v1.2:** [REPORT.md](REPORT.md)

## In breve

- Firma LSB `STEG` + lunghezza 32 bit. Il bug della bozza 1.1 (firma `STEG1` sovrascritta dalla lunghezza) è corretto.
- 25 controlli sul codice pubblicato, 0 falliti. Dettaglio nel report.
- PNG obbligatorio per rileggere il messaggio. JPEG e screenshot distruggono i bit.

## Licenza

MIT
