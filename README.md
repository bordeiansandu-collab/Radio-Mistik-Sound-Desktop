# Radio Mistik Sound Desktop 1.3.0

Player pentru Windows x64. Kitul include Electron și mediul Node.js necesar aplicației. Nu este necesară instalarea separată a Node.js.

Installerul creează scurtăturile Radio Mistik Sound pe Desktop și în meniul Start, inclusiv la actualizare.

În **Liste de redare**, tabul Radio reunește posturile, iar Playlist 1 primește melodiile locale din lista veche. Apasă **+** pentru o listă nouă. Cu clic dreapta pe un tab poți salva sau goli lista, redenumi ori șterge un tab de muzică. Butonul **Șterge playlist** golește doar lista selectată. Fișierele audio rămân pe disc.

Importă fișiere PLS, M3U sau M3U8 în lista dorită. Aplicația omite duplicatele și îți propune o listă de muzică pentru fișierele locale dacă alegi Radio. Din meniul ⋯ poți copia sursa completă, muta sau copia piesa și gestiona favoritele.

Poți naviga între liste fără să întrerupi redarea. Săgeata indică lista din care se redă, iar Anterior și Următor urmăresc acea listă. Titlul de deasupra copertei se adaptează imaginii disponibile. Acasă și Toate folosesc stilul temei selectate.

## Redarea

Cele trei puncte de sub copertă sunt verzi în redare, portocalii la conectare, galbene la reconectare, albastre în pauză, gri la oprire și roșii la eroare. În playlist, ▶ marchează sursa redată. Când transferul întârzie, marcajul rămâne activ cât timp continuă redarea din memoria tampon. La întreruperea redării reapare cercul.

## Instalare și actualizare

1. În versiunea curentă exportă o copie JSON din Setări. Pentru o copie completă închide prin Ieșire și salvează separat directorul de profil Electron din %APPDATA%. Nu șterge datele aplicației.
2. Verifică amprenta kitului cu Get-FileHash în PowerShell și compară rezultatul cu SHA256.txt. Fișierul nu are semnătură digitală Authenticode. Nu dezactiva protecțiile Windows.
3. Închide instanțele aplicației. Rulează Radio.Mistik.Sound.Setup.1.3.0.exe cu același cont și păstrează modul și directorul instalării existente. Nu dezinstala în prealabil. Instalatorul este configurat să afișeze progresul și să se închidă după succes. Deschide aplicația din meniul Start.
4. Verifică posturile, ordinea, favoritele, volumul, tema și adresele serviciilor. Profilurile de previzualizare, inclusiv Profil-VU și Profil-Manual, nu se transferă automat. Pentru transfer intenționat folosește exportul JSON și restaurează numai după ce ai salvat profilul curent.

## Sunet și interfață

Sub playlist găsești Salvează playlist, Șterge playlist, Setări și Temă. Sub copertă apare numele postului configurat. Bara de jos afișează artistul și titlul disponibile. Indicatorul de sub copertă afișează „Online” pentru radio și „Local” pentru fișiere. La radio, „—” indică lipsa statisticilor.

În **Setări → Egalizator audio**, bifează Activat și alege o presetare sau reglează Preamp și cele zece benzi. Sunetul inițial este neprocesat. Modificările se aplică în timp real și se păstrează la repornire. Pentru o presetare proprie introdu un nume nou și apasă Salvează presetarea. Resetare readuce cursoarele la 0 dB. Debifează Activat pentru semnalul original.

Playerul rezervă o marjă de nivel pentru benzile amplificate și limitează vârfurile. Redu Preamp dacă auzi distorsiuni. VU-metrul urmărește semnalul după egalizare. Activează Osciloscop în antet din Aspect și animație și reglează Sensibilitate VU din Windows și audio. La pauză, oprire sau liniște barele se sting.

Pentru fluxuri incompatibile cu accesul Web Audio, inclusiv restricții CORS, playerul încearcă redarea directă. În acest mod egalizatorul și VU-metrul sunt indisponibile. Redarea depinde de format și de server. Setările egalizatorului și presetările proprii sunt incluse în copia JSON.

## Utilizare

- **Posturi radio** deschide colecția personală. Caută după denumire sau flux. Alege Toate, Favorite sau Ascultate recent. Trage rândurile pentru a schimba ordinea în Toate sau Favorite. A–Z schimbă ordinea posturilor din listă. Meniul ⋯ și clic dreapta deschid comenzile. Ștergerea cere confirmare.
- La adăugare și editare, folosește un logo PNG, JPEG sau WebP de maximum 10 MB. Aplicația păstrează o versiune JPEG de maximum 192 px. Căutarea automată opțională încearcă favicon.ico pe serverul fluxului. Un server de streaming poate să nu ofere o pictogramă.
- **Playlist** deschide un fișier M3U, M3U8 sau PLS și adaugă intrările. Fluxurile deja prezente sunt omise. Căile relative se rezolvă față de fișierul importat. **Toate** anulează filtrul de favorite. Exportul din manager include numai posturi. Salvarea playlistului include și fișierele audio cu adresă locală permanentă. Exportul este UTF-8. Pentru logo-uri și favorite folosește o copie JSON.
- **Setări → Configurare servicii online** gestionează Acasă, Chat, Facebook, WhatsApp și e-mail. Acasă și Chat deschid browserul implicit pentru a menține independentă redarea. Chatango nu este încorporat. WhatsApp acceptă număr internațional sau link HTTPS wa.me, chat.whatsapp.com, api.whatsapp.com ori www.whatsapp.com. Facebook și WhatsApp preiau valorile existente sau destinațiile originale. Numerele mobile românești de zece cifre care încep cu 07 sunt normalizate cu +40. Scrie-ne deschide e-mailul configurat sau formularul oficial. Butoanele Implicit ale contactelor salvează imediat modificarea.
- **Configurare posturi principale** păstrează identificatorii sound și popular. Completează numele și URL-ul HTTP(S), opțional fluxul de rezervă distinct și logo-ul. Implicit în această secțiune pregătește valoarea originală, apoi apasă Salvează. Restabilirea ambelor posturi cere confirmare. Testarea oprește temporar redarea existentă. Testele de disponibilitate HTTP nu garantează decodarea audio.
- Datele implicite folosesc fluxurile 1.2.0, AzuraCast și detectarea statisticilor compatibile. Sursele personalizate folosesc HTTP(S) direct, fără redirecționare. Metadatele acceptă un obiect cu title și artist sau now_playing.song, imaginile asociate din același domeniu și live.streamer_name. Pentru ascultători sunt acceptate listeners.current, currentlisteners, listeners numeric sau count. Istoricul suplimentar acceptă o listă de melodii ordonată descrescător, song_history sau history. Coperta și avatarul acceptă linkuri directe spre imagini. Nu introduce parole ori date private în URL-uri.
- Istoricul comun arată cinci melodii încheiate. La trecerea de la istoricul vechi pe posturi se preia lista postului selectat, întrucât vechile intrări au doar ora. Titlurile fără metadate nu pot fi identificate la radiourile live.
- **Windows și audio** oferă pornire opțională, taste multimedia prin Media Session, tema sistemului, intrare graduală și sensibilitate VU. F11 comută pe ecran complet. Ieșire închide complet aplicația. Închiderea prin X poate păstra redarea în zona de notificări.
- **Copii de siguranță și diagnostic** folosește același format JSON pentru export și backup. Înainte de import se verifică datele și se cere confirmarea. Resetarea preferințelor păstrează playlistul. Copia poate conține adrese, contacte și căi locale. Păstreaz-o în siguranță. Limite de 10.000 de intrări și aproximativ 4 MB de date serializate. Nu include fișierele audio sau istoricul de redare.
- Datele persistă în directorul Electron userData al aplicației. Nu șterge profilul și nu-l confunda cu directorul de instalare. Fișierele backup.json și backup-anterior.json asigură recuperarea. Poziția și dimensiunile sunt limitate la ecranele disponibile.

## Revenire

Înainte de actualizare exportă JSON în versiunea veche, închide cu Ieșire și copiază separat întregul profil userData. La revenire păstrează separat și profilul nou. Instalează kitul local 1.2.1 și restaurează copia creată cu 1.2.1, cu aplicația oprită dacă restaurezi întregul profil. Nu amesteca bazele Chromium și nu importa în versiunea veche JSON-ul nou fără verificare.

## Dezvoltare

Din directorul cu package.json, rulează npm ci, apoi npm test. Comanda npm run build produce un kit NSIS Windows x64 cu Electron 45.7.0. Scriptul de compilare are publicarea dezactivată.
