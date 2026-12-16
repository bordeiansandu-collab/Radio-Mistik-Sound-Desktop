# 1.1.4 — 16 decembrie 2026

- Contorul de ascultători apare după „Șterge playlist” în ambele teme. Butoanele își adaptează lățimea la spațiul disponibil.
- Pentru cele două posturi Mistik, adresele introduse manual și posturile din PLS, M3U și M3U8, aplicația caută statistici publice AzuraCast, Icecast sau SHOUTcast la schimbarea postului și apoi la fiecare 15 secunde.
- Când statisticile lipsesc, apare „Indisponibil”. Pentru fișiere locale, contorul se ascunde.

﻿# 1.1.3 — 16 decembrie 2026

- Logo vectorial cu fundal transparent și palete Dark și Light. Schimbarea temei în timpul redării păstrează coperțile albumelor.

- Player universal pentru ambele posturi, fișiere locale, liste PLS, M3U și M3U8 și adrese radio.
- Panoul Acum asculți afișează sursa, starea, titlul, artistul și coperta disponibilă.
- Coperta păstrează proporțiile, fără chenar. Barele de derulare se adaptează temelor Dark și Light.
- Titlul ferestrei este Radio Mistik Sound. Versiunea apare în Setări.
- La prima pornire, playerul preia volumul și starea de sunet ale playlistului dacă sunt salvate. În lipsa lor folosește preferințele radio.
# Istoricul modificărilor

## 1.1.2 — 15 decembrie 2026

- Electron 45.7.0 x64, metadate HTTPS, validarea comunicării IPC și a datelor importate.
- Reconectare progresivă pentru radio și fluxurile din playlist, inclusiv la reluarea sistemului.
- Un singur osciloscop cu 40 de bare în antet, dezactivabil, cu țintă de 30 FPS și suspendare în fundal.
- Salvare automată a playlisturilor și referințelor locale compatibile. Export, restaurare JSON și copie inițială la actualizare.
- Notificări filtrate după redare, opțiuni pentru System Tray și temporizator personalizat.
- Setări compacte, adaptare la fereastră și verificări îmbunătățite ale actualizărilor GitHub.
- Temele Dark și Light, grafica și profilul stabil sunt păstrate. Kitul Windows x64 nu este semnat digital.

## 1.1.1

- Temele Dark și Light au aceeași grafică, tipografie și dispunere a comenzilor.
- Antetul și zona de sub titlul melodiei afișează câte 40 de bare sincronizate, cu gradient albastru–portocaliu, ridicare rapidă și coborâre lină.
- Analiza urmărește semnalul real al radioului și al playlistului, inclusiv fișierele locale. Pauza și oprirea întrerup animația.
- Dacă un server extern restricționează analiza prin CORS, playerul încearcă redarea directă fără vizualizare.
- Installerul Windows x64 nu este semnat digital.

## 1.1.0

- Memorarea temei, volumului și opțiunii de dezactivare a sunetului.
- Corectarea mesajului de redare când niciun player nu este activ.
- Import PLS, M3U și M3U8, redare locală și configurarea datelor de contact.

