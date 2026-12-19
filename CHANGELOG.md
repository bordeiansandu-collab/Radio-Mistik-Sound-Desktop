# Radio Mistik Sound 1.3.0 pentru Windows

În **Liste de redare**, tabul Radio reunește posturile, iar Playlist 1 primește melodiile locale din lista veche. Apasă **+** pentru o listă nouă. Cu clic dreapta pe un tab poți salva sau goli lista, redenumi ori șterge un tab de muzică. Butonul **Șterge playlist** golește doar lista selectată. Fișierele audio rămân pe disc.

Importă fișiere PLS, M3U sau M3U8 în lista dorită. Aplicația omite duplicatele și îți propune o listă de muzică pentru fișierele locale dacă alegi Radio. Din meniul ⋯ poți copia sursa completă, muta sau copia piesa și gestiona favoritele.

Poți naviga între liste fără să întrerupi redarea. Săgeata indică lista din care se redă, iar Anterior și Următor urmăresc acea listă. Titlul de deasupra copertei se adaptează imaginii disponibile. Acasă și Toate folosesc stilul temei selectate.

Actualizarea păstrează scurtăturile pe Desktop și în meniul Start. Înainte de instalare, exportă o copie a datelor din Setări și închide aplicația prin Ieșire.

# 1.2.2 · Windows

- Installerul reface scurtăturile de pe Desktop și din meniul Start la actualizare, inclusiv când lipseau. Interfața și profilul aplicației rămân neschimbate.

# 1.2.1 · 19 decembrie 2026

- Am ajustat microfonul coperții implicite în ambele teme. Coperțile primite de la posturi și cele ale pieselor rămân neschimbate.
- Am centrat „Acum asculți la” și am mutat indicatorul cu trei puncte sub copertă. Fișierele audio locale au indicator propriu.
- În playlist, săgeata ▶ înlocuiește cercul pe rândul aflat în redare. Numerele și titlurile își păstrează poziția.
- Playerul distinge între întârzierea unui transfer și întreruperea redării. Evenimentele întârziate ale surselor anterioare sunt ignorate.
- La actualizare se păstrează profilul aplicației. La prima pornire, aplicația salvează o copie a setărilor pentru 1.2.1.

# 1.2.0 · 18 decembrie 2026

## Sunet și afișare

- Egalizator cu preamplificator și zece benzi de la 31 Hz la 16 kHz, reglaje între −12 și +12 dB, zece presetări de fabrică și profiluri personale. Pornește dezactivat.
- Dacă intermediarul local eșuează, playerul încearcă adresa originală înainte de redarea directă. Păstrează astfel disponibilă egalizarea pentru fluxurile compatibile.
- VU-metru cu 40 de bare verticale după egalizare, răspuns îmbunătățit la pasaje discrete și analiză menținută în timpul reîncărcării fluxului.
- Comenzi egale pentru salvare, ștergere, setări și temă. Titlurile scurte sunt centrate, cele lungi se derulează continuu.
- Banner mărit, microfon metalic și logo cu o cască ovală și microfon cu burete acustic în ambele teme. Sub copertă apare numele postului sau „Muzica ta”.

## Posturi și playlisturi

- Manager de posturi cu adăugare, editare, logo, căutare, favorite, posturi recente, sortare și reordonare prin glisare.
- Configurarea numelor, fluxurilor principale și de rezervă, imaginilor și surselor de date fără recompilare.
- Import și salvare prin dialogurile Windows pentru M3U, M3U8 și PLS. Aplicația reține ultimul director, tratează căile relative și semnalează fișierele indisponibile.
- Istoricul afișează până la cinci piese încheiate, fără duplicate consecutive.

## Interfață și Windows

- Bară superioară aliniată cu panourile în ambele teme. Indicatorul de ascultători afișează „—” când datele lipsesc.
- Acasă, Chat, WhatsApp, Facebook și Scrie-ne folosesc destinațiile configurate. Schimbările se aplică după salvare. Când nu există e-mail, Scrie-ne deschide formularul de pe site.
- Comenzi din zona de notificări, taste multimedia, pornire opțională la autentificare, temă Windows, F11 și sensibilitate VU reglabilă.
- Reconectare limitată, transfer pe rezervă și verificări pentru revenirea la fluxul principal.

## Date și întreținere

- Profil persistent cu salvare și recuperare, import și export JSON, confirmare și copie înainte de restaurare.
- Verificare de versiune fără instalare automată. Diagnostic local și export de jurnal filtrat.
- Kit Windows x64 cu Electron inclus. Instalatorul se închide după instalarea reușită.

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


