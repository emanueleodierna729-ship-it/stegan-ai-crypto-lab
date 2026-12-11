# STEGAN AI — Crypto Lab

Laboratorio web **client-side** per steganografia LSB, analisi euristica, riconoscimento e decodifica di codifiche, cifrari classici e impronte crittografiche.

**100% Privacy** — tutta l'elaborazione avviene localmente nel browser. Nessun dato viene inviato a server esterni.

## Funzionalità

### Steganografia LSB (Immagini)
- **Nascondi messaggio** nei bit meno significativi (R/G/B) di un'immagine
- **Estrai messaggio** automaticamente (header di lunghezza 32-bit)
- **Password opzionale** (XOR sul payload prima dell'embedding)
- Calcolo capacità in tempo reale
- Download del PNG stego
- **Bit-Plane Viewer** (piani 0–7 del canale rosso) per ispezione visiva
- Supporto PNG / JPEG / WebP / BMP (PNG fortemente consigliato)

### Analisi automatica
- Rilevamento euristico di **Base64**, **Esadecimale**, **Binario**, **URL encoding**
- Candidati **Cesare** con scoring IT/EN
- Statistiche sui caratteri (lettere, cifre, spazi, entropia di Shannon)

### Codifiche e conversioni
| Operazione       | Direzione          |
|------------------|--------------------|
| Base64           | Encode / Decode    |
| Hex              | Encode / Decode    |
| URL              | Encode / Decode    |
| Binario          | Testo ↔ Binario    |
| Unicode Escape   | Escape / Unescape  |

### Cifrari classici
- **Cesare** — brute-force su tutti i 26 shift (con evidenziazione dei candidati più probabili)
- **Atbash**
- **ROT13**
- **Vigenère** (encrypt / decrypt con chiave testuale)
- **XOR** con chiave testuale (output raw + hex se non stampabile)

### Hashing
- **SHA-256** tramite Web Crypto API (richiede HTTPS o `localhost`)

## Utilizzo

### Locale
Apri semplicemente `index.html` in un browser moderno.

> **Nota:** `crypto.subtle` (SHA-256) funziona solo su contesti sicuri (HTTPS o `http://localhost`). Per l'uso completo è consigliato GitHub Pages.

### GitHub Pages
Abilita GitHub Pages dalle impostazioni del repository (Settings → Pages → Source: Deploy from a branch → `main` / root).

L'app sarà disponibile su:
```
https://emanueleodierna729-ship-it.github.io/stegan-ai-crypto-lab/
```

## Note tecniche steganografia
- Usa 1 bit per canale RGB → 3 bit per pixel
- Capacità ≈ `(width × height × 3 − 32) / 8` byte
- Header di 32 bit (lunghezza del payload) all'inizio del bitstream
- Password → XOR del payload con la chiave ripetuta
- PNG = lossless → i bit LSB restano intatti. JPEG può degradarli.

## Stack
- HTML5 + CSS3 (dark theme, responsive, tab UI)
- Vanilla JavaScript (zero dipendenze)
- Canvas API + Web Crypto API

## Licenza
MIT — fai quello che vuoi.
