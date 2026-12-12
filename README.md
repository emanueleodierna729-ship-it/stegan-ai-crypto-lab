# STEGAN AI — Crypto Lab

Laboratorio web **client-side** (un solo `index.html`) per analisi euristica, codifiche, cifrari classici, SHA-256 e steganografia LSB.

**Demo:** https://emanueleodierna729-ship-it.github.io/stegan-ai-crypto-lab/

Tutta l'elaborazione resta nel browser. Nessun testo o immagine viene inviato a un server.

## Funzioni

- Analisi: Base64, esadecimale, binario, URL, ipotesi Cesare, lunghezze compatibili con MD5 / SHA-1 / SHA-256
- Conversioni UTF-8: Base64 (anche url-safe), hex, binario, escape Unicode
- Cifrari: Cesare (26 shift), Atbash, ROT13, Vigenère, XOR su caratteri
- SHA-256 (Web Crypto, richiede HTTPS o localhost)
- Steganografia LSB su RGB, firma `STEG` + lunghezza 32 bit, output PNG

## Report test (v1.2)

Eseguiti in Node 22 sul codice reale della pagina (funzioni esposte come `window.STEGAN`):

| Caso | Esito |
|---|---|
| Base64 / hex / binario, incluso Unicode e stringa da 120.000 caratteri | ok |
| ROT13, Atbash, Vigenère, XOR (round-trip) | ok |
| SHA-256 di `abc` (vettore noto) e pulsante UI | ok |
| LSB: nascondi/estrai messaggio UTF-8 | ok |
| Solo il bit meno significativo cambia, il canale alpha resta intatto | ok |
| Immagine senza firma rifiutata | ok |
| Capacità esatta (8×8 = 16 byte) accettata, 17 byte rifiutati | ok |
| Firma o lunghezza alterate rifiutate | ok |

25 test, 0 falliti.

## Correzione rispetto alla bozza 1.1

La firma a 5 byte `STEG1` e la lunghezza a 32 bit partivano dallo stesso offset: il byte `1` veniva sovrascritto e la lettura non trovava mai il messaggio. Ora la firma è `STEG` (4 byte) e la lunghezza occupa i 4 byte successivi.

## Pagine

Settings → Pages → branch `main` / root.

## Licenza

MIT
