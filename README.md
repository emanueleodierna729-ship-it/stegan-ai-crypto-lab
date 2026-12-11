# STEGAN AI — Crypto Lab

Laboratorio web **client-side** per l'analisi euristica, il riconoscimento e la decodifica di codifiche, cifrari classici e impronte crittografiche.

**100% Privacy** — tutta l'elaborazione avviene localmente nel browser. Nessun dato viene inviato a server esterni.

## Funzionalità

### Analisi automatica
- Rilevamento euristico di **Base64**, **Esadecimale**, **Binario**, **URL encoding**
- Candidati **Cesare** con scoring IT/EN
- Statistiche sui caratteri (lettere, cifre, spazi, entropia di Shannon)

### Codifiche e conversioni
| Operazione | Direzione |
|------------|-----------|
| Base64 | Encode / Decode |
| Hex | Encode / Decode |
| URL | Encode / Decode |
| Binario | Testo ↔ Binario |
| Unicode Escape | Escape / Unescape |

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
Dopo il push, abilita GitHub Pages dalle impostazioni del repository (Settings → Pages → Source: Deploy from a branch → `main` / root).

L'app sarà disponibile su:
```
https://emanueleodierna729-ship-it.github.io/stegan-ai-crypto-lab/
```

## Stack
- HTML5 + CSS3 (dark theme, responsive)
- Vanilla JavaScript (zero dipendenze)
- Web Crypto API

## Licenza
MIT — fai quello che vuoi.
