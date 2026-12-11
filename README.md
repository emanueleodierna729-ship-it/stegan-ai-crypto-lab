# STEGAN AI — Crypto Lab

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Client-side](https://img.shields.io/badge/100%25-Client--Side-22c55e)](#)
[![No Server](https://img.shields.io/badge/Privacy-Zero%20Server-purple)](#)
[![GitHub Pages](https://img.shields.io/badge/Demo-GitHub%20Pages-black)](https://emanueleodierna729-ship-it.github.io/stegan-ai-crypto-lab/)

> Laboratorio web **client-side** per **steganografia LSB**, analisi euristica, cifrari classici e hashing.
> Tutto gira nel browser. **Nessun dato lascia il tuo PC.**

**Repo:** https://github.com/emanueleodierna729-ship-it/stegan-ai-crypto-lab  
**Demo (dopo Pages):** https://emanueleodierna729-ship-it.github.io/stegan-ai-crypto-lab/

---

## Perché esiste

Tool leggero per CTF, OSINT leggero, studio di crittografia classica e **steganografia su immagini** — senza account, senza backend, senza tracking.

## Funzionalità

### Steganografia LSB (immagini)
- Nascondi / estrai testo nei bit meno significativi (R/G/B)
- Password opzionale (XOR sul payload)
- Capacità in tempo reale + download PNG stego
- **Forensics:** differenza amplificata, LSB amplify, heatmap LSB
- Bit-plane viewer (piani 0–7)

### Analisi & cifrari
- Rilevamento Base64 / Hex / Binario / URL / candidati Cesare (IT+EN)
- Base64, Hex, URL, Binario, Unicode Escape
- Cesare (26 shift), Atbash, ROT13, Vigenère, XOR
- SHA-256 (Web Crypto API)

## Quick start

```bash
git clone https://github.com/emanueleodierna729-ship-it/stegan-ai-crypto-lab.git
cd stegan-ai-crypto-lab
# apri index.html nel browser
```

Oppure abilita **GitHub Pages**: Settings → Pages → branch `main` / root.

## Stack
HTML5 · CSS3 · Vanilla JS · Canvas API · Web Crypto — **zero dipendenze**

## Licenza
MIT
