# Radio Mistik Sound Desktop 1.1.1

Aplicația oficială Radio Mistik Sound pentru Windows 10 și 11, x64.

## Instalare

Descarcă fișierul EXE din [Releases](https://github.com/bordeiansandu-collab/Radio-Mistik-Sound-Desktop/releases). Verifică sursa și suma SHA-256 înainte de rulare. Installerul este **nesemnat digital**. Windows poate afișa un avertisment despre editorul necunoscut. Instalarea poate actualiza versiunea existentă.

## Redare

- Selectează Radio Mistik Sound sau Radio Mistik Popular și apasă Redare.
- Adaugă fișiere audio de pe PC, fluxuri HTTP(S) sau liste PLS, M3U și M3U8. Importul listelor de adrese nu garantează suport pentru fluxuri HLS segmentate.
- Salvează playlistul pentru a păstra posturile online. Fișierele locale se selectează din nou la repornire.
- În Setări poți schimba tema și completa linkurile de contact. Aceste date rămân în profilul local.

## Egalizatoare și CORS

Cele două vizualizări cu câte 40 de bare folosesc aceeași analiză Web Audio a semnalului. Ele nu modifică frecvențele redate. Animația se oprește la pauză și la oprire. Unele servere externe permit redarea, dar blochează analiza prin politica CORS. Aplicația încearcă atunci redarea directă, iar barele pot rămâne inactive. Posturile integrate folosesc un releu local limitat la cele două adrese.

## Dezvoltare

Folosește Node.js LTS 22 sau mai recent și npm pe Windows x64. Din directorul proiectului rulează comenzile următoare.

```powershell
npm ci
npm test
npm start
npm run build
```

Kitul NSIS se generează în dist. Compilarea locală nu publică automat fișiere.
