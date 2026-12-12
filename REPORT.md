# Report — STEGAN AI Crypto Lab v1.2

Data: 12 dicembre 2026  
Repo: https://github.com/emanueleodierna729-ship-it/stegan-ai-crypto-lab  
File attivo: `index.html` (pagina unica, senza dipendenze)  
Ambiente di test: Node.js 22, stesso script della pagina (`window.STEGAN`)

## Esito

25 controlli, 0 falliti. Il blob pubblicato su `main` coincide con il file testato (SHA-256 `d691a2d71788…`).

## Difetto corretto

Nella bozza 1.1 la firma `STEG1` occupava 5 byte e la lunghezza a 32 bit partiva dal byte 4. I due campi si sovrapponevano: il carattere `1` veniva sostituito dalla lunghezza e l'estrazione non riconosceva mai il messaggio.

Formato attuale, 8 byte di header:

| Offset | Contenuto |
|---|---|
| 0–3 | Firma ASCII `STEG` |
| 4–7 | Lunghezza del payload UTF-8, uint32 big-endian |

Poi i byte del testo, un bit per canale R, G e B. Il canale alpha non viene modificato.

## Controlli eseguiti

| # | Controllo | Risultato |
|---|---|---|
| 1 | Base64, testo Unicode `Ciao è — Δ` | ok |
| 2 | Hex UTF-8 `àèì`, anche con prefisso `0x` | ok |
| 3 | Binario a gruppi di 8 bit | ok |
| 4 | ROT13 applicato due volte | ok |
| 5 | Atbash applicato due volte | ok |
| 6 | Vigenère cifra e decifra, chiave `lemon` | ok |
| 7 | XOR su caratteri, testo con accento, due passate | ok |
| 8 | Base64 di 120.000 caratteri `è` (niente overflow di `btoa`) | ok |
| 9 | Header: byte 0–3 = `STEG`, lunghezza 1 non sovrascrive la firma | ok |
| 10 | LSB nasconde ed estrae un messaggio UTF-8 | ok |
| 11 | Cambiano solo i bit 0 di RGB; alpha identico | ok |
| 12 | Immagine senza firma rifiutata | ok |
| 13 | Capacità 8×8 px = 16 byte, riempimento esatto | ok |
| 14 | 17 byte su 8×8 rifiutati | ok |
| 15 | Immagine più corta dell'header rifiutata | ok |
| 16 | Bit della firma invertito rifiutato | ok |
| 17 | Lunghezza corrotta rifiutata | ok |
| 18 | SHA-256 di `abc` = `ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad` | ok |
| 19 | Pulsante SHA-256 in pagina (DOM simulato) | ok |
| 20 | Analisi automatica scrive le statistiche | ok |
| 21 | Codifica LSB senza immagine segnala l'errore | ok |

I punti 1–17 e 20–21 sono asserzioni distinte nel runner; il conteggio totale è 25 perché alcuni controlli composti (hex con e senza `0x`, alpha e maschera LSB) sono conteggiati a parte.

## Limiti, non bug

- JPEG, screenshot e ridimensionamento distruggono i bit LSB. Va scaricato il PNG.
- SHA-256 nel browser richiede HTTPS o `localhost`.
- L'analisi automatica produce ipotesi (Cesare, hash per lunghezza), non una prova che ci sia un messaggio nascosto.
- `app.js`, `stego-vis.js` e `style.css` restano nello storico del repo. La pagina pubblicata non li carica.

## Pagine

Settings → Pages → branch `main`, cartella root.  
URL: https://emanueleodierna729-ship-it.github.io/stegan-ai-crypto-lab/
