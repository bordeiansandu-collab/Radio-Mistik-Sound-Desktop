# Radio Mistik Sound Desktop 1.1.3

Aplicația pentru Windows 10 și 11 x64 redă Radio Mistik Sound, Radio Mistik Popular, fluxuri online și fișiere audio locale.

## Instalare și actualizare de la 1.1.2

1. Folosește kitul oficial [Radio Mistik Sound Setup 1.1.3.exe](https://github.com/bordeiansandu-collab/Radio-Mistik-Sound-Desktop/releases/download/v1.1.3/Radio.Mistik.Sound.Setup.1.1.3.exe). Versiunile sunt disponibile pe [GitHub Releases](https://github.com/bordeiansandu-collab/Radio-Mistik-Sound-Desktop/releases). Verifică sursa și compară SHA-256 cu fișierul publicat. Installerul nu are semnătură digitală și Windows poate afișa un avertisment despre editor.
2. În 1.1.2 salvează playlistul online și închide aplicația prin **Ieșire** din meniul de lângă ceas. Dacă dorești o copie suplimentară, copiază directorul %APPDATA%\radio-mistik-sound după închidere.
3. Actualizează în același cont Windows, păstrând directorul de instalare. Profilul stabil rămâne același. Nu șterge datele aplicației. Profilul separat al previzualizării nu se importă automat.
4. La prima pornire, 1.1.3 creează în profil copia inainte-de-1.1.3.json din preferințele și lista disponibile.

## Utilizare

Panoul „Acum asculți” afișează metadatele și coperta disponibile. În lipsa coperții, logo-ul vectorial preia culorile temei. Playerul folosește inițial volumul și starea de sunet ale playlistului dacă au fost salvate. În lipsa lor preia preferințele radio.

- Selectează postul sau piesa. Comenzile din dreapta controlează toate sursele. Reconectarea progresivă se oprește la comanda manuală de oprire.
- În playlist poți importa PLS, M3U și M3U8, adăuga adrese HTTP(S) și fișiere locale. Marcarea favoritelor este disponibilă în meniul ⋯. Fluxurile HTTP externe nu oferă protecție TLS. Compatibilitatea HLS depinde de flux.
- Playlistul se salvează automat. Căile locale sunt referințe. Dacă muți sau redenumești un fișier, adaugă-l din nou. Fișierele fără o cale compatibilă sunt temporare.
- În Setări poți schimba tema, scalarea, pornirea, minimizarea, notificările și osciloscopul. Cele 40 de bare din antet indică semnalul audio. Unele servere externe permit doar redarea fără analiză.
- Temporizatorul poate opri redarea sau închide aplicația după 1–1440 de minute. Folosește meniul pictogramei pentru ieșire completă.
- Actualizările stabile se verifică manual sau automat la pornire și la 24 de ore. Aplicația deschide pagina oficială, fără instalare automată.
- Setări → Copii de siguranță și diagnostic permite exportul și restaurarea JSON. Copiile conțin contacte, adrese și căi locale în clar. Păstrează-le private și folosește doar copii proprii. Nu includ conținutul audio sau istoricul melodiilor.

## Dezvoltare

Windows x64, Node.js 26 LTS, npm 11, Electron 45.7.0 și electron-builder 26.18.0. Din directorul surselor rulează:

```powershell
npm ci
npm test
npm run build
```

Alternativ, rulează Build-Windows.cmd. Compilarea generează kitul NSIS în dist cu publicarea dezactivată. Pentru o distribuție Electron deja verificată și extrasă într-un director curat, comanda este `npm run build -- --config.electronDist=C:\cale\Electron45`. Arhiva oficială Electron 45.7.0 win32-x64 are SHA-256 911cf1d9f6f0af55971f53a3e316b5c22706eaba6c54095f976446932c3cfd82.

Folosește un cont sau un mediu de test separat pentru verificarea instalării. Executabilul stabil folosește profilul real al utilizatorului.
