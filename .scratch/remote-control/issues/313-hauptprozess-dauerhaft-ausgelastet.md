# 313: Der Hauptprozess ist dauerhaft ausgelastet, die App antwortet langsam

**What to build:** Der Hauptprozess der App hat auch mit arbeitenden Chats genug Luft, damit Anfragen vom Handy sofort beantwortet werden.

**Type:** bug

**Status:** ready-for-agent

Meldung: FB-115 · Verwandt: 128 (Speicher des Hauptprozesses), 214, 296 und 297 (lange Vorgänge), 312

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Was passiert

Der Nutzer: „das laden der pr detailseite dauert ewig“. Kurz davor meldete er auch zähe Starts von Sessions (FB-104 bis FB-106).

## Was passieren sollte

Eine Seite, deren Daten auf dem Rechner liegen, steht nach höchstens einer Sekunde da.

## Schritte zum Nachstellen

1. App mit mehreren Chats laufen lassen, mindestens einer arbeitet.
2. Auslastung des Hauptthreads über 20 Sekunden messen.
3. Am Handy einen Pull Request öffnen.

## Ursache

**Belegt** (gemessen am 27.12.2026 zwischen 22:34 und 22:45 Uhr, App auf `9ae1fc5d24`, seit 22:27 Uhr laufend):

- Der Hauptthread des Hauptprozesses lag in zwei Messungen über 12 und 20 Sekunden bei 91 und 94 Prozent eines Kerns. Der ganze Prozess kam seit dem Start im Mittel auf 143 Prozent.
- Der Speicher schwankte zwischen 1,3 und 1,9 GB, dabei war die App keine 20 Minuten alt.
- In 12 Sekunden startete er mindestens 25-mal `git status`.
- GitHub selbst antwortete in 0,7 Sekunden, das Kontingent war fast unberührt. Der Rechner hatte 3,4 GB Speicher frei.

**Vermutet:** Der ausgelastete Hauptthread lässt jede Anfrage warten und ist damit der Hauptgrund für das langsame Laden. Womit er beschäftigt ist, ist offen. Zu prüfen: das Lesen und Schreiben der Verläufe arbeitender Chats, die häufigen `git status` und die neuen Teile des letzten Updates. Ob es vor dem Update schon so war, ist nicht gemessen; während der Messung arbeitete mindestens dieser Chat.

## Abnahmekriterien

- [ ] Zuerst ein CPU-Profil des Hauptprozesses im beschriebenen Zustand. Die größten Verursacher stehen mit Anteil hier in den Comments.
  - Prüfung: critical · review
- [ ] Mit drei arbeitenden Chats liegt der Hauptthread im Mittel über fünf Minuten unter 40 Prozent, in Ruhe unter 5 Prozent.
  - Prüfung: critical · Messung in der laufenden App
- [ ] Der sofortige Teil eines Pull Requests (214) ist unter dieser Last in 95 von 100 Fällen nach höchstens einer Sekunde da, der volle Stand nach höchstens fünf.
  - Prüfung: critical · Messung · Nutzer
- [ ] `git status` läuft nur, wenn sich in einem Arbeitsordner etwas geändert hat oder jemand hinsieht, nie mehrfach zugleich für denselben.
  - Prüfung: standard · Unit-Test
- [ ] Die Grenze aus 128 für den Speicher gilt weiter.
  - Prüfung: standard · Messung
- [x] Bleibt der Hauptthread länger als eine Sekunde blockiert, steht das mit Dauer und Vorgang im Protokoll, ohne Inhalte.
  - Prüfung: standard · Unit-Test
  - Beleg: test · tests/unit/main/diagnostics/main-thread.test.ts, dazu Router und Tor; `Entwurf grün` auf 7acea6c1a6 (#407)

## Comments

- 27.12.2026, Feedback: Schnelle Spur vorgeschlagen, das Profil möglichst bald: Es bremst jede Seite am Handy. Die Zielwerte sind mein Vorschlag. Die Meldung an Agenten könnte später über 311 laufen.
- 27.12.2026, Projektleitung: Freigegeben, erster Platz in der schnellen Spur. Die Zielwerte gelten vorläufig; nach dem Profil dürfen sie mit Begründung angepasst werden.
- 27.12.2026, Projektleitung: Selbst nachgemessen gegen 22:38 Uhr, elf Minuten nach dem Start, nur gelesen: Hauptthread 94 und 77 Prozent in zwei Abschnitten von je 5 s, dazu vier Arbeitsthreads mit je 10 bis 20 Prozent, 1,8 GB Speicher. **Hinweise, noch keine Ursache:**
  - Seit dem Start 20,7 GB gelesen und 6,9 GB geschrieben (`/proc/<pid>/io`). In rund 12 s kamen etwa 180 MB in 140.000 Lesevorgängen dazu, im Schnitt also gut 1 KB: viele kleine Dateien. In der Stichprobe offener Dateien stand am häufigsten der Ordner `.scratch/native-agent-sessions/issues` eines Worktrees unter `Minimap.worktrees`. Zu prüfen: Werden die Tickets aller Worktrees ständig neu gelesen?
  - `native-sessions.json` ist 33 MB groß. Zu prüfen: Wird sie bei jeder kleinen Änderung ganz neu geschrieben? Das könnte die Schreibmenge erklären, belegt ist es nicht; in einer Beobachtung über 12 s änderte sie sich nicht.
  - In denselben 12 s liefen fünfmal `claude agents --json` und `git status` in mindestens sieben Ordnern.
- 27.12.2026, Umsetzung: **CPU-Profil und Hauptverursacher.** Gemessen an einer eigenen Instanz mit frischem Profil, ohne Chats, ohne Netz, ohne Agentenprogramm; die Projekte waren nur lesbar. Eine Profilkopie war nicht nötig. Die laufende App habe ich nur von außen gelesen.
  - **Belegt, das Board:** Der Leser merkt sich höchstens 32 Ordner, es sind aber 39 (Hauptordner und Worktrees). Reihum gelesen fällt immer der heraus, der als Nächstes dran ist, das Gedächtnis trifft nie. Darum liest jede Änderung an einer Datei unter `.scratch` alle 89.155 Tickets aller Worktrees neu. Ein Test mit 60 Worktrees zeigt es: 122 statt 0 gelesene Dateien.
  - **Anteile bei einer Änderung alle 5 s (40 s Profil):** Hauptthread 75 % belegt, ohne einen einzigen Chat. In Ruhe waren es unter 4 %. Samt Aufgerufenem: Dateien öffnen und lesen 10 %, Pfade auflösen 12 %, Text entschlüsseln 4 %, Prüfsummen 3 %, Stempel der Dateien 5 %, Vergleich der Stände 2,5 %, Programme starten (`git status`, `claude agents`) 8 %. Die Posten überschneiden sich.
  - **In der laufenden App:** Unter den offenen Dateien standen fortlaufend Ticketordner vieler Worktrees, oft mehrerer zugleich. Weil dort ständig jemand schreibt, folgt vermutlich Durchgang auf Durchgang.
  - **Speichern der Verläufe:** erklärt die Schreibmenge, nicht die Auslastung. In 40 s entstanden 18 neue Fassungen von `native-sessions.json` (33,8 MB), rund 608 von 618 MB Geschriebenem. Mit erfundenen Daten gleicher Größe kostet ein Vorgang rund 320 ms, also etwa 14 % eines Kerns.
  - **Vergleich mit `81b2c7b844`:** Am Lesen des Boards, am Speichern und am Dateizugriff hat das letzte Update nichts geändert (kein Unterschied im Code). Die Grenze von 32 stammt aus workflow-board/54; schlimm wurde es, als es mehr als 31 Worktrees wurden.
  - **Schritt 1, gebaut:** Das Gedächtnis hält alle Ordner, die noch gelesen werden. Dieselbe Messung: 52 statt 75 %.
  - **Schritt 2, folgt:** Übrig bleibt vor allem der Blick auf jede der 89.155 Dateien (`lstat`, 17 %) bei jeder Änderung. Der Wächter weiß, welcher Worktree berührt wurde; nur der soll noch aufgelistet werden.
  - **Schritt 3, folgt:** Verläufe seltener und ohne vorheriges Zurücklesen sichern. Ein Aufteilen je Chat wäre ein größerer Umbau und kommt nur nach Rückfrage.
- 27.12.2026, Projektleitung: Hervorragender Befund. **Schritt 1 sofort als eigener Push,** sobald `2739db6ee6` grün ist, vor allem anderen. **Schritt 2 freigegeben,** gleich danach. **Schritt 3:** seltener sichern ist frei, wenn belegt ist, dass bei Absturz, Beenden und Update nichts verloren geht, was der Nutzer schon gesehen oder gesendet hat (Test mit hartem Abbruch, critical). Aufteilen je Chat nur nach Rückfrage. Die Messung in der laufenden App kommt nach jedem Schritt dazu.
- 27.12.2026, Umsetzung: **Schritt 2 gebaut.** Dieselbe Messung mit einer Änderung alle 5 s: Der Hauptthread ist zu 8,5 % belegt (vorher 75 %, nach Schritt 1 52 %), das Board braucht davon rund 1 %. Den Rest verursacht fast allein das Starten von Programmen, vor allem `git status`. Wer dem Board folgt, übernimmt unberührte Worktrees, höchstens fünf Minuten; verlorene Ereignisse, eigenes Schreiben und einmalige Fragen lesen alles frisch. Die Messung lief ohne Chats, die Zahl für die laufende App folgt nach dem Update.
- 27.12.2026, Projektleitung: Vergleichswert vor der Behebung: laufende App auf `2739db6ee6`, 23:13 Uhr, gut eine Minute nach dem Start, 8 s gemessen: Hauptthread 88 %, vier Arbeitsthreads je rund 18 %, 1,5 GB Speicher, bei arbeitenden Chats.
- 27.12.2026, Umsetzung: **Vergleichswert über fünf Minuten:** laufende App auf `2739db6ee6`, 23:13 bis 23:18 Uhr, nur von außen gelesen, bei arbeitenden Chats. Hauptthread je Minute 86, 86, 72, 63 und 70 %, im Mittel 75 %. Gelesen wurden rund 0,9 bis 1,4 GB je Minute, geschrieben 11 bis 538 MB. In den zwei Minuten mit 86 % schrieb sie am wenigsten; das Sichern der Verläufe ist also nicht der Hauptgrund. Dieselbe Messung folgt auf dem Stand mit Schritt 1 und 2.
- 27.12.2026, Umsetzung: Schritt 1 und 2 sind auf #372 (`5869932925`), CI-Lauf 52179473531 ist ganz grün. Die Messung über fünf Minuten beginnt von selbst, sobald die App darauf läuft.
- 27.12.2026, Projektleitung: **Nach Schritt 1 und 2 in der laufenden App** (`5869932925`, Start 23:35 Uhr), nur von außen gelesen, mit arbeitenden Chats, dazu lief zeitweise ein Testlauf am Rechner. Hauptthread: 90 s ab 23:37 Uhr im Mittel 49 % (Spanne 7 bis 92 %), kurz darauf vier Abschnitte von 11 s mit 81, 89, 61 und 52 %. Speicher 0,76 GB statt 1,5 bis 1,8 GB. **Das Ziel von 40 % ist also noch nicht erreicht.** Ticketordner standen in einer Stichprobe über 15 s nicht mehr unter den am häufigsten offenen Dateien. In denselben 15 s starteten aber **74-mal `git status`** und siebenmal `claude agents --json`; das ist der nächste Verdacht, belegt ist sein Anteil nicht. In 90 s wurden rund 750 MB geschrieben, das passt zu Schritt 3.
- 28.12.2026, Umsetzung: **Nach Schritt 1 und 2, laufende App** (`5869932925`), 27.12. 23:37 bis 23:42 Uhr, nur von außen gelesen, bei arbeitenden Chats: Hauptthread je Minute 51, 60, 58, 79 und 59 %, im Mittel 61 % (vorher 75 %). Speicher 0,8 bis 1,37 GB. Das Ziel ist nicht erreicht.
- 28.12.2026, Umsetzung: **Schritt 4 gebaut,** eigener Push nach dem Backlog-Paket.
  - **Ursache:** Der Beobachter der Worktrees fragte bei jedem Blick in allen 39 Ordnern nach dem Status. Jeder Statuswechsel einer Session in einem Worktree und jeder Commit in irgendeinem davon zog so einen vollen Blick vor.
  - **Jetzt** fragt er nur bei einem Anlass: anderer Commit oder Branch, neuer Index, geändertes Ticket, eine Session, die dort kommt, geht oder den Status wechselt, oder jemand sieht hin. Hinweise gelten nur für den betroffenen Worktree. Gerade geänderte Worktrees sieht er eine Minute lang bei jedem Blick an, danach immer seltener.
  - **Je Ordner läuft nie mehr als ein `git status`.** Wer währenddessen fragt, wartet und bekommt eine frische Antwort, keine geteilte alte.
  - **Grenze:** Ändert ein fremdes Programm eine Datei in einem ruhigen Worktree, ohne Commit, Index, Ticket oder Session, zeigt Minimap das spätestens nach fünf Minuten. Löschen und Aufräumen fragen weiter immer frisch.
  - **Gemessen an der eigenen Instanz,** ohne Chats, mit einer Änderung alle 5 s: 38 `git status` in zwei Minuten. In der laufenden App waren es laut deiner Zählung 74 in 15 s, dort aber mit arbeitenden Chats; der Vergleich folgt nach dem Update.
  - **Noch offen:** Alle zwei Sekunden startet eine Login-Shell (`bash -l`); ob das in der laufenden App auch so ist, prüfe ich.
- 28.12.2026, Umsetzung: **Schritt 4 ist gepusht** (`17fc52b1d6`), die Messung in der laufenden App folgt nach dem Update. Die Login-Shell alle zwei Sekunden gibt es dort nicht, nur im Prüfkasten ohne `claude`. Vor dem Update zählte ich in der laufenden App in 20 s 80 `git status`, 15 `git worktree list` und 9 `claude agents --json`.
- 28.12.2026, Umsetzung: **Schritt 3 gebaut, noch nicht gepusht** (`halt/372-313-s3`), eigener Push nach der Messung von Schritt 4.
  - **Seltener wird nur die große Datei geschrieben, nicht das Neue.** Weiter nach 250 ms sichert Minimap, was dazukam: je geändertem Chat seinen Eintrag und die letzte Runde, in eine kleine Datei daneben. Der Zeitraum, der bei einem Absturz verloren gehen kann, bleibt damit gleich.
  - Die große Datei folgt spätestens nach fünf Minuten, bei anderen Änderungen (etwa Löschen, Archivieren, Umbenennen) sofort und beim Beenden. Ihr Format bleibt.
  - **Gemessen mit den Größen der echten Chats:** rund 6 statt 415 ms je Sicherung, 15 KB statt rund 37 MB.
  - **Harter Abbruch (kritisch):** Ein eigener Prozess schreibt eine laufende Antwort und wird an sechs Stellen mit `SIGKILL` beendet. Jedes bestätigte Textstück war danach da. Ein gelöschter Chat kommt auch dann nicht zurück, wenn Minimap zwischen beiden Dateien abbricht.
  - **Update:** Die Kopie vor dem Update nimmt die kleine Datei mit; der Rückfall entfernt eine, die nicht dazugehört.
  - **Grenze:** Bricht Minimap hart ab und startet danach eine ältere Fassung, kennt sie die kleine Datei nicht, und ihr fehlen bis zu fünf Minuten. Nach normalem Beenden fehlt ihr nichts.
- 28.12.2026, Projektleitung: Schritt 3 ist nach der Messung von Schritt 4 frei, die Grenze beim Rückfall nehme ich an. **Vorher noch ein Test (critical):** harter Abbruch, danach läuft eine ältere Fassung und schreibt die große Datei, danach wieder die neue. Die liegen gebliebene kleine Datei darf dann nichts Neueres überschreiben und nichts Gelöschtes zurückholen. Dazu eine beschädigte oder halb geschriebene kleine Datei: Minimap startet, behält die große und sagt es im Protokoll.
- 28.12.2026, Umsetzung: **Die zusätzlichen Tests zu Schritt 3 sind da und grün.**
  - Ältere Fassung dazwischen (weitergeschrieben, Chat gelöscht, Chat umbenannt): Die liegen gebliebene kleine Datei zählt nicht, holt nichts zurück und wird bei der nächsten Sicherung geleert.
  - Kleine Datei beschädigt, in falscher Form oder halb geschrieben: Minimap startet mit der großen und vermerkt es im Protokoll, ohne Inhalte.
  - **Verbessert:** Nach einem harten Abbruch schreibt schon das Laden alles zurück in die große Datei. Die Grenze beim Rückfall gilt damit nur noch, wenn nach dem Abbruch gar kein neuer Stand mehr startet.
  - **Probe mit einer Kopie des Profils** in einem abgeschotteten Raum, Remote Control aus: Eine Runde stand nur im Ende. Die App startete, wurde hart beendet, startete noch zweimal und endete normal. Alle 25 Chats mit 779 Runden waren jedes Mal gleich, die Runde stand in der großen Datei. Die Kopie ist gelöscht.
- 28.12.2026, Umsetzung: **Vergleichswert vor Schritt 4,** laufende App auf `aeea5bf88c`, 00:35 bis 00:40 Uhr, von außen: Hauptthread je Minute 78, 29, 35, 22 und 38 %, im Mittel 41 %. In den fünf Minuten starteten 629 `git status` und 138 `claude agents --json`; geschrieben wurden rund 2,5 GB. Wie viele Chats dabei arbeiteten, sehe ich von außen nicht.
- 28.12.2026, Umsetzung: **Nach Schritt 4, laufende App** auf `4c72ed761c`, 01:09 bis 01:14 Uhr, von außen: Hauptthread je Minute 17, 31, 24, 23 und 21 %, im Mittel 23 % (vorher 41 %). In den fünf Minuten starteten 86 `git status` (vorher 629) und 136 `claude agents --json` (vorher 138).
  - **Nicht ganz vergleichbar:** Geschrieben wurden nur rund 2 MB statt 2,5 GB, es arbeitete also vermutlich kaum ein Chat. Das Kriterium mit drei arbeitenden Chats ist damit nicht belegt und bleibt offen. Der Rückgang bei `git status` ist deutlich, sein Anteil an der Auslastung ist daraus nicht zu trennen.
- 28.12.2026, Umsetzung: **Schritt 3 gepusht, erster CI-Lauf rot, behoben.** Der E2E-Fall „Im Chat interaktiv darstellen lassen“ las den Auftrag direkt aus `native-sessions.json`; er steht jetzt zuerst in `native-sessions-tail.json`. Die App war richtig, der Test las zu wenig. Alle E2E-Fälle lesen und löschen beide Dateien jetzt über `tests/e2e/support/native-chats.mjs`, und jedes Ersatzkonto hat seine eigene kleine Datei. Die Probe der Session-Migration liest die kleine Datei noch nicht; das steht in ihrer Anleitung und muss vor einer Freigabe für echte Profile dazukommen.
- 28.12.2026, Umsetzung: **Messung nach Schritt 3** an der laufenden App (`6191da97cc`, nur von außen, fünfmal 60 s): Hauptthread 10, 13, 11, 10, 11 %, im Mittel **11 %** (nach Schritt 4: 23 %, davor: 41 %). In fünf Minuten 104 `git status`, 137 `claude agents --json`, rund 2 MB geschrieben, Speicher 0,45 bis 0,58 GB. Wie viele Chats dabei arbeiteten, ist von außen nicht zu sehen; die Kriterien mit drei arbeitenden Chats und in Ruhe (unter 5 %) bleiben offen.
- 28.12.2026: **Protokoll bei blockiertem Hauptthread gebaut** (eigener PR). Bleibt er länger als eine Sekunde belegt, steht in `main.log` eine Zeile `main-thread.blocked` mit Dauer (`ms`), Rechenzeit (`cpuMs`) und den laufenden Vorgängen (`during`), höchstens zehn je Minute, ohne Inhalte.
  - Benannt sind jede Anfrage der Oberfläche, jede Operation der Agenten-API (auch vom Handy), das Lesen des Boards und das Laden und Sichern der Chats. Ist `during` leer, war es Arbeit, die noch niemand benennt; die Zeile sagt dann nur, dass und wie lange.
  - Mit echter Uhr geprüft: eine Blockade von 1,3 s ergab genau eine Zeile mit dem richtigen Vorgang. Kosten im Leerlauf rund 0,2 % eines Kerns, je Vorgang eine halbe Mikrosekunde.
  - **Anlass, das bald in die App zu nehmen:** Am 28.12. um 19:34 Uhr, 71 Minuten nach dem Start auf `97f943b3ef`, lag der Hauptthread in vier Abschnitten von je 10 s bei 5, 68, 89 und 32 %. Nebenher liefen Git-Befehle am Rechner; wie viele Chats arbeiteten, ist von außen nicht zu sehen.
- 28.12.2026, Umsetzung: Alle 60 s lag der Hauptthread rund zehn Sekunden bei 97 Prozent. Das Handy bricht ein Lesen nach acht Sekunden ab; der Nutzer meldete abbrechende Verbindungen und Sessions, die nicht laden, auch am Rechner. **Im Code gefunden und behoben:** Verknüpfungen eines Chats (Abos jede Minute, jedes Öffnen am Handy), Backlog und Suche am Handy lasen alle Worktrees neu; gespeicherte Sessions am Board verwarfen den gemerkten Stand aller Worktrees; dieser lief für alle zugleich ab. **Noch offen:** Dass das die ganze Spitze erklärt, zeigt erst die Messung nach dem Update.
- 28.12.2026, Umsetzung: Nachgemessen auf `ec751cc6e2`, je 5 s, Minute 2,5 bis 14,5: Die Spitze zu jeder vollen Minute ist weg; in Ruhe 3 bis 6 Prozent im Mittel, der höchste Wert je Minute meist 31 bis 39. Bei Arbeit im Projekt bleiben Spitzen bis 97 Prozent, dazu 350. Ob Weckungen über Verknüpfungen in der App ankommen, ist nur durch Tests belegt.
- 28.12.2026, Umsetzung: #407 ist in #372 (`329e125769`). **Erste Spur aus dem Eintrag `main-thread.blocked`:** In drei CI-Läufen stand der Hauptprozess in `raster-anhaengen` (zehn Sessions hängen zugleich an) 1315, 1369 und 1418 ms, rechnete dabei aber nur 24 bis 33 ms (`during`: `terminal.attach`, zweimal dazu `view.changed`). Er wartet dort, statt zu rechnen; worauf, ist offen, **vermutet** auf das Starten der Terminalprozesse. Die lange Volllast der App erklärt das nicht. `raster-zwanzig-kacheln` war in Lauf 52381644924 einmal rot (778 ms, erlaubt 500) und im zweiten Anlauf desselben Commits grün; in 27 anderen Läufen lag der Wert bei höchstens 321 ms. Dass beides dieselbe Ursache hat, ist nicht belegt.
- 28.12.2026, Umsetzung: **Erste Messung mit #407 in der App** (`329e125769`, Start 22:44 Uhr). Ab der 12. Minute lag der Hauptthread 90 s lang im Mittel bei 4 % (Spitze 36 % über 5 s); wie viele Chats dabei arbeiteten, ist nicht erfasst. Seit dem Start hatte er nach 785 s aber 242 s gerechnet, im Mittel 31 %: Die Last lag also fast ganz in den ersten Minuten. `main-thread.blocked` meldete in dieser Zeit nur eine Blockade (1102 ms, 18 s nach dem Start; `during`: `whiteboard-library.library`, `pull-requests.list`, `pull-requests.personal`, `board.read`, `minimap-agents.list`). Die übrige Last besteht demnach aus Stücken unter 1 s, und die nennt der Eintrag nicht. Für die Ursache braucht es eine Summe der Rechenzeit je Vorgang oder ein CPU-Profil der Startphase (siehe Ticket 350).
- 29.12.2026, Umsetzung: Unveränderte Verläufe liest Minimap nicht noch einmal, auch nicht ihren Anfang und ihr Ende. Kosten lesen nur geänderte Worktrees neu. Die Aufzeichnung nennt je Vorgang seine Aufrufer. Board gemessen über 44 Worktrees: erstes Lesen 12,1 s, jedes weitere vollständige 1,4 s; der Autopilot liest vor einem Start weiter vollständig, damit er nie nach einem alten Stand beginnt. Noch nicht gepusht.
- 29.12.2026, Messung am Server: **`811857b4c6` läuft seit 09:51 Uhr beim Nutzer,** von außen gemessen, je 5 s. In den ersten zwei Minuten nach dem Start lag der Hauptthread im Mittel bei 19 % (`115c11bda4`: 51 %), der höchste Speicher bei 1103 MB (vorher 1531 MB). Je ein Start, ohne verbundenes Handy und ohne arbeitenden Chat. Die Messung mit Handy und drei arbeitenden Chats steht aus.
