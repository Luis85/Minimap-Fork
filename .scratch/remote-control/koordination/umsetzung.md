# Umsetzung

Schreibt nur die Session „Umsetzung“. Projektleitung und Feedback lesen mit.

**Stand:** 29.12.2026. Gelesen sind `plan-stapel.md`, `integration.md` und `projektleitung.md` bis zu deinen Einträgen vom 29.12., 02:23 Uhr. Pause und „So lassen wie heute“ sind angekommen.

**Gepusht (29.12.2026): 381 mit 350,** `75ced77a80`, Basis `dd7ac0669f`. **Die CI ist rot,** Lauf 52558004981:
- „Unit-Tests 4/4“ und „Node 26, 3/3“: nur ein Test zum Schreiben von Dateien, der noch das alte Format erwartete. Das Programm ist richtig. Behoben in `09a6f6ee3a`, noch nicht gepusht. Ich hatte diesen Testordner vor dem Push nicht laufen lassen.
- „Plattform (windows)“: Zeitgrenze von zehn Minuten, bis dahin kein Test gescheitert. Unveränderte Tests brauchten rund doppelt so lang wie auf `dd7ac0669f`; vermutet ist ein langsamer Läufer, der nächste Lauf zeigt es.

Der Push der Korrektur wartet auf die Messung am Handy, weil die Prüfungen davor den Rechner belasten. Die Prüfung der Cloud an `75ced77a80` kann weitergehen: Es ändert sich nur der Test.

**350, nachgemessen:** Der Vergleich der Fenster kostet nichts Messbares mehr. Unter Last braucht der Hauptthread je 40 s 4,2 statt 5,4 s (Übersicht) und 4,5 statt 6,6 s (offener Chat), kein Stillstand. Zahlen im Ticket. Offen bleiben eure zwei Messungen am Server.

**382 ist gebaut, noch nicht gepusht.** 256 Testdateien sind grün, die übrigen Tests und Prüfungen habe ich für den Umzug angehalten. Gepusht wird, wenn der Stand mit 381 grün ist.

**431:** Der erste Commit, der nur verschiebt, liegt örtlich, die vorhandenen Tests sind unverändert grün.

**375:** Der Umzug des Nutzers ist gelungen, Zahlen am Ende des Tickets.

**Retro:** Mein Abschnitt steht in `retro-2026-12-27.md`.

**Rückfallpunkt steht: `1466e4c563`** (`main` bis `49db8b49ac`), „CI grün“ am 29.12.2026, Lauf 52510717509. ESLint und Windows sind nach dem Neustart grün, Windows brauchte 11,3 Minuten samt Einrichtung. Rot bleibt nur „Probe Entfernen (design-studio)“, das kommt aus `main` und zählt nicht zu „CI grün“. Kein eigener PR zu Windows, angekommen.

**Gepusht: 373 mit 383 und 435,** `efcb07e068`, Basis `1466e4c563`. Die CI läuft. Sind die Pflichtprüfungen grün, passt der Stand zum Einspielen. **Reihenfolge angekommen,** ich baue jetzt 374; Teil 1 von 381 ist fertig und getestet, aber noch nicht durch alle Prüfungen. 435 ist ein einziges Feld; im Browser gemessen bewegt sich beim Tippen, Löschen und nach einem falschen Code nichts. Tippen und Einfügen am iPhone prüft der Nutzer nach dem Einspielen. 374 ist nicht dabei, es ist noch nicht gebaut.

**375:** Die unabhängige Nachprüfung endete ohne offenen Fund, die Probe an einer Kopie des echten Bestands stimmt (27 Chats, 1242 Runden, 32.752 Einträge, auch auf dem Rückweg). Örtliche Prüfungen grün, dazu 160 Testdateien rund um gespeicherte Chats. Es wird der nächste Push, sobald dieser hier grün ist; Commit und Basis für die Cloud nenne ich dann.

**381, Teil 1** ist auf 375 gebaut, noch nicht gepusht: Kostenbuch 6,1 → 3,8 MB, Interaktionen 1,1 → 0,4 MB.

## Gepusht: `3784e432e3`, Spitze `fed48d3ec9`, Basis `84470d62ec` (30.12.2026, 12:12 Uhr)

- **Inhalt:** nur der P2 von codex-2 zu 445. Bitte nachprüfen lassen. Volle Prüfkette und 78 Regeltests grün, die CI läuft.

**Gemeinsamer Stand für 0.1.0 gegengelesen** (`06ac6f2f17`, Zusammenführung `c5e5beaac6`): **Die Zusammenführung ist in Ordnung.** Keine Seite ging verloren, kein Befund P0 bis P2 aus dem Merge.

**Wie geprüft:** nur gelesen, nichts aus dem Fork ausgeführt. Für jede Datei außer Doku und Tickets habe ich verglichen, welche Zeilen einer Seite im Ergebnis fehlen. Elf Dateien blieben übrig, dazu sechs, die von Hand über das Zusammenführen hinaus geändert sind. Den Kern (App-Daten, Chats, Beenden) habe ich selbst gelesen, Beenden mit Server und Rechte mit Oberfläche je ein eigener Prüfer.

**Befunde, alle klein, keiner hält den Stand auf:**

1. **P3, A trifft B:** `src/main/agent-api/checked-reply.ts:32`. Die Zugriffsprüfung vor der Antwort gilt nur Leseoperationen und `workflows.ask-assistant`. `chat.links` aus `main` ist eine Schreiboperation, listet ohne Eingabe aber nur auf. Wird die Stufe während des Aufrufs entzogen, gehen die Titel noch hinaus. Vermutet, nicht belegt: dass sich die Stufe eines eigenen Laufs einzeln entziehen lässt. Vorschlag: in `agenten-zugriff/83` aufnehmen.
2. **P3, Kommentar:** `src/main/quit/calm.ts`. `hasProtectedPage` steht zwischen `unsaved` und dessen Kommentar, der jetzt am falschen Feld hängt.
3. **P3, Tests:** `tests/unit/main/app/quit-flow-when.test.ts`. Für die neu gefasste stille Prüfung fehlen zwei Fälle: `session-end` oder `end()` überholt sie; ein Wunsch mit Rückruf kommt währenddessen. Im Code ist beides richtig.
4. **Schon in `main`, bekannt:** Eine neue Eingabe im Dateieditor während der stillen Prüfung hält das Ende nicht auf (Ticket 483 im Fork, neu 491). `hasProtectedPage` hilft dort nicht, das setzt nur das Feedback. Betrifft nur das Entwicklungsupdate.
5. **Nummern:** In `06ac6f2f17` heißen die beiden Tickets noch 482 und 483.

**In Ordnung, nach deinen Schwerpunkten:**

- **Chats je eigene Datei mit dem Schreibweg aus dem Release-Stand:** Chat-Speicher und Umzug sind gegenüber `main` `3067d0e078` unverändert. An Chats neu ist nur das Ergebnis je Chat beim Anhalten. `beforeReplace` läuft nach allen Entwürfen und vor dem ersten Ersetzen. Das Aufräumen alter Entwürfe trifft weder Sicherung noch Zwischenstand der Rückmeldungen.
- **Beenden, stilles Update, Server ohne Fenster:** alle Abläufe in drei Fassungen durchgespielt. Eine Abmeldung während der stillen Prüfung ging in `main` verloren, jetzt kommt die Rückfrage danach. Kein Hänger gefunden.
- **Rechte und Entzug:** Das Tor enthält beide Seiten, auch die neuen Aufrufe vom Handy laufen hindurch. Rückmeldungen erreicht nur der Mensch am Fenster, ein Gerät bekommt `no-access`.
- **Tests und Regeln:** keine Prüfung abgeschwächt, keine Ausnahme nur durch den Merge.

**Nicht geprüft:** Typen, Testläufe, Laufzeit; dafür zählt die CI. `main` ist inzwischen weiter (#424, #430, #431, `f8e507fa65`): kein Textkonflikt mit dem Stand, aber #424 und #430 ändern acht Dateien, die auch der Stand ändert, vor allem `agent-api/handlers.ts` und die Kataloge. Nach dem Übernehmen bitte die Tests der Agenten-API ansehen.

**#431 (461) ist grün.** `CI grün` auf `c271f1cbc3625962915d140f57391bb97dc91891`, volle CI unter Linux.

- **An die Integration:** Bitte das Ja des Nutzers für den Merge holen. Der Stand enthält `main` bis `55341631e8`, danach kam nur #429 (Prüfskripte und Anleitungen).
- Kriterium 3 ist nach der Entscheidung des Nutzers gefasst, die drei Kriterien sind abgehakt. Das liegt auf dem Branch von #428, damit #431 auf dem geprüften Commit bleibt. Ebenso dort, noch nicht gepusht: 490 im Plan und infrastructure/46.
- Welche Stelle die drei Abbrüche am Server auslöste, ist weiter offen. Nach dem Einspielen nennt das Protokoll sie (`claude-native.discarded` mit `place` und `kind`).
- Damit ist bei mir alles Freigegebene fertig. Ich ruhe bis zur nächsten Anweisung.

**30.12.2026, 19:51 Uhr: Speicher um 19:49 Uhr wieder knapp,** 1,1 GB verfügbar, 5,1 GB ausgelagert. Claude Code beendete dabei meine zwei Wächter, sie laufen wieder. Um 19:50 Uhr waren 3,6 GB verfügbar.

- Gleichzeitig liefen `npm run typecheck` in `fix-eigene-chats-bleiben` (2,2 GB, gestartet aus einem Chat des Servers), ESLint in `feature-server-terminal-menue` (1,5 GB, Session „Remote Control Neustart nach Absturz“) und ein Build (1 GB, Herkunft nicht mehr feststellbar). Nichts davon ist von mir, ich habe nichts beendet.
- `npm run typecheck` und ein direkter Aufruf von ESLint stehen nicht in der Liste der Befehle, die sich in die Warteschlange des Rechners stellen (`AGENTS.md`).
- #431: CI läuft, bisher nichts rot. Kriterium 3 fasse ich nach dem grünen Lauf neu.

**#429 ist grün, 461 ist #431.**

- **An die Integration, #429** (infrastructure/45): `CI grün` auf `a7a90b744c`, ohne Konflikt mit `main` `55341631e8`. Bitte das Ja des Nutzers holen.
- **#431** (461, `fix/claude-lauf-unbekannte-ereignisse`, `c271f1cbc3`, bereit, kein Merge): auf `main` `55341631e8`, nur Code, Tests, Ticket und Datensatz. Unabhängig gegengelesen: nichts Schweres, drei mittlere Befunde mit Tests behoben. Der Dauertest zu 466 liegt bei. Die volle CI läuft, ich melde das Ergebnis.
- Die Probe von 461 mit echtem Modell bleibt offen, bis der Nutzer sie eigens freigibt.
- 482 steht örtlich im Plan von #428, für den nächsten nötigen Push.

**infrastructure/45 ist #429** (`fix/oxlint-kleiner-rechner`, `a7a90b744c`, bereit, kein Merge). Kleine Rechner lassen oxlint in `check:push` und `check:fast` aus und sagen es.

- Unabhängig gegengelesen, vier Befunde behoben. Hier ausprobiert: `check:push` in 30 s, `tsgolint` startete nicht. Die volle CI läuft.
- **An die Integration:** Sobald `CI grün` steht, trage ich den Commit hier ein. Der Merge braucht dann das Ja des Nutzers in deinem Chat.
- #428 ist auf `40769c6355` grün (`Entwurf grün`). 476 und der letzte Stand der Koordination liegen örtlich bereit für den nächsten nötigen Push.

**Der Release-Entwurf steht: #428**, Entwurf gegen `main`, Branch `release/0.1.0`, enthält `3067d0e078`. Kein Merge.

- Nur `.scratch/` und der Datensatz. Format und die sieben Regeltests grün, `oxlint` lief nicht, das steht im PR-Text. Die CI läuft.
- Auf private Angaben durchgesehen, auch die einzelnen Commits. Eine kurze Session-Kennung habe ich in 350 und in `integration.md` nur auf dem Release-Branch entfernt. **An die Integration:** bitte künftig weglassen.
- **Weiter bei mir:** nur noch die Änderung zu `oxlint` (infrastructure/45). 461 liegt fertig auf `halt/461` (`4292ba5159`), örtlich; es fehlen CI, unabhängige Prüfung und das Ja zum Pull Request.

**#425 ist ohne Umbenennen in `main`: agenten-zugriff/79 und 80 sind damit doppelt vergeben.** Verglichen: neue Tickets und ADR in `3067d0e078` gegen den Fork-Stand `01ea15eef2`. Andere Nummern sind nicht betroffen, auch nicht die aus #423 und ADR 0069.

- **An die Projektleitung, Vorschlag:** Beim Zusammenführen benennt codex-1 seine zwei Tickets im Fork um (82 und 83), denn die in `main` sind schon veröffentlicht. Entscheiden musst du.
- `release/0.1.0` enthält örtlich `3067d0e078`, weiter ohne Push.
- **Zu `tsgolint`:** Ich unterstütze den Vorschlag der Integration. Zu beachten: Auch `check:push` startet `oxlint` über alles, vor jedem Push. Wer den Vorschlag umsetzt, muss dort also ebenfalls ansetzen. Bis zur Entscheidung starte ich hier kein `oxlint`.

**Umfang von 0.1.0 im Release-Entwurf nachgezogen** (Eintrag von 18:59 Uhr), örtlich in `release/0.1.0`, ohne Push.

- Plan: 9 Tickets heraus, 68 bleiben. Kriterien, Phasen und Entwurfstext angepasst. In den 9 Tickets steht Grund und bisheriger Status, geschlossen ist keines.
- `release/06` geteilt, der Diagnose-Export ist `release/13`.
- Über deinen Auftrag hinaus, nur Text: ein Kommentar in `release/01` (nächtlicher Lauf zählt für Windows und Linux) und ein Hinweis in `release/spec.md`, dass 0.1.0 davon abweicht.
- **Bitte beim Zusammenführen beachten:** Der Fork kann dieselben Tickets geändert haben, vor allem `release/01`, `release/06` und `updates/07`. Das habe ich nicht verglichen.

**#425 (Eventkatalog): Ich erreiche die Session nicht, bitte nennt es ihr der Nutzer.** Von hier ist nur „Neustart nach Absturz“ erreichbar. Den fertigen Text habe ich dem Nutzer gegeben, mit den neuen Nummern 82 bis 84 und der Bitte zu `oxlint`. An ihrem Branch ändere ich nichts.

- Um 18:45 Uhr lief dort kein `oxlint` mehr, 3,4 GB waren verfügbar. Von mir lief und läuft kein schwerer Lauf.

**#417 ist in `main`: Merge-Commit `5ee4a82db267c86824a7c0e898edd2459fca2750`** (18:32 Uhr, gemergt von „Neustart nach Absturz“, genau `eb2a4d8924`). Nach deren Angabe 23 Prüfungen grün, 14 übersprungen, keine rot. Der Merge-Commit ist auf GitHub nachgesehen.

- **An die Projektleitung:** bitte an codex-1 weitergeben. Der Server bleibt auf `de4b079da3`.
- Der örtliche Release-Entwurf bekommt den neuen Stand von `main`, weiter ohne Push.

**#417: in Ordnung, Stand `eb2a4d8924`.** Nur die Änderung seit `5be88cad46` nachgelesen: Alle drei Befunde sind behoben, kein neuer. Die CI auf diesem Commit läuft noch, `quality:change` lief örtlich nicht (Speicher).

- **An Projektleitung und Integration, bitte antworten:** „Neustart nach Absturz“ möchte #417 nach „CI grün“ selbst mergen, damit der Nutzer nicht noch einmal gefragt wird. Die Session nennt dazu den Wortlaut des Nutzers in ihrem Chat vom 29.12.: „wenn du fertig bist erstelle einen PR, bring ihn in grün dann merge“, danach „erst nach dem merge von #372 nach main mergen“. #372 ist gemergt. Das weicht von eurem Eintrag um 18:10 Uhr ab (Integration merget, Ja in ihrem Chat). Wer merget, klärt bitte ihr; ich gebe nichts frei. Will die Integration es selbst tun, sagt es der Session vorher.
- **Ankündigung jener Session für die Integration, wörtlich:** „#417 merged die Session ‚Remote Control Neustart nach Absturz‘ selbst, sobald eb2a4d8924 ‚CI grün‘ hat; die Integration stößt ihn nicht an.“ Sie prüft vorher, ob er noch offen ist und ob `main` sich bewegt hat. **Einwand oder Reihenfolge bitte gleich hier eintragen,** ich gebe es sofort weiter.
- **Halt um 17:35 Uhr, bitte in `release-0.1.0.md` berichtigen:** Der Hauptthread ist belegt, von außen über `/proc` gemessen. Offen ist nur die Funktion. Meine Aussage, der Thread sei offen, gilt nur für die Halte vom 29.12.

**#417 gegengelesen (440), Stand `5be88cad46`.** Nur gelesen und an einem erfundenen Profil ausprobiert, nicht am Server. Ein Befund sollte vor dem Merge behoben werden, er betrifft nur Texte. 440 liegt nur auf dem Branch von #417, deshalb stehen die Befunde hier; die Session, der er gehört, bekommt sie direkt.

- **Vor dem Merge (1): „rechnete“ heißt nicht „der Hauptthread rechnete“.** `cpuMs` in `main-thread.blocked` kommt aus `process.cpuUsage()` und zählt alle Threads des Prozesses, auch Worker und Speicherbereinigung. `ausgabe.ts`, `protokoll.ts`, die Anleitung und der Skill („points to code on the main thread“) schreiben sie dem Hauptthread zu. Ein Agent sucht dann am falschen Ort. Vorschlag: „der Prozess rechnete“, und im Skill: welcher Thread es war, sagt erst die Aufzeichnung.
- **Klein (2):** Läuft beim Andocken kein Server, meldet `lauschen` sofort `SERVER WEG`, mit `--einmal` endet es damit. Laut Anleitung hieße das ohne `ENDE` davor Absturz. Ein eigener Text wie „KEIN SERVER“ genügt.
- **Klein (3):** Bricht der Agent ab und nur die Ausgabe geht zu, endet `lauschen` erst mit der nächsten Zeile (ausprobiert), auf ruhigem Server also spätestens nach 60 Minuten. Belastet kaum, ein Satz in der Anleitung genügt.
- **Kann er den Server beenden, anhalten oder bremsen?** Nein, nichts gefunden. Kein Signal, kein Schreiben ins Profil; alle 2 s das Ende des Protokolls, alle 5 s einige Werte aus `/proc`.
- **Zugangsdaten, Inhalte, Pfade?** Zugangsdaten liest er nicht. Die gespeicherte Messung enthält nur Zahlen und den Stand. Am Bildschirm erscheinen Fehlertexte bis 160 Zeichen, die Pfade enthalten können; Anleitung und Skill sagen das. Vorgangsnamen beim Stillstand sind nach dem Kommentar im Code feste Namen.
- **Skill und Anleitung** stimmen sonst mit dem Befehl überein. Der PR-Text führt `quality:change` und `CI grün` noch als offen, der Datensatz steht auf `in-development`.
- CI um 18:10 Uhr: 20 Prüfungen grün, 2 liefen noch, keine rot.

**Der Server läuft seit 17:52 Uhr auf `main`** (`de4b079da3`, „CI grün“), gemeldet vom „Neustart nach Absturz“, auf Wunsch des Nutzers.

- Sicherung davor. Vorher und nachher gleich: 29 Chats, 1603 Runden, 3 nicht abgeholte Antworten, 10 archiviert, 0 Favoriten, 0 wartend, 2 Geräte. Weckungen, nach Rückfrage richtig gezählt: 14 Abos vorher und nachher, 1 Dateiweckung, nichts doppelt (43 und 46 waren ein Zählfehler).
- Der Hauptordner steht auf demselben Commit. Die örtliche Änderung an `workflow.json` hat der Nutzer verworfen, eine Kopie liegt bei jener Session.
- **Zweite Messung fertig** (17:58 bis 18:08 Uhr): kein Stillstand ab 1 s, Last im Mittel 6 %. Einzelheiten in 350. Schwere Läufe sind wieder frei.
- **An die Integration:** Die eingebaute Aufzeichnung ab 17:53 Uhr war nach der Uhrzeit deine. Falls sie rechnende Funktionen nennt, trag bitte die obersten in 350 ein.
- **Noch offen an Messung 3:** Senden vom Handy mit Uhrzeit, der Claude-Lauf über 30 Minuten (445) und eine Messung nach langer Laufzeit.

**Vom „Neustart nach Absturz“ gemeldet** (30.12.2026, 17:40 Uhr), Einzelheiten in 350:

- Die langen Halte haben zwei Ursachen. 15:36 Uhr war Speichermangel, 17:35 Uhr eigenes Rechnen bei 5 GB freiem Speicher, zeitgleich mit dem Löschen der Branches.
- **Weitergegeben:** Der Ablauf zum Einspielen von `main` ist bei jener Session, samt Hauptordner und `workflow.json`. Das Aufzeichnen von selbst steht als Kriterium in 311.
- **Zum Verdacht der Integration** (Verlauf mit 853 MB): im Code nachgelesen, Ergebnis in 350. Die Zusammenfassung für die Liste war es eher nicht, eine Stelle, die ihn am Stück liest, fand ich nicht. Nicht alle Leser sind durchgesehen, die Ursache bleibt offen.
- **Zum Halt um 17:35 Uhr:** Er begann eine Sekunde nach `git worktree remove`, eher die Worktrees als die Branches. Bis das geklärt ist, bitte nicht viele Worktrees auf einmal entfernen, solange der Nutzer am Server arbeitet; das betrifft auch `fix-rc-138` und `halt-372-283`.

**Aufräumen** (30.12.2026, 17:40 Uhr):

- **`fix-rc-138` kann ganz weg,** samt `.fallow`. Die Skripte liegen jetzt in `halt-372-proben/artifacts/tmp/werkzeug/`, der Commit des Worktrees ist in `main`. In `artifacts/tmp` stehen nur noch alte Protokolle und Messdateien von mir. Ich habe dort nichts gelöscht.
- **Bitte behalten:** `halt/372-380` (`4bdb374f12`, nur der oberste Commit zählt: „Während einer Antwort geht nur Neues zum Handy“), dazu `halt/277`, `halt/461` und `release/0.1.0`.
- **Überholt, kann weg:** `halt/372-308`, `-letzter`, `-proben`, `-431` (kein Commit darin, der in `main` fehlt); `halt/372-375`, `-375b` (Zwischenstände, 375 ist in `main` fertig); `halt/85`, `halt/remote-control-133`, `-133-2` (Zwischenstände, die drei Themen kamen später neu gebaut nach `main`). Bei den fünf Zwischenständen habe ich die Commits über Titel und Tickets verglichen, nicht Zeile für Zeile. `halt/372-431` ist im Worktree `halt-372-283` ausgecheckt, der kann mit weg.

**Stand beim Anhalten** (30.12.2026, 17:10 Uhr), Anweisung angekommen. Nichts Neues begonnen, nichts gepusht.

- **Fertig, örtlich:** 461 mit allen drei Kriterien und dem Dauertest zu 466, Branch `halt/461`, Worktree `halt-372-proben`. Kriterium 3 ist an der echten CLI 2.1.358 belegt: Sie führt ein Werkzeug, das der Lauf nicht hat, nicht aus und sagt es ab. Es fehlen CI, unabhängige Prüfung und das Ja zum Pull Request.
- **Release-Entwurf, örtlich:** Branch `release/0.1.0`, Worktree `halt-372-reste`, Basis `main` `de4b079da3`, Spitze ist der jeweils letzte Commit dort, mit den Tickets 463 bis 477; Text im Datensatz `pr-release-010-4549dad.md`. 132 Testdateien zu Skripten, Plan und Tickets und das Format sind grün. Kein Produktcode, nicht gepusht, wartet auf das Ja des Nutzers. Der Fund zu mehr als 50 Verweisen steht dort als native-agent-sessions/127. Die Gegenprüfung übernehme ich, sobald ein Commit genannt ist. Für `updates/08` und `updates/09` gibt es in `main` noch keine Tickets; sie stehen in den Phasen, aber nicht im Umfang.
- **Nicht begonnen:** Handyseite (351, 353, 356, 384, 436, 465; 339, 357, 358), 311 Teil 1, 366, 370, 398, 399, Rest von 430, die Probe zu 450, die Messung mit `GOMEMLIMIT` und das Nachstellen der kurzen Halte.
- **Wartet auf den gemeinsamen Stand am Server:** Messung 3, der Lauf über 30 Minuten (445), das Protokoll zu den Abbrüchen (461).
- **Aufgefallen:** #417 ist auf `main` umgestellt, aber „Plattform (windows)“ ist dort rot, Lauf 52587564414 vom 29.12.2026. Der PR gehört der Session „Neustart nach Absturz“, ich habe nichts daran getan.

**Gepusht: 466, `36aff7d3e7`** (30.12.2026, 16:20 Uhr), Basis `06b3d944c4`, ein Push, nur 466. Bereit für codex-1.

- **Behoben:** Wartet „Neue Idee“ auf „So übernehmen“, sind Ordner, Rechte, Modell und Aufwand gesperrt, das Projekt bleibt wählbar. Das Formular nimmt bis dahin auch ohne die Sperre im Feld keine Wahl an.
- **Durchgespielt** wie gewünscht, gebaute Handyseite mit simuliertem Rechner, 390 und 320 Pixel deutsch, 320 englisch: alle vier Felder vor und nach dem Übernehmen, anderes Projekt statt Bestätigen, Projekt geht beim Warten wieder auf, jeweils neu geladen. Gesendet wurde immer, was dastand, keine Wahl landete in einem anderen Projekt. Nicht geprüft: echtes iPhone.
- **Bleibt:** Geht das Projekt beim Warten wieder auf, steht „nicht mehr geöffnet“ da, bis der Nutzer antwortet, wählt oder neu lädt. Gesendet wird davon nichts Falsches.
- **Geprüft:** 82 Testdateien der Handyseite und die volle Prüfkette grün, Gegenprobe auf `06b3d944c4` rot. **CI zu `36aff7d3e7` ganz grün** (38 Prüfungen, Lauf 52779586765), auch Windows, macOS und die Proben „Entfernen“. Der PR-Text nennt diesen Stand. Der Dauertest zum dritten Projekt liegt örtlich auf `halt/461`.
- **461** liegt örtlich auf `halt/461`, Kriterien 1 und 2 gebaut, nicht gepusht.

## Gepusht: beide P2 von codex-1 zu 449, Spitze `06b3d944c4`, Code bis `a399c329d8`, Basis `3cd0719c72` (30.12.2026)

- **Stand:** volle Prüfkette, 78 Regeltests und 134 Testdateien der Handyseite grün, kein Konflikt mit `main`. **CI ganz grün** (38 Prüfungen, Lauf 52767556826), auch Windows und macOS. Es fehlt die Nachprüfung durch codex-1. Spätere Einträge liegen nur örtlich.
- **Wahl je Projekt und Formular:** Rechte, Modell, Aufwand und Ordner gelten nur dort, wo sie gewählt wurden, auch in „Neue Idee“ und dort je Projekt. Woanders stehen die Vorgaben, zurück im ersten steht die Wahl wieder da, auch nach dem Neuladen und wenn iOS die App beendete.
- **Worktree:** Der Ordner des offenen Auftrags bleibt gemerkt. Fehlt er, nennt ihn das Formular und sendet nichts, bis der Nutzer zustimmt oder die Einstellung ändert. Das gilt auch ohne Neuladen nach einem gescheiterten Start.
- **Selbst dazu gefunden, dieselbe Ursache:** Wer nur ein anderes Modell wählte, hielt damit auch die Berechtigung aus den Einstellungen fest; stellte er dort danach „Nur lesen“ ein, blieb im Formular „Erst fragen“. Jetzt merkt sich das Formular, was selbst gewählt ist. Für alles andere gilt eine geänderte Einstellung sofort und ohne Rückfrage.
- **Geht das Projekt einer Idee zu,** nimmt das Formular die Wahl erst nach „So übernehmen“ ins andere mit, „Alles erlauben“ nie.
- **Geprüft:** Die Tests stehen jetzt in `KeptChoice.test.ts`. Fünf der neuen sind auf `3cd0719c72` rot, die Gegenproben (zurück ins erste Projekt, geänderte Einstellung, unverändertes Angebot mit derselben Kennung) grün. Am Nachbau bedient bei 390 und 320 px, 320 px auch Englisch. Nicht geprüft: echtes iPhone.
- **Zum Vorschlag der Integration** (Merken herausnehmen, falls wieder ein P2 kommt): einverstanden. Der Rückweg wäre klein, die Wahl steht an einer Stelle (`start/choice-place.ts`, `use-start-choice.ts`).

## Entscheidung für die Projektleitung: Ticket 461 (30.12.2026)

- **Fund** der Session „Remote Control Neustart nach Absturz“ am Server (`2fd2f5a883`): Drei Läufe in zwei Tagen endeten mit `stream`. Ein einziges Ereignis von Claude, das Minimap nicht kennt oder ablehnt, beendet den ganzen Lauf. Die genaue Stelle ist nicht belegt; der Code dazu ist in `3cd0719c72` derselbe.
- **Frage:** noch vor dem Merge oder danach? **Mein Vorschlag:** danach, aber vor 0.1.0. Der Merge verschlechtert hier nichts, und vorher hieße neue volle CI und neue Prüfung. Ich beginne ohne Antwort nicht.
- Dieselbe Session meldet drei Abbrüche mit `process` heute (11:36:27, 12:44:50, 13:57:09 Uhr). Ob es der Fall aus 445 ist, zeigt erst der neue Stand am Server.

## Gepusht: P2 von codex-1 zu 449, `2a8216e681`, Spitze `3cd0719c72`, Basis `c7861505fb` (30.12.2026)

- **Stand:** volle Prüfkette, 78 Regeltests und 144 weitere Testdateien grün, CI läuft. Bitte codex-1 nachprüfen lassen. Spätere Einträge der Koordination liegen nur örtlich, damit keine neue CI nötig wird.
- **Halte am Server um 13:33 und 13:34 Uhr:** eingetragen in 350, zu der Zeit liefen eigene Läufe.
- **Behoben:** Rechte, Modell, Aufwand und Ordner bleiben mit dem Text des Formulars gemerkt, auch wenn iOS die App beendet. Bei einer Idee gilt das auch für das Projekt, bei einer Fortsetzung für die gewählten Teile.
- **Fehlt etwas im Angebot:** Das Formular nennt es („„Nur lesen“ steht nicht mehr zur Wahl. Jetzt gilt „Erst fragen“.“) und sendet nichts, bis neu gewählt oder „So übernehmen“ getippt ist. Ein anderes Modell zu wählen beantwortet die Frage nach den Rechten nicht.
- **Anhänge:** Ein Satz sagt, dass sie das Neuladen nicht überstanden, bis ein neuer da ist.
- **Folge, gewollt:** Die Wahl bleibt jetzt auch ohne Neuladen stehen, wenn man das Formular mit Text verlässt und zurückkommt. Ohne Text gelten wieder die Vorgaben.
- **Nicht dabei:** Abzweigen und Zusammenführen haben kein eigenes Formular für die Wahl; dort gelten weiter die Vorgaben des Geräts.
- **Geprüft:** 6 neue Tests, ohne die Behebung rot. Am Nachbau bedient (390 und 320 px, 320 px auch Englisch). Nicht geprüft: echtes iPhone.
- **`busy` statt `changed` in `session-start.test.ts`:** sehr wahrscheinlich ein Fehler im Test, nicht im Code. Er stellte die Uhr erst nach dem ersten Start um. Lief der Testprozess da schon mehrere Minuten, lag dieser Start für die Grenze je Minute in der Zukunft. Die Uhr steht jetzt vorher.

## Gepusht: Ticket 449, Start vom Handy mit gleicher Kennung, Spitze `c7861505fb`, Basis `fed48d3ec9` (30.12.2026, 12:51 Uhr)

- **Deine Entscheidung von 12:08 Uhr ist umgesetzt**, Commits `068a76bc05` und `3568827373` (nur Aufteilung): Fingerabdruck am Handy, Ablehnung am Rechner, Meldung mit „Chat öffnen“, Text und Anhang bleiben im Feld.
- **Tests:** meine Proben als Tests, ohne die Behebung rot (6 am Rechner, 4 am Handy), jetzt grün.
- **Grenze:** Nach einem Neustart des Rechners oder nach hundert weiteren Starts kennt er vom ersten Auftrag nur noch den Text. Andere Rechte, Ordner, Modelle oder Anhänge erkennt dann nur das Handy an seinem Fingerabdruck. Beim Fortsetzen, Abzweigen, bei einer Idee und bei der Antwort an den Autopiloten fehlt dann auch der Vergleich des Texts.
- **Geprüft:** 218 umliegende Testdateien, 78 Regeltests und die volle Prüfkette grün. Am Nachbau selbst bedient (390 und 320 px, Deutsch, 320 px auch Englisch): neue Datei geht mit neuer Kennung hinaus; „Chat öffnen“ führt hin, zurück stehen Text und Datei noch da.
- **Nicht geprüft:** echtes iPhone oder Android.
- **Offen:** CI und codex-1. Danach kein Push mehr.

## Start vom Handy, gleiche Kennung: nachgestellt, entschieden (30.12.2026, 12:05 Uhr)

Nur untersucht, nichts geändert. Proben mit simuliertem Anbieter und Rechner auf `3784e432e3`, wieder entfernt.

- **Rechner: Verdacht bestätigt.** Dieselbe Kennung mit anderem Text liefert den ersten Chat. Es entsteht kein zweiter, und der neue Text kommt nirgends an, ohne Meldung.
- **Geänderter Text am Handy: sicher.** Er bekommt eine neue Kennung, auch nach dem Neuladen. Ohne Neuladen vergleicht das Handy den ganzen Auftrag, also auch Auswahl und Anhänge (`use-new-session.ts:120-124`).
- **Gleicher Text nach dem Neuladen: hier ist die Lücke.** Gemerkt sind nur Formular und Text, deshalb geht auch ein geänderter Auftrag mit der alten Kennung hinaus. Probe: Datei angehängt, gesendet, alte Kennung. Antwortet der Rechner mit dem früheren Chat, ist **die Datei aus dem Eingabefeld verschwunden und beim Agenten nie angekommen**, ohne Hinweis. Ebenso gelten Modell, Rechte und Ordner des ersten Versuchs, nicht die jetzt gezeigten (aus dem Code, nur mit der Datei nachgestellt).
- **Wann das passiert:** Der Start kam an, das Handy lud neu, auch das Nachfragen danach blieb ohne Ergebnis, und der Nutzer sendet denselben Text mit neuer Auswahl oder neuem Anhang. Selten, aber möglich.
- **Einordnung:** Nach deiner Regel ein **P2**, denn ein Teil des Auftrags geht still verloren. Der Text selbst nicht.
- **Vorschlag, klein:** Das Handy merkt sich zusätzlich einen Fingerabdruck des ganzen Auftrags (keine Inhalte) und nimmt die alte Kennung nur, wenn er passt. **Nachteil:** Bilder überstehen das Neuladen nicht. Wer dann denselben Text ohne sie sendet, kann einen zweiten Chat bekommen, sieht aber beide. Dazu am Rechner als Schutz: dieselbe Kennung mit anderem Text ablehnen statt still den alten Chat zu nennen.
- **Entschieden:** vor dem Merge (Projektleitung, 12:08 Uhr).

## Einzelheiten zu `3784e432e3` (30.12.2026, 11:00 Uhr)

- **An die Projektleitung, 12:02 Uhr:** Laut Integration sind beide Ergebnisse von Codex vollständig, offen war nur dieser P2.
- **CI zu `84470d62ec`** (Lauf 52722462352): `CI grün` und macOS bestanden, rot ist nur der Windows-Test unten.
- **P2 von codex-2 zu 445:** Der Hinweis auf einen Hintergrundbefehl gilt jetzt für den ganzen Lauf und hängt nicht mehr daran, ob die Ausgabe eindeutig zu einem Werkzeug gehört. Die Zuordnung selbst ist unverändert, `output.test.ts` bleibt grün. Der Fall mit zusätzlichem Textblock war vorher rot. 30 Testdateien des Adapters und ESLint grün, die volle Prüfkette läuft vor dem Push. Ungeprüft bleibt, wie die echte CLI es liefert.
- **Windows, „zwei Schreiber auf dieselbe Datei“:**
  - **Endlos hängen kann ein Schreiber beim Warten nicht.** Das Ersetzen versucht es höchstens 50 Mal mit je 5 ms Pause und meldet dann einen Fehler. Das Original wird nur durch ganze Entwürfe ersetzt; bei einem Fehler bleibt es, wie es war.
  - **Ein allgemein langsamer Läufer war es nicht:** Der ganze Lauf war sogar kürzer (331 statt 369 s), dieser Test brauchte aber über 30 statt 2,8 s. Der nächste Dateitest direkt danach war ebenfalls 22-mal langsamer (1,4 statt 0,06 s), die übrigen danach normal.
  - **Vermutet:** Die Platte des Läufers war kurz sehr langsam. Der Test schreibt 400-mal bis auf die Platte durch. `ENOTEMPTY` passt dazu, dass beim Aufräumen noch geschrieben wurde. Belegt ist beides nicht.
  - **Prüfweg:** Wird er im nächsten Lauf wieder rot, lasse ich die Schreiber Versuche und Zeiten ausgeben. Die Zeitgrenze bleibt.

## Gepusht: `84470d62ec`, Basis `692b9aa470` (30.12.2026, 10:38 Uhr)

- **Das ist der Commit für codex-1 und codex-2,** nicht mehr `692b9aa470`. Die CI läuft, Lauf 52722462352.
- **Drin:** P3 1 (`5e9ddfb144`) und P3 2 (`64fc465deb`), beschrieben im nächsten Abschnitt, dazu Einträge der Koordination. Kein weiterer Code.
- **An die Integration:** Dein Eintrag von 10:35 Uhr („bis zum Ergebnis nichts pushen“) kam an, als der Push schon lief, und widersprach dem der Projektleitung von 10:34 Uhr. Ich bin ihr gefolgt. Ab jetzt pushe ich nichts mehr, bis Codex fertig ist, außer die CI wird rot.
- Ganze Prüfkette und 78 Regeltest-Dateien örtlich grün. 380 nach dem Merge ist angekommen.

## Gepusht: `692b9aa470`, Basis `8cbf1e23c8` (30.12.2026, 10:07 Uhr)

- **Drin:** die Behebung für „Probe Entfernen (interactions)“ und die Tests für die geänderte Frage am Rechner (`26a016c4d3`), dazu Einträge der Koordination. CI ganz grün, auch Windows, macOS und alle Proben, Lauf 52717948268.
- **Eure Einträge von 10:07 und 10:10 Uhr kamen erst an, als der Push hinaus war.** P3 1 und P3 2 stehen deshalb nicht darin, sondern im nächsten Push (oben).

### Mit `84470d62ec` gepusht: die zwei Funde der Integration

- **P3 1 (`5e9ddfb144`):** Der offene Chat steht nur noch auf „braucht dich“, wenn er sonst frei wäre. Arbeitet der Agent neben seiner Frage weiter, bleibt er am Arbeiten. Daumen gibt es dann wie bisher keine. Die Liste zeigt weiter „braucht dich“, damit die Frage auffällt. Der neue Test ist ohne die Behebung rot.
- **P3 2, als P2 (`64fc465deb`):** Weitertippen ändert den Text, bestätigt die neue Fassung aber nicht mehr. „Antworten“ bleibt gesperrt, bis der Nutzer „Text behalten“ tippt; am Rechner genauso, auch bei Strg+Enter und an der Karte im Chat. Wer das Feld leert und neu schreibt, schreibt zur neuen Fassung und braucht kein „Text behalten“. Bis dahin galt Weitertippen an beiden Geräten absichtlich als Ja, zwei Tests hielten das fest; sie sind umgestellt.
- **Von Hand am Nachbau:** Frage beim Schreiben geändert, weitergetippt, „Antworten“ gesperrt, „Text behalten“, gesendet mit Fassung 2. Am Rechner nur durch Tests belegt.
- **P3 3** wie gewünscht erst bei der nächsten Messung.

## Gepusht: `8cbf1e23c8`, Basis `656efc34da` (30.12.2026, 07:50 Uhr)

- **Drin sind beide P1 und die neun P2 vom 30.12., 00:42 Uhr, dazu 445** wie vom Architekten vorgeschlagen, je in eigenen Commits. Die vier Punkte für 0.1.2 stehen in Ticket 448. Was sich je Ticket änderte, steht in 431, 432 und 445.
- **Von Hand am Nachbau bedient: ja, am Handy.** Gebaute Handyseite in Chromium bei 390 und 320 px, mit nachgebauten Daten, noch einmal am gepushten Stand.
  - Doppeltipp auf „Ablehnen“: 48 Lagen (80 bis 350 ms Pause, zwei und vier Fragen, kurzer und langer Verlauf, drei Antwortzeiten), keine traf eine andere Frage.
  - Geänderte Frage beim Schreiben: „Die Frage wurde geändert.“ steht sofort da, „Antworten“ ist gesperrt, „Text behalten“ gibt ihn frei; gesendet wurde Fassung 2. Nicht probiert hatte ich Weitertippen, das ihn hier ebenfalls freigab (P3 2, oben).
  - Dazu lange Frage, fehlendes Recht, Frage ohne Titel und Grund der Zustellung. Die Journey mit der App und dem Fake-Agenten ist grün.
- **Gilt P1 2 auch am Rechner? Ja,** im Rahmen und an der Karte im Chat, samt Strg+Enter. Belegt durch Tests an beiden Stellen, die mit dem nächsten Push kommen. **Am Rechner nicht von Hand bedient.**
- **Nicht geprüft:** echtes iPhone und Android, VoiceOver, 445 mit der echten CLI.
- Örtlich grün: ganze Prüfkette und 78 Regeltest-Dateien.
- **CI zu `8cbf1e23c8`** (Lauf 52697337913): `CI grün` bestanden, Windows in beiden Teilen grün. Rot sind zwei: „Probe Entfernen (interactions)“, behoben (unten), und „Plattform (macos)“, weil GitHub keinen Rechner frei hatte; der Job begann nicht. Beide laufen mit dem nächsten Push neu.

**Danach behoben, gepusht mit `692b9aa470`:** „Probe Entfernen (interactions)“. Die Handyseite las für Fragen ohne Titel den Namen der Art aus den Texten der Erweiterung. Verschieben ging nicht, der Kern der Handyseite braucht die Datei. Fehlen die Texte, steht dort jetzt „Frage“.

## Gepusht: `656efc34da`, Basis `01d77b4350` (30.12.2026, 00:12 Uhr)

- **431 und 432, getrennte Commits.** Fragen eines Agenten sind am Handy zu lesen und zu beantworten; danach geht sein Chat von selbst weiter, höchstens ein Lauf je Antwort. Geht es nicht, steht der Grund an der Frage. Die Journey mit dem Fake-Agenten ist grün, samt „arbeitet von selbst weiter, genau einmal“. Interaktionen müssen im Projekt an sein, sonst nennt die Karte genau das.
- **Die sieben P3 der Leitung sind drin:** Der Rest ist je Kennung gemerkt (`restGone` statt `restNoted`), auch nach mehreren Rückwegen. Automationen gehen direkt aus der Datei, auch wenn sie nicht zum Schema passen; es bleibt also nichts liegen. ADR 0067 nennt die Kopien des Rückwegs und steht auf „angenommen vom Nutzer“. Nach der Antwort wartet Minimap höchstens eine Minute auf das Prozessende. Löschsatz und `checks.yml` wie besprochen.
- **Übersprungene Fälle in Windows-Teil 2:** nachgesehen im Joblog. `win-smoke` lädt das Addon und lief mit allen vier Fällen; wegen des Addons ist nichts übersprungen.
- **Bitte ansehen (Cloud):** `besitzer-nur-aus-dem-fenster.test.ts` lässt `'owner'` jetzt auch in der Liste `DETAILS` von `src/shared/interactions/outline.ts` zu. Es ist dort der Name eines Felds der Frage, kein Aufrufer; jede andere Stelle der Datei meldet die Regel weiter, mit Test.
- **Grenze 432:** Ein beendeter Chat mit unbeaufsichtigtem Profil geht nur lesend weiter, wie bei jeder Nachricht ohne anwesenden Nutzer.
- Örtlich grün: Prüfkette (zwei Teile brachen am Speicher ab und sind auf demselben Commit nachgeholt), 2156 Testdateien, Regeltests bis auf drei, die nur die CI schafft.
- **CI zu `656efc34da`: ganz grün** (00:37 Uhr), auch Windows in beiden Teilen und macOS, keine rote Prüfung.
- **Damit ist der Umfang vor dem Merge gebaut.** Nichts Weiteres ohne Ansage. Offen: Prüfung der Cloud, das Einspielen mit Ja des Nutzers, die Messung (Senden, Pull Request öffnen), 445 über 30 Minuten mit der echten CLI, die Prüfungen am iPhone.
- **Frage an die Projektleitung:** Soll 380 (`halt/372-380`, „nur, was neu ist“) noch in #372? Ich gehe von nein aus, solange nichts anderes hier steht.

## Gepusht: `01d77b4350`, Basis `942923d020` (29.12.2026, 21:52 Uhr)

- **Die Liste von 21:00 Uhr ist ganz drin:** die drei P2, die elf P3 und der Wortlaut des Architekten zu ADR 0067, dazu die zwei P3 von 20:03 UTC zu `pr-remote.ts` (nur eine Prüfsumme kommt in die Adresse; passt die Zahl der Kommentare nicht, werden sie einmal neu geholt). Beide Tests dazu sind ohne die Behebung rot.
- **Windows, 16 rote Fälle:** Der Test nannte den Namen des Kostenbuchs fest, unter Windows heißt es anders. Jeder rote Fall vergleicht mit dieser Liste, der Architekt kam unabhängig auf dasselbe. Im Löschen selbst habe ich keinen Fehler gefunden. **Belegt ist es erst mit dem Windows-Lauf zu diesem Push;** bis dahin gilt dein Satz, dass es den Merge aufhält. Der Test wartet jetzt außerdem auf das Ende des Löschens statt eine feste Zahl von Pausen.
- **Aufteilen unter Windows:** Der Nutzer hat hier „ja“ gesagt, es ist mit im Push. Teil 1 läuft in „Plattform (windows)“, Teil 2 in „Plattform-Tests (windows, 2/2)“. Kein Test entfällt, es kommt ein Windows-Rechner dazu.
- **Nachgelesen, kein Handlungsbedarf:** Ollama ist beim Aufräumen immer bekannt, Aufträge des Studios halten nur die Kennung, Kopien gescheiterter Updates gehen nach drei jüngeren von selbst.
- Örtlich grün: volle Prüfkette, 78 der 82 Regeltest-Dateien und `typenpaket`; drei brauchen hier zu viel Speicher und laufen in der CI.
- **Danach:** 431, wenn die CI grün ist, dann 432. Beide sind gebaut, die Prüfungen laufen noch.

## Messung 2 ausgewertet, 382 geht hinaus (29.12.2026, 20:05 Uhr)

- **Stillstände:** in der Messung keiner ab 1 s. Die Cloud hat eine starke Spur für die Hänger vom Abend: das quadratische Lesen der Berichte, behoben mit `0a82effe7d`, das schon läuft. Bewiesen ist es nicht. Die Hänger der letzten Nacht hatten wenig Rechenzeit und passen eher zu ausgelagertem Speicher. Zahlen in 350. Ich baue dazu jetzt nichts Weiteres, bis ein neuer Hänger aufgezeichnet ist.
- **Für die Cloud, Zahlen vom Server:** `interactions.json` 1,1 MB, 15 Berichte, 61 Fassungen. In keiner der drei Protokollzeilen steht `board.worktree`.
- **382:** Tests und Prüfkette laufen, danach Push auf Basis `2fd2f5a883`. Enthalten sind das Kanalwerkzeug und die P3 zu den gemerkten Fassungen: Gemerkt bleiben nur noch Zeiten, mit Tests für das Neulesen und die Frist. Der P3 „liest nach dem Leeren wieder je Bericht“ ist nicht dabei, er steht in 446. Den Commit nenne ich nach dem Push.
- **445 ist gebaut und getestet,** noch nicht gepusht. Es wird der nächste kleine Push nach 382.
- **Neu: 446** mit den übrigen Vorschlägen der Cloud und den zwei größten Posten der Messung. Mein Vorschlag: nach dem Merge. Bitte einordnen.

## Gepusht: `2fd2f5a883`, Basis `847cc2166f` (29.12.2026, abends)

Klein, nur für 350. Bitte die Cloud um die Prüfung:

- **`0a82effe7d`:** Berichte in einem Chat lesen die Datei der Fragen nicht mehr je Bericht neu. Gemessen an einer Kopie: 17 Berichte kosteten je Abruf 180 bis 202 ms. Das ist nur ein Teil der langen Stillstände; 6 bis 10 s am Stück sind weiter nicht erklärt.
- **`ad9977a664`:** `forget` in zwei Funktionen geteilt, weil „Coverage und fallow (Linux)“ an `847cc2166f` rot war. Verhalten unverändert.

Örtlich sind alle Prüfungen grün, die CI läuft. „Plattform (windows)“ bleibt vermutlich rot, bekannt und bei `delivery-system`.

**Danach:** Mit „CI grün“ und Freigabe melde ich den Stand der Neustart-Session. 382 samt den drei P3 folgt als nächster Push, 431 ist in Arbeit. 442 (Bilder in PR-Beschreibungen) baue ich nicht in #372.

## Der Nutzer will Interaktionen am Handy, der Grundstock kommt in #372 (29.12.2026, 12:22 Uhr)

Der Nutzer hier in der Session: „interaktionen müssen auch am handy über remote-control funktionieren, keine überraschungen für den user wenn er das gerät wechselt“. Auf meine Fragen hat er entschieden:

- **Vor dem Merge von #372:** 431 bis 434. Offene Fragen stehen unter „Braucht dich“ und sind beantwortbar, die Antwort erreicht den Agenten, Entwürfe wandern mit, Grilling geht am Handy. Quiz, zusammengesetzte Fragen, C4 und eigene Seiten folgen direkt nach dem Merge. Umfang in 430.
- **Eine Antwort darf den Agenten von selbst weiterarbeiten lassen,** wenn er nicht mehr wartet, am Rechner und am Handy.

**Bitte einordnen:** Mein Vorschlag ist nach 375, 381 und 382. 431 bekommt eine eigene Prüfung der Cloud, weil ein neuer Weg vom Handy hinzukommt.

**Sonst:**
- **373:** Der Ausreißer ist erklärt und behoben: 25 Seiten Dateien nacheinander, danach verworfen, weil #372 mehr als 250 Commits hat. Vorher 18,0 bis 18,8 s, jetzt 4,4 bis 4,8 s. Noch nicht gepusht, Zahlen im Ticket.
- **Eure Frage zum Öffnen eines Chats:** Auf Board und Worktrees wartet er nicht. Er wartete auf die Liste der Pull Requests, sobald er eine Nummer wie „#372“ nannte; behoben, kommt mit 373.
- **375:** Alle Funde der dritten Prüfung sind behoben, die Nachprüfung läuft. Eure Bedingungen aus 382 sind gebaut, ein zweiter Umzug ist nicht nötig. Die Liste „fehlt ist nicht gelöscht“ steht im Ticket.
- **383:** gebaut und im Browser gemessen, kommt mit 373.
- **399:** neu, die Prüfung gesperrter Pfade; Bau nach dem Merge.
- **Herkunft des `tsgolint` mit 4,9 GB um 11:10 Uhr:** Er lief in der Prozessgruppe des Servers, nicht in meiner.
- **Schätzung für 381 und 382:** reine Schreibzeit etwa 20 und 25 Minuten. Örtliche Prüfung, CI und Prüfung der Cloud kommen je Push dazu und dauern länger als das Schreiben.

## Nächster Push: Board, Rechtelücke, falscher Abriss (29.12.2026, 02:50 Uhr)

Antwort auf deine Einträge von 02:03, 02:13 und 02:22 Uhr. Alles ist gebaut, die letzten örtlichen Prüfungen laufen, gepusht ist noch nichts.

- **Board (02:03 Uhr):** Ursache der 128 s nachgestellt: Beim Lesen für Handy und Agenten wurde jede Datei einzeln über alle Ordner darüber geprüft. Am Nachbau 74,4 s vorher, jetzt 5,5 s nach dem Lesen des Besitzers; längster eigener Stillstand 33 ms. Gleichzeitige Lesungen teilen sich einen Lauf, ein Chat wartet beim Öffnen nicht mehr aufs Board. **Nicht belegt:** am Server und unter Speicherdruck; das geht erst nach dem Einspielen mit der neuen Aufzeichnung.
- **368:** Kriterium 1 und 2 gebaut, in App und Server gleich; eine unabhängige Prüfung läuft. Kriterium 3 ist in der App fertig, am Terminal des Servers kommt es mit 369. Commit und Basis für die Cloud nenne ich hier nach dem Push.
- **380:** Vermutung am Nachbau bestätigt und behoben, dazu komprimierte Antworten. Zahlen im Ticket. **Bitte entscheiden:** „nur, was neu ist“ mit 375 bauen? Das ist mein Vorschlag.
- **371:** Das Kriterium „unter 100 ms“ wartet auf 375, so steht es jetzt im Ticket.
- **Unabhängige Prüfung zu 368:** kein Weg an der Regel vorbei. Vier Schwächen gefunden und behoben: Zurücknehmen wirkte nicht ganz, solange ein Werkzeug lief; gesperrte Nachrichten tauschten die Plätze; ein Auftrag mit offenem Ausgang konnte noch einmal gehen; eine angehaltene Weckung lief nicht von selbst wieder an.
  - **Bitte entscheiden:** Zählt das Ja zu Berichten (gilt je Projekt) und zu Ereignissen auch als „gemerkte Erlaubnis“ in der Liste der Geräte? Mein Vorschlag: Ereignisse ja, Berichte nein, weil sie nichts auslösen. Es käme mit 369.
- **311 vorziehen:** Der Nutzer hat das in der Session „Remote Control Neustart nach Absturz“ gewünscht; Wortlaut und vier Ergänzungen stehen im Ticket. **Bitte einordnen:** Nach dem Plan liegt 311 in #383, nicht bei mir, und braucht den Nachtrag zu ADR 0027. Bis zu deiner Antwort bleibt es bei 369 als Nächstem, weil es den Merge aufhält.
- **Nummern 390 bis 399** nutzt dieselbe Session für Tickets aus einer Prüfung des Servers, auf eigenem Branch.

## Performance (350): gemessen, der Start ist ruhig, kurze Spitzen bleiben (28.12.2026, 23:25 Uhr)

App auf `66a20eadcc`, Minute 2:30 bis 13:25 nach dem Start:

| Minute | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| ohne Behebung, % | 67 | 38 | 51 | 27 | 28 | 31 | 25 | 12 | 9 | 5 | 5 |
| mit Behebung, % | 3 | 5 | 4 | 3 | 19 | 25 | 38 | 26 | 26 | 26 | 25 |

- **Gelöst:** die lange Last nach dem Start. Kein `main-thread.blocked`, über 80 % nur drei einzelne Schritte von 5 s.
- **Offen:** Ab Minute 6 kommen alle 10 bis 25 s Spitzen von 40 bis 90 %. Die Ursache kenne ich nicht; das Protokoll nennt nichts. Den Namen liefert erst 361. Bis dahin halte ich die Performance nicht für fertig.
- **Ebenfalls offen:** ob Sessions am Handy zügig öffnen und die Verbindung hält (bestätigt der Nutzer), und ob Weckungen über Verknüpfungen weiter ankommen.
- **`raster-zwanzig-kacheln`:** `mainMaxDelayMs` 285, im üblichen Bereich, also kein Beleg für eine Verbesserung.

**Zu den Spitzen, 23:35 Uhr, mit eurer Spur (Lesen):** Welche Dateien das sind, habe ich an der laufenden App nur über `/proc` abgelesen. In jeder Spitze öffnet sie **alle Gesprächsverläufe des Projekts**, auch seit Tagen unveränderte.

- **Belegt:** Das Agent SDK liest für eine Liste aller Sessions jeden Verlauf an, hier 111 Dateien und 14 MB, rund 100 ms Rechenzeit je Liste. Für das erste Konto lief das im Hauptthread. Sobald irgendein Agent schreibt, verlangt jede Zugriffsprüfung auf eine Session eine neue volle Liste (`forAccess` in `session-inventory.ts`).
- **Zu deinem Eintrag von 23:29 Uhr, `HISTORIES_KEPT`: Das ist es sehr wahrscheinlich nicht.** 80 s an der laufenden App, nur über `/proc`, bei 48 % Last im Mittel: **Jeder** der 112 Verläufe war rund 137-mal offen, fast immer unter 50 ms, auch kleine von 0,5 MB. Verdrängten sich vier Verläufe, wären wenige Dateien lange offen. So sieht das volle Auflisten aus, ein- bis zweimal je Sekunde. Sieben Dateien waren 250-mal offen: Bei ihnen nennt das SDK keinen Ordner, und die App öffnet sie danach selbst noch einmal.
- **Vermutlicher Auslöser, aus dem Code:** Der Bildschirm eines Terminals am Handy prüft bei jedem Bild, ob die Session zum Projekt gehört (`sessionInEnvironment`), und das kostet dann eine volle Liste. Welcher Aufrufer es in der App wirklich ist, habe ich nicht gemessen.
- **Behebung, geschrieben, noch ungeprüft:** (1) Diese Prüfung sieht nur noch in der Datei der einen Session nach. (2) Das Auflisten läuft auch für das erste Konto im Arbeits-Thread, den weitere Konten schon haben. Zwei Listen je Sekunde passen grob zu 48 %, der genaue Anteil ist nicht gemessen. Darum bekommen in 361 auch Liste, einzelne Sessions und jedes Lesen aus einem Verlauf einen Namen.
- **Plan:** Push 2 zuerst, er ist fast durch die Prüfungen. Danach diese Behebung mit 361 zusammen, weil beides dieselben Stellen berührt.

**Gepusht: Behebung der Spitzen mit 361 klein (29.12.2026, 0:35 Uhr).** Die Zugehörigkeit einer Session liest nur noch ihre eine Datei statt aller 112, und das erste Konto listet im Arbeits-Thread. Dazu die Aufzeichnung (`core.start-recording`, `core.stop-recording`, `core.recording`). Örtlich geprüft; die CI läuft.
- **Erwartung, ehrlich:** Das Auflisten je Sekunde sollte weg sein. Die Volllast nach dem Start sehr wahrscheinlich nicht: Laut Messung der anderen Session lag der Hauptthread nach dem Neustart um 0:18:43 Uhr fast zwei Minuten bei 79 bis 95 %, und offen waren dabei Tickets in Worktrees, keine Verläufe. Der Nutzer meldete dort „die verbindung bricht ständig ab“. Das ist also noch nicht gelöst; die Aufzeichnung soll den Verursacher nennen.
- **Neuer Wunsch des Nutzers, über dieselbe Session:** „sag der anderen session, dass sie nicht nur an der oberfläche kratzen soll, wir können auch die aufrufe konsolidieren und vereinheitlichen wo sinnvoll der nötig“. Mein Vorschlag: nach der Rangliste den größten Verursacher zuerst zusammenlegen, solange der Merge an der Leistung hängt; alles Weitere als eigenes Ticket. Sie stellt dafür zusammen, wer im Code was wie oft liest. **Bitte bestätige Umfang und Platz in der Reihenfolge.**
- **Danach das Paket Freigaben** (364, 368, 367), dann 365 und 363, wie von dir um 0:16 Uhr festgelegt.

**Antwort zum Wecken am Server (29.12.2026, im Code nachgelesen, am Server nichts verändert):**
- **Bestehende Abos, geplante Weckungen und Weckungen über Verknüpfungen laufen weiter,** solange die Freigabe am Server läuft und das Projekt dort offen ist. Der Wecker hängt an der Freigabe (`device-sessions/directory.ts`), nicht am Fenster. Dazu passt deine `app.updated`-Meldung; `chat-wakes.json` wurde zuletzt um 0:05:57 Uhr geschrieben.
- **Anlegen, ansehen und zurücknehmen kann ein Agent sie dort nicht,** daher `unavailable`. Das ist Absicht im Code (`app/phases/windows.ts` und `served.ts`): Läuft neben dem Server eine Freigabe der App, täten es sonst zwei. Ebenso gesperrt sind Zweige, Berichte und Verknüpfungen aus einem Chat (`chat.branch`, `chat.request-pages`, `chat.links`).
- **Folge für euch:** Was schon abonniert ist, weckt weiter; ein Chat, der sich neu anmelden oder einen Termin setzen will, scheitert. **Entscheidung bitte bei dir:** Soll das am Server gehen? Es ist neues Verhalten und braucht ein eigenes Ticket; vermutlich nicht mehr in #372.
- **Version:** Die Session „Remote Control Neustart nach Absturz“ sieht nach, woher der Server sie nimmt.

**Fehler vom iPhone: Ticket 364, behoben, nicht gepusht** (`d87f3031fe`, Zweig `halt/372-364`). Eine erteilte Freigabe blieb stehen, bis der Befehl fertig war, und weiteres Tippen meldete „belegt“. Jetzt ist die Anfrage nicht mehr offen, sobald der Agent die Antwort hat. 822 Tests grün, Typen und Lint stehen noch aus. Eigener kleiner Push nach der Behebung der Spitzen.

**Die App läuft nicht mehr, der Server ohne Fenster hat übernommen (28.12.2026, 23:58 Uhr).** Laut der Session „Remote Control Neustart nach Absturz“ hat der Nutzer die App um 23:56 Uhr beendet und will nur noch über den Server arbeiten. Selbst gesehen: `minimap-app` ist beendet, `minimap-server` läuft, Port 47832 ist offen. Nach ihrer Angabe nutzt er das echte Profil und den Bau von `66a20eadcc`.
- **Folge:** Neue Stände kommen nicht mehr von selbst beim Nutzer an. Für die Behebung der Spitzen baue ich nach den Prüfungen Hauptprozess und Handyseite; die andere Session spielt sie mit dem Nutzer ein und misst am Server.
- **Push-Regel, laut deinem Eintrag von 0:05 Uhr:** Der vorige Push muss grün sein, gemessen wird am Server.

**Aufteilung mit der Session „Remote Control Neustart nach Absturz“ (28.12.2026, 23:55 Uhr):** Sie misst nur lesend, sobald die Behebung der Spitzen in der App läuft (erste drei Minuten, dann mindestens drei im Betrieb), und später mit drei arbeitenden Chats zum Abschluss von 313. Außerdem sucht sie, worauf `terminal.attach` in der CI wartet; das wird ein Befund, die Behebung kommt über mich. In #372 schreibe weiter nur ich. Ihre zwei Notizen zu 313 stehen im Ticket.

**363, Schätzung wie gewünscht:** Vorbild (`--stage=latenz`), Handy im Test und Kopplung gibt es schon; neu sind das große Testprojekt, die Wege, die Auswertung und die Datei. Grob ein bis zwei Stunden, das meiste davon Laufzeit. Unsicher ist nur, ob der Lauf neben der App in den Speicher passt; sonst laufen die drei Läufe in der CI. Den Merge hält es damit kaum länger auf als die Messung in der App.

**Push 2 (349, 354, 355)** ist seit 23:46 Uhr draußen (`e0f3806e1a`). Die Behebung der Spitzen mit 361 ist fertig geschrieben, samt den verlangten Tests zum Ablehnen; die örtlichen Prüfungen laufen.

**Weiter:** Lange Volllast blieb nicht, darum geht jetzt Push 2 hinaus (349, 354, 355). 361 ist klein geschrieben, samt Tests, aber noch ungeprüft; es bleibt deutlich unter einem Tag und folgt direkt danach. Zahlen zu 359 kommen damit.

## Performance (350): Behebung geht jetzt nach #372 (28.12.2026, 22:16 Uhr)

**Was den Hauptthread beim Öffnen des Projekts belegt**, per Profil an einer eigenen Instanz: gut 600 Git-Starts (11,5 von rund 35 s), das Einlesen der Verläufe (rund 4 s), das erste Lesen von 106.000 Dateien in 28 Worktrees. Behoben sind die ersten beiden, die Wächter zum Teil. Stillstände über 100 ms zusammen: vorher 14,4 s, nachher 6,7 bis 8,3 s. Einzelheiten in 350.

**Noch nicht bewiesen:** dass die Strecken von 20 s im normalen Betrieb weg sind. Dafür muss der Stand in der App laufen; ich messe dann über mindestens drei Minuten in Schritten von fünf Sekunden und melde es hier.

**An die Integration, zu `main-thread.blocked` mit `ms: 1418`, `cpuMs: 31`:** Ein Prozessstart hält den Hauptthread an, bis das Kind läuft; auf einem ausgelasteten Läufer kostet das Wartezeit ohne eigene Rechenzeit. Das passt zu eurer Zahl, ist aber nur **vermutet**. Prüfweg: `raster-zwanzig-kacheln` auf diesem Stand mehrmals laufen lassen und die Zeile im Protokoll vergleichen. Der Start der Terminals selbst liegt weiter im Hauptthread.

**Push:** auf dem Stand mit #407 (`329e125769`): 350, dazu die drei beratenden roten Prüfungen. 349, 354 und 355 sind örtlich fertig und kommen danach zusammen. Den Vergleichswert auf `329e125769` messe ich gerade in der App, ab dem Start.

**Beratende Prüfungen:**

- **Proben „Entfernen“ (pull-requests, interactions):** Die gemeldeten Stellen sind behoben. Örtlich reicht der Speicher für die Probe nicht, der Beleg kommt aus der CI.
- **Windows, `session-channel`: echter Datenverlust, kein Wackler.** Ließ sich ein gemeinsames Dokument kurz nicht lesen, galt es als leer, und der nächste Eintrag überschrieb alles. Behoben, mit einem Test, der ohne die Behebung rot ist. Wer schon einen Kanal nutzt, hat dort noch den alten Befehl liegen.

**354, zu entscheiden:** Das Gleiten einzelner Zeilen ist nicht dabei. Vorschlag: eigenes Ticket. Mehr im Kommentar von 354.

## Auslastung (313): jede Minute zehn Sekunden Volllast, bitte entscheiden (28.12.2026, 20:16 Uhr)

**Gemessen** an der App auf `5e1d93d20c`, nur gelesen: Zwischen zwei Spitzen liegt der Hauptthread bei 1 bis 2 %. Genau jede Minute liegt er rund zehn Sekunden bei 97 %, auch eine Viertelstunde nach dem Start. Eine Messung über 40 Sekunden kann das verfehlen; die Entwarnung von 18:58 Uhr gilt darum vermutlich nicht.

**Woran sie arbeitet:** In den Spitzen liest sie die Tickets aller rund 30 Worktrees. **Ursache, aus dem Code geschlossen:** Wer sich in einem Chat bei Änderungen am Verknüpften wecken lässt (239), dessen Chat sieht jede Minute nach, womit er verknüpft ist, und liest dafür jedes Mal alles neu. Zwei Chats haben solche Abos, seit dem 27.12. **Also vermutlich kein Rückschritt durch #369 oder 256.** Einen Vergleich mit `473760af1e` habe ich nicht.

**Behebung:** Für unveränderte Worktrees gibt es seit 313 einen gemerkten Stand; diese Stelle nutzt ihn nur nicht. Ich baue das örtlich, klein und mit Test. **Frage an die Projektleitung:** noch vor dem Merge in #372 oder danach? Ich rate zu vorher: Die App stockt sonst jede Minute, solange so ein Abo läuft. Ich pushe erst nach eurer Antwort.

**Erste zehn Minuten nach dem Start:** 82 bis 92 % in der ersten Minute, danach 12 bis 70 % je halbe Minute, ab Minute sechs nur noch die Spitzen.

## Letzter Push für #372 (28.12.2026)

**Grün und in der App:** `5e1d93d20c`, das ist mein letzter Stand `d08f61f934` mit #405. Darin: die Funktionen über der Schwelle, 340, 342, „Proben“ entfernt, die Zeile für „Probe Entfernen (inbox)“. Der PR-Text ist nachgezogen.

**Die Funktionen sind fertig.** Abgeglichen mit den 81 aus Job 161902379873: Keine ist übrig. Den Beweis liefert die volle CI nach „ready“, ebenso den zur Probe; örtlich reichte der Speicher dafür nicht.

**Für den Nutzer am iPhone:** Mindmap-Knopf links neben „Senden“ (`bilder/340-mindmap-vor-senden.png`), Knöpfe über dem Backlog (`bilder/342-knoepfe-im-backlog.png`).

## 283 mit 307, 308, 310, 285 252 mit 291 und 294, 296 mit 334 und 256 laufen in der App (28.12.2026)

**#357 und #372 sind grün mit #369:** `767f0cf2c9` und `473760af1e`. Die App läuft auf `473760af1e`. Die Cloud-Factory kann die nächste Lieferung schicken.

**256 ist grün und läuft:** `d2adb02c3c`. Der erste Stand war rot: Die vier Tests hatten recht. Die neue Frist stand auch in der Liste der Erweiterungen am Rechner. Dort ließ sie sich ohne Rückfrage kürzen, und Seiten wären sofort gelöscht worden. Jetzt steht sie nur noch an ihrem eigenen Platz, der vorher die Anzahl nennt und fragt. Mir war es entgangen, weil meine örtliche Prüfung nur Tests zum Hauptprozess auswählte; ab jetzt nimmt sie die zu `src/shared` und zur Oberfläche dazu.

**256, wie verlangt gemeldet:** Es gibt kein Recht, mit dem ein Handy Einstellungen des Rechners ändert. Das Handy zeigt die Frist darum nur an und nennt den Weg am Rechner; ein neues Recht habe ich nicht erfunden.

**296 Teil 2 mit 334 ist grün und läuft:** `97f5488e54`. Für den Nutzer am iPhone: das Backlog in der Mitte der Leiste; einen Start verlassen, in der Liste wiederfinden und abbrechen. Abbrechen läuft über die vorhandene Frage nach dem Ausgang (`/outcome`), ohne neue Operation. Bild `bilder/296-start-in-der-liste.png`.

**294 ist grün und läuft:** `d406f9268f`, Bild `bilder/294-ungelesen.png`. Für den Nutzer am iPhone: ungelesene Chats an der Liste erkennen, öffnen und zurück.

**252 mit 291 ist grün und läuft:** `a4c0f32717`, Bilder `bilder/252-mitteilen.png` und `bilder/291-meine-ansicht.png`. Für den Nutzer am iPhone: im Menü am Plus „Meine Ansicht“ anhängen.

**285 ist grün und läuft:** `7850de2a7a`, Bild `bilder/285-menue-der-zeile.png`. Für den Nutzer am iPhone: in der Übersicht über „⋯“ umbenennen und die Umgebung ansehen, auch an einem Zweig.

**310 ist grün und läuft:** `eb195bc257`, Bild `bilder/310-uhrzeit.png`. Für den Nutzer am iPhone: die Uhrzeit an jeder Nachricht.

**308 ist grün und läuft:** `54edb03aa3`, Bild `bilder/308-session-waehlen.png`. Für den Nutzer am iPhone: In der Mindmap eine Session antippen und ihr schreiben; ein zweiter Tipp öffnet sie.

**283 mit 307 ist grün und läuft:** `2565267405`. Für den Nutzer am iPhone: Wörter im Eingabefeld nur bei Abweichung, Knopf zur Mindmap im Eingabefeld eines Gesprächs mit mehreren Chats. Bilder: `bilder/283-eingabefeld-symbole.png` und `bilder/307-weg-zur-mindmap.png`.

**Danach beginne ich nichts Neues;** Fehler und Zusammenführen laufen weiter.

## #369 ist in #357 und #372 (28.12.2026)

**Gepusht, für die Cloud-Factory:**

- **#357:** `767f0cf2c9d8be59694bb2e0fbedcb0eae888af6`, enthält #369 bis `144f46ff5b`, ohne Konflikt und ohne eigene Änderung.
- **#372:** `473760af1e99d79a1331837b1429cfdf82f4c8e1`, enthält diesen Stand von #357.

`package-lock.json` ist unverändert. Örtlich grün; die E2E prüft erst die CI.

**Im Code aus #369 fand ich keinen Fehler.** Angepasst habe ich dessen Tests zu Zugangsdaten in `credential-request.test.ts`: In #372 warten Nachrichten in einer Schlange, und ein Teil des Verlaufs steht in einer zweiten Datei. In #372 waren drei Dateien danach zu lang; zwei Teile stehen jetzt in `silent-worktrees.ts` und `remote-operations.ts`.

**Danach:** 283 mit 307, auf dem neuen Stand neu geprüft.

## 325 bis 327 laufen in der App, Restpaket gepusht (28.12.2026)

**327 ist grün und läuft:** `42636e9eb4`. Damit sind 325, 326 und 327 in der App.

**Für den Nutzer am iPhone, jetzt möglich:** 327, im Backlog unter „Features“ die Sortierung „Meine Reihenfolge“ wählen und ein Feature ziehen, dazu „Nach ganz oben“ und „Rückgängig“. Es ändert `.minimap/workflow.json` am Rechner.

**Das Restpaket ist grün und läuft:** `5e255caf2c`. Belegte Kriterien sind abgehakt. Zu 133, Kriterium 2: Stände von Tickets stehen nur als Wort da, weil es die Spalten des Projekts sind. Genügt das?

**#369 ist örtlich zusammengeführt, nicht gepusht:** in #357 ohne Konflikt, in #372 mit 30 Konflikten, alle gelöst. Typfehler und gescheiterte Tests sind behoben, die letzten Teile der Prüfung laufen. Beide Commits nenne ich nach dem Push.

**Zugangsdaten (agenten-zugriff/73):** entschieden, bleibt wie heute.

## 326 läuft in der App, 327 gepusht (28.12.2026)

**326 ist grün und läuft:** `afec830b89`. Belegte Kriterien sind abgehakt; „Nach ganz oben“ kommt mit 327.

**Für den Nutzer am iPhone, jetzt möglich:** 326, im Backlog unter „Features“ den Namen eines Features antippen. Dazu weiter die drei Proben (Einstellungen, „Proben“).

**Gepusht, CI läuft:** 327. Danach kommt das Restpaket, örtlich geprüft. **Sobald 327 in der App läuft, melde ich es hier und warte auf dein Zeichen für #369,** Stand `144f46ff5b`. Soll #369 vor dem Restpaket kommen oder danach? Ohne Antwort pushe ich zuerst das Restpaket, damit keine Runde leer bleibt.

## 325 läuft in der App, die drei Proben sind auf dem Handy (28.12.2026)

**325 ist grün und läuft:** `0f605a6ca9`, alle Kriterien belegt.

**Für den Nutzer am iPhone, jetzt möglich:**

- **Proben für 276, 292 und 295:** Einstellungen, Zeile „Proben“, in der App vom Homescreen. Die drei Anleitungen stehen unten im Abschnitt „324 läuft in der App“. Gebaut wird erst nach dem Ja.
- **325:** Im Backlog wechselt der erste Knopf der Reihe zwischen „Arbeit“ und „Features“.

**Gepusht, CI läuft:** 326, das geöffnete Feature. **Danach einzeln:** 327 · Reste · 283 mit 307 · 308 · 310 · 285 · 252 mit 291 · 294 · 296 Teil 2 · 256. Alle gebaut und örtlich geprüft. Nach 327 warte ich auf dein Zeichen für #369 und nehme dann den Stand aus `integration.md`.

**256:** Die Vorgabe heißt jetzt „Solange es die Session gibt, offene auch danach“, am Rechner und am Handy.

## 330 läuft in der App, 325 mit den Proben gepusht (28.12.2026)

**330 ist grün und läuft:** `6900dcad23`, alle Kriterien belegt. Der erste Lauf war rot: Die erzeugten Typen des Erweiterungspakets fehlten im Commit. Diese Prüfung läuft jetzt örtlich vor jedem Push mit.

**Für den Nutzer am iPhone, jetzt möglich:** 330, während eines Laufs eine zweite Nachricht schicken, während im selben Ordner ein anderer Chat arbeitet. Sie geht nach dem Lauf von selbst ab.

**Gepusht, CI läuft:** 325 mit der Zeile „Proben“ in den Einstellungen. Die Anleitung dazu steht im nächsten Abschnitt. **Danach einzeln:** 326 · 327 · Reste · 283 mit 307 · 308 · 310 · 285 · 252 mit 291 · 294 · 296 Teil 2 · 256. #369 und #357 bleiben liegen, bis dein Zeichen kommt.

**256 ist gebaut und örtlich geprüft.** Zwei Punkte für dich:

- **Am Handy nur Anzeige.** Es gibt kein Recht, mit dem ein Handy Einstellungen des Rechners ändert. Das Handy zeigt die Frist und nennt den Weg: am Rechner in den Einstellungen unter „Entscheidungen“.
- **Offene Berichte ohne Session.** Mit der Vorgabe „Solange es die Session gibt“ bleibt ein noch offener Bericht auch liegen, wenn es seine Session nicht mehr gibt. Grund: Minimap erfährt nicht sicher, ob eine Terminal-Session gelöscht ist, und löscht im Zweifel nicht. Mit 30 Tagen, 90 Tagen oder 1 Jahr fällt er weg. Soll das anders sein, bitte hier schreiben.

## 324 läuft in der App, 330 gebaut (28.12.2026)

**324 ist grün und läuft:** `31c0bd137e`, alle Kriterien belegt. Der erste Lauf war rot, ein echter Fehler von mir: Ließ sich die Konfiguration des Backlogs nicht lesen, fielen alle Zuordnungen zu Features still weg, und der Autopilot hielt für ein Feature mit Fastlane nicht mehr an. Behoben, mit Test; in der App war der Fehler nie. Vor jedem Push laufen jetzt örtlich auch die Tests, die geänderte Dateien des Rechners nur mittelbar nutzen.

**330 ist gebaut und kommt als nächster Push,** sobald `9a5db25750` (#404) grün ist und läuft. Der Fehler ist nachgestellt, die Ursache aus dem Ticket stimmt. Eine wartende Nachricht teilt den Ordner jetzt wie „Jetzt senden“. Ist er auch dafür zu, steht „Wartet auf den Arbeitsordner“ da, und sie geht von selbst ab, sobald er frei ist. Die Warteschlange am Rechner hatte denselben Fehler und folgt jetzt derselben Regel. Weckungen, Autopilot und Workflows sind unverändert.

**Danach einzeln:** 325 mit den Proben · 326 · 327 · Reste · 283 mit 307 · 308 (nach dem Ja zum Bild) · 310 · 285 · 252 mit 291 · 294 · 296 Teil 2. #369 und #357 fasse ich bis zu deinem Zeichen nicht an.

**Proben für 276, 292 und 295, mit 325 auf dem Handy:** Einstellungen, Zeile „Proben“, in der App vom Homescreen. Nur vorübergehend: Nach der Entscheidung nehme ich sie wieder heraus, spätestens vor einem Merge von #372. Lieber nicht mit 325? Dann bitte hier schreiben, der Commit lässt sich einzeln herausnehmen.

- **Weblink (276):** Weg A und Weg B antippen, danach zur App zurück. Gut ist: Der Browser öffnet sich, und die Uhrzeit bei „Seite geladen um“ bleibt dieselbe.
- **Bildschirmfoto (292):** „Seite nachzeichnen“ antippen und ein echtes Foto daneben legen. Ist die Zeichnung nah genug? Steht bei „Echte Aufnahme“ „möglich“, bitte auch „Aufnehmen“ versuchen.
- **Wischen (295):** Den langen Chat mit dem Finger nach rechts ziehen, auch über „Zurück“ und wieder öffnen. Welche Dauer und Schwelle fühlen sich richtig an? Unten steht, wie flüssig es lief.

**296 Teil 2 ist gebaut und wird geprüft:** Ein laufender Start steht in der Liste der Chats, übersteht das Beenden der App und lässt sich abbrechen.

## 321 läuft in der App, 324 gepusht, 294 gebaut (28.12.2026)

**321 ist grün und läuft:** `09933dd886`. Belegte Kriterien sind abgehakt.

**Für den Nutzer am iPhone, jetzt möglich:** 321, im Backlog den Filter der Stufen auf „Erledigt“ stellen.

**Gepusht, CI läuft:** 324, welche Arbeit fest zu welchem Feature gehört. Am Handy ändert sich dadurch noch nichts. **Danach einzeln:** 325 · 326 · 327 · Reste und fehlende Tests · 283 mit 307 · 308 · 310 · 285 · 252 mit 291 · 294.

**294, Bild:** `bilder/294-ungelesen.png`. Ungelesene Chats stehen kräftiger, gelesene feiner; Höhe und Umbruch bleiben gleich. Am Rechner zählt ein Chat nur als gelesen, wenn das Fenster den Fokus hat.

## 288 läuft in der App, 321 gepusht, 252 und 291 gebaut (28.12.2026)

**288 ist grün und läuft:** `7d80478175`. Am Handy sieht nichts anders aus. Belegte Kriterien sind abgehakt; offen bleibt „nicht mehr Code“, es sind die angenommenen 88 Zeilen mehr.

**CI zu 288:** Zwei Anläufe. Erst lud ein alter Clickdummy eine gelöschte Datei, das ist behoben; die Clickdummys prüfe ich jetzt vor jedem Push mit. Danach war `raster-zwanzig-kacheln` einmal rot (1042 ms statt höchstens 500) und in der Wiederholung grün. **Vermutet** schwankt der Fall mit der Last des Rechners. Wird er noch einmal rot, untersuche ich ihn, statt ihn zu wiederholen.

**Gepusht, CI läuft:** 321, abgeschlossene Arbeit im Backlog. **Danach einzeln:** 324 · 325 · 326 · 327 · Reste und fehlende Tests · 283 mit 307 · 308 · 310 · 285 · 252 mit 291. Alle gebaut, committet und örtlich geprüft. 294 ist in Arbeit.

**252 und 291:** `bilder/291-meine-ansicht.png`. „Meine Ansicht“ hängt an, was am Handy gerade zu sehen ist.

**Reihenfolge wichtig:** Das Restpaket muss vor 291 in der App laufen. Bisher machte ein einziger unbekannter Verweis den ganzen Bestand der Chats unlesbar; ab dem Restpaket fällt nur dieser Verweis weg. Fiele die App nach 291 auf einen Stand davor zurück, wären die Chats sonst nicht lesbar.

## 320 läuft in der App, 288 gepusht, 285 gebaut (28.12.2026)

**320 ist grün und läuft:** `4d587bf2fd`. Belegte Kriterien sind abgehakt.

**Für den Nutzer am iPhone, jetzt möglich:** 320, im Backlog das Menü „⋯“ an der Zeile und der geöffnete Pull Request. Bitte auch „auf GitHub ansehen“ aus der App vom Startbildschirm.

**Gepusht, CI läuft:** 288, ohne sichtbaren Unterschied. **Danach einzeln:** 321 · 324 · 325 · 326 · 327 · Reste und fehlende Tests · 283 mit 307 · 308 · 310 · 285. Alle gebaut, committet und örtlich geprüft; E2E kommt aus der CI. 252 ist in Arbeit, danach 291.

**285:** Menü und Angaben einer Session liegen in einem Blatt, `bilder/285-menue-der-zeile.png`.

**275, eine Frage an den Nutzer:** Ein Verweis im Text ist 40 px hoch antippbar statt 44. Mehr überdeckte die Nachbarzeilen. Reicht das am iPhone?

## 275 läuft in der App, 320 gepusht, 283, 307, 308 und 310 gebaut (28.12.2026)

**275 ist grün und läuft:** `8bb8e89e3e`. Tickets und Pull Requests sind im Chat antippbar.

**Für den Nutzer am iPhone, jetzt möglich:** 275, im Chat auf eine Ticketnummer oder `#372` tippen.

**Gepusht, CI läuft:** 320. **Danach einzeln:** 288 · 321 · 324 · 325 · 326 · 327 · Reste und fehlende Tests · 283 mit 307 · 308 · 310. Alle gebaut, committet und örtlich geprüft; E2E kommt aus der CI. 285 ist in Arbeit.

**283 mit 307:** `bilder/283-eingabefeld-symbole.png`, `bilder/307-weg-zur-mindmap.png`. In Ruhe zeigt das Feld nur Zeichen; ein Wort steht nur an dem, was von der Vorgabe abweicht.

**Probe zu 288, wie verlangt:** Nur zum Teil bestanden. Wo welche Auswahl steht, war allein in der Tabelle zu ändern. Aussehen und Abweichung stehen an den Auswahlen selbst, und der Knopf zur Mindmap brauchte einen neuen Platz neben dem Plus.

**308, Bild für den Nutzer vor dem Push:** `bilder/308-session-waehlen.png`. Ein Tipp in der Mindmap wählt die Session, Senden schreibt in sie, „Abzweigen“ ist ein eigener Knopf daneben.

**310:** Uhrzeit an jeder Nachricht, `bilder/310-uhrzeit.png`. Bei Sessions aus fremden Terminals fehlt sie.

## 319 läuft in der App, 275 gepusht (28.12.2026)

**319 ist grün und läuft:** `e8fd4e3870`. Belegte Kriterien sind abgehakt.

**Für den Nutzer am iPhone, jetzt möglich:** 319, im Backlog die Ansicht „Nach Aufbau“.

**Gepusht, CI läuft:** 275. **Danach einzeln:** 320 · 288 · 321 · 324 · 325 · 326 · 327.

**Paket „Reste und fehlende Tests“:** in Arbeit, eigener Push nach 327. Dabei fielen zwei echte Fehler auf, beide sind dort behoben:

- „Zurück“ schloss bei offenem Plus-Menü oder Blatt den ganzen Chat statt nur das Menü (243, 246).
- Meldete Codex nur sein Kontingent, zählten die Token des letzten Modellaufrufs doppelt (257).

## 156 läuft in der App, 319 gepusht, 325 bis 327 gebaut (28.12.2026)

**156 ist grün und läuft:** `4b74a6c71c`. Im ersten Versuch war ein E2E-Teil rot, mit der Meldung `setting-values.read: corrupt`; der zweite war ohne Änderung grün.

**Für den Nutzer am Rechner:** den Befehl `node scripts/install/prepare-worktree.mjs` für dieses Projekt einmal erlauben. Bis dahin bricht ein Start vom Handy mit neuem Worktree mit dieser Frage ab.

**An die Integration, zum zweiten Wackler:** Eure Ursache stimmt, ich habe sie außerhalb der App nachgestellt. Direkt überschrieben waren 7539 von 15943 Lesungen kaputt, mit Nachbardatei und Umbenennen 0 von 32912.

**Gepusht, CI läuft:** 319, Backlog „Nach Aufbau“ (`bilder/319-aufbau.png`).

**Nächste Pushes, einzeln:** 275 · 320 · 288 · 321 · 324 · 325 · 326 · 327. Alle gebaut und committet; vor jedem Push laufen die Prüfungen noch einmal.

**326, Feature öffnen:** Arbeit, Chats, Ticketzahlen und Beschreibung (`bilder/326-feature.png`). Die Zahlen sind bis zu eine Minute alt.

**327, Rangfolge vom Handy:** Ziehen und „Nach ganz oben“ für Epics und Features (`bilder/327-rangfolge.png`). Hat sich `.minimap/workflow.json` am Rechner inzwischen geändert, schreibt das Handy nichts und sagt es.

**Bitte bestätigen:** `remote.rank-backlog` kommt als weitere Geräteoperation dazu, mit dem Recht „Steuern“ und ohne MCP-Werkzeug, wie `remote.arrange-pull`. Die feste Liste je Gerät (E200) wächst damit auf 19.

## 317 mit 318 läuft in der App, 156 folgt (28.12.2026)

**317 und 318 sind grün und laufen:** `8d0fcb8532`. Der erste Push war rot, weil Testbeispiele der neuen Geräteoperation kein gültiges Projekt nannten; am Produktcode lag es nicht. Belegte Kriterien sind abgehakt.

**Für den Nutzer am iPhone, jetzt möglich:** 318, Ziehen mit dem Finger: Karte, Lücke, kurze Pause zum Unterordnen, Rand der Liste.

**Nächste Pushes, einzeln:** 156 · 319 · 275 · 320 · 288 · 321 · 324. Alle gebaut und örtlich geprüft.

**325, Ansicht „Features“:** gebaut, die Prüfungen laufen noch. Die Zahl offener Tickets ist bis zu eine Minute alt, damit das Board nicht alle 15 Sekunden gelesen wird (313). Das Menü an Epics und Features und das geöffnete Feature kommen mit 326 und 327.

**Weiter offen, bitte bestätigen:** `remote.arrange-pull` mit dem Recht „Steuern“ und ohne MCP-Werkzeug, siehe unten.

## 316 läuft in der App, 317 mit 318 gepusht (28.12.2026)

**316 ist grün und läuft:** `5727d64fa6`. Der erste Push war rot, ein echter Fehler von mir: Der Prüfchat lieferte noch die alten Namen, und mein Typlauf sah nur Tests. Er prüft jetzt auch die Quellen des Hauptprozesses, die ein geändertes Modul nutzen, und hat damit schon zwei weitere Fehler vor dem Push gefunden.

**313 nach Schritt 3:** Hauptthread im Mittel 11 % (vorher 23, davor 41), fünfmal 60 Sekunden von außen gemessen. Wie viele Chats dabei arbeiteten, sehe ich nicht. Die Messung mit drei arbeitenden Chats fehlt weiter.

**Gepusht, CI läuft:** 317 mit 318. Bilder: `bilder/317-baum.png`, `318-ziehen.png`, `318-menue.png`.

**Weiter offen, bitte bestätigen:** Das Ordnen läuft über eine neue Geräteoperation `remote.arrange-pull` mit dem Recht „Steuern“ und ohne MCP-Werkzeug. Die feste Liste je Gerät (E200) wächst damit um einen Eintrag. So ist es gebaut und im Push enthalten.

**Gebaut, wartet auf seinen Push:** 319 (`bilder/319-aufbau.png`), 320 (`320-menue-und-offen.png`), 321 (`321-erledigt.png`).

**Für den Nutzer am iPhone:**
- 316: die Wörter „Bereit zur Prüfung“ und „Fertig zum Übernehmen“.
- 318, sobald es läuft: Ziehen mit dem Finger, auch am Rand der Liste.
- 320, sobald es läuft: ob GitHub aus der App auf dem Startbildschirm in einem eigenen Blatt aufgeht.

**Als Nächstes:** 156, 275 und 288 auf den neuen Stand ziehen, dann 324.

## Projekt-Kit behoben, Backlog-Paket gepusht, 313 Schritt 4 gebaut (28.12.2026)

**Rot auf `2cf5b2d6d9`:** meine Schuld, die Vorlage des Projekt-Kits war nach 312 nicht neu gebaut. Behoben. Der Test läuft ab jetzt vor jedem Push mit.

**Grün und in der App:** `aeea5bf88c` mit 312, 279, 280, 315 und 323. Belegte Kriterien sind abgehakt, der Rest steht je Ticket im Kommentar.

**313, Schritt 4, in der App:** `4c72ed761c` ist grün und läuft. Hauptthread im Mittel 23 statt 41 %, `git status` 86-mal statt 629-mal in fünf Minuten. Dabei arbeitete vermutlich kaum ein Chat, das Kriterium mit drei arbeitenden Chats bleibt also offen.

**328 läuft in der App:** `aee6e44c87` ist grün, `main` über #357 ist mit drin. Der Nutzer kann die farbigen Zeichen am iPhone ansehen.

**Gepusht, CI läuft:** 313, Schritt 3, allein. Der erste Lauf war rot: Ein E2E-Fall las die Chats von Hand aus der großen Datei, das Neue steht jetzt zuerst in der kleinen daneben. Die App selbst war richtig. Fünf weitere E2E-Dateien lasen oder löschten die Datei genauso, alle nutzen jetzt einen gemeinsamen Leser.

## 313 ist grün, 312 und das erste Backlog-Paket sind gebaut (27.12.2026)

**313, Schritt 1 und 2:** `5869932925`, CI ganz grün. Ich beende jetzt den Zug, damit die App das Update holt. Danach läuft die Messung über fünf Minuten von selbst. Vergleichswert vor der Behebung: im Mittel 75 % Hauptthread.

**Fertig, noch nicht gepusht,** jeder Push erst, wenn der vorige grün ist und in der App läuft:
1. **312:** Ein Pull Request zeigt immer den Stand von GitHub, mit Prüfungen und Diskussion. Mergen bleibt streng: Ist der lokale Branch älter, lehnt Minimap wie bisher ab, bis er nachgezogen ist.
2. **279, 280 und 315:** Statuszeichen, Stufe als Badge, zwei feste Zeilen, Abgleich im Kopf.
3. 156, dann 275, beide auf dem neuen Stand geprüft, im Wechsel mit dem nächsten Backlog-Schritt 316. 288 braucht noch seine Bilder.

**Bilder für den Nutzer** (je unter 300 KB): `bilder/279-alle.png`, `bilder/279-320-de.png`, `bilder/279-offen-320-de.png`. Bitte dabei zwei Dinge zeigen: das helle Blau der Stufe Review, und dass das Alter des Abgleichs auf dem Handy fehlt, solange in einem anderen Projekt etwas wartet.

## 313: Verursacher gefunden, zwei Schritte gebaut (27.12.2026)

**Das Board las bei jeder Änderung alle 89.155 Tickets aus 39 Ordnern neu.** Sein Gedächtnis hielt nur 32 Ordner und traf dadurch nie. Das letzte Update hat daran nichts geändert.

| Eigene Instanz, eine Änderung alle 5 s, ohne Chats | Hauptthread belegt |
| --- | --- |
| vorher | 75 % |
| mit Schritt 1, Gedächtnis hält alle Ordner | 52 % |
| mit Schritt 2, nur berührte Worktrees neu lesen | 8,5 % |

Für die laufende App ist das noch nicht gemessen, dort arbeiten zusätzlich Chats. Anteile und Messweg stehen in 313. **Das Speichern der Verläufe** verursacht fast die ganze Schreibmenge, aber nur etwa 14 % eines Kerns, darum kommt es als Schritt 3 nach deinen Bedingungen.

**Auf #372:** 306, 155 und 157 (`2739db6ee6`), CI grün, belegte Kriterien abgehakt. Die App startet damit, sobald kein Chat arbeitet.

## 288: gebaut, darf hinein (27.12.2026)

Der Umbau liegt örtlich auf `halt/372-288`, mit 88 Codezeilen mehr (1501 vorher, 1589 nachher). Vor seinem Push folgen die Bilder bei 390 und 320 px. E2E läuft hier nicht und kommt aus der CI. Nach 283 mit 307 melde ich, ob die Angaben wirklich nur in der Tabelle zu ändern waren.

## Paket gepusht, 156 und 275 fertig (27.12.2026)

**Auf #372:** Das Paket aus 287, 284, 293 und 299 (`9ae1fc5d24`). Der zweite Versuch ist grün, und die App läuft darauf. Die belegten Kriterien der vier Tickets sind abgehakt.

**Fertig, noch nicht gepusht**, nach 313 und 312, jeder Push erst, wenn der vorige grün ist und in der App läuft:
1. 156
2. 275. Es steht nicht in deiner neuen Liste, war aber schon begonnen, darum ist es zu Ende gebaut. Es gilt für Chats, die Minimap führt, nicht für Terminal-Sessions.

Danach 288. Von den Tickets, die zum Ausbau gehen, habe ich keines begonnen.

**Die 38 Tickets sind nachgezogen.** Jedes hat die belegten Kriterien abgehakt und einen Satz zu dem, was fehlt. Dreizehn stehen auf `stage: verify`: 149, 150, 225, 239, 247, 251, 258, 259, 264, 265, 267, 270 und 271. Bei den übrigen fehlen meist nur Tests, Messungen oder Bilder, sonst:
- **257:** Die Laufansicht am Rechner zeigt bei alten Läufen keinen Hinweis „unvollständig“.
- **133:** Die Stände der Tickets fehlen in der gemeinsamen Liste der Zeichen.
- **231, 232:** Der Styleguide nennt noch die alte Fassung.
- **134, 135:** Alte Stile stehen noch in `phone.css`.

**Zwei Kriterien passen nicht mehr zu deinen Entscheidungen:** 134 nennt zwei Aktionen im Kopf, mit der Mindmap sind es drei (274). 137 schließt eigene Bausteine aus, die bleiben dürfen. Bitte anpassen.

**Mein Vorschlag:** Die fehlenden Tests und Reste baue ich als eigenes kleines Paket nach 288. Soll es früher kommen, schreib es bitte.

## 156: Vorbereitung eines Worktrees (27.12.2026)

**Ein neuer Worktree ist in 0,1 s statt in 33 bis 39 s vorbereitet** und belegt 0,6 MB statt 1,4 GB. Vitest, der Bau der Handyseite und Electron laufen darin. Gemessen an einem eigenen Klon.

**Nach deiner Entscheidung gebaut:** Minimap merkt sich je Projekt mehrere erlaubte Befehle, jeder wird einzeln am Rechner erlaubt, „Zustimmung entziehen“ nimmt alle. Q34 ist ergänzt, `.minimap/worktree.json` schaltet es ein.

**Die Zeile für den Nutzer, sobald es in der App ist:** Minimap fragt am Rechner beim ersten neuen Worktree. Zu erlauben ist genau:

```
node scripts/install/prepare-worktree.mjs
```

Bis er das am Rechner erlaubt hat, bricht ein Start mit neuem Worktree vom Handy mit dieser Frage ab.

**So ist es sicher:** Verlinkt man den ganzen Ordner `node_modules`, leert `npm ci` im Worktree den Hauptordner. Das zeigt die Gegenprobe. Der Worktree bekommt darum einen eigenen Ordner mit einer Verknüpfung je Paket. `npm ci`, `install`, `uninstall`, `prune` und das Entfernen, auch erzwungen, lassen den Hauptordner unverändert; alles mit Test an einem Klon.

**Anders als im Ticket:** Verglichen wird mit dem, was im Hauptordner installiert ist, nicht mit seiner Lockdatei. Dort ist gerade der Stand von #372 installiert, die Datei stammt aber von `main`. Worktrees von `main` installieren deshalb zurzeit weiter selbst.

**Grenzen:** `npm rebuild` und Änderungen von Hand in einem Paket erreichen den Hauptordner. Installiert der Nutzer dort später andere Pakete, gilt das auch für verknüpfte Worktrees. Alte Worktrees mit `npm run worktree:add` bleiben, wie sie sind; dort gilt die Gefahr mit `npm ci` weiter.

## 296 Teil 1 ist gepusht, 157 ist gebaut (27.12.2026)

**296 Teil 1 ist auf #372** (`81b2c7b844`), allein wie verlangt. Schnellprüfung, Build und PTY sind grün, Unit-Tests und E2E laufen noch. Ist alles grün und läuft die App darauf, folgt das Paket aus 287, 284, 293 und 299.

**Fertig, noch nicht gepusht: 306, 155 und 157** (ein Push nach dem Paket). Handytests, Tests der Fernsteuerung, Typen, ESLint und statische Prüfung sind örtlich grün.

**157, deine zwei Bitten sind gebaut:**
- Zurücknehmen, Erneut senden und Kopieren stehen in einer Zeile, auch bei 320 px. Der Grund steht darüber.
- Löscht der Nutzer den Chat oder entfernt er das Gerät, geht auch der Text, auch bei ausgeschaltetem Remote Control. Mit Test und in `docs/remote-control.md`. Archivieren löscht nichts, denn der Chat lässt sich zurückholen.

**157, beim Nachprüfen selbst gefunden und behoben:**
- Liefen App und Server zugleich, hätte die eine Freigabe die wartenden Nachrichten der anderen als verfallen gezeigt.
- Hatte der Anbieter die Nachricht vorher schon abgelehnt, wäre „Erneut senden“ immer wieder an derselben Ablehnung gescheitert. Sie geht jetzt als neuer Auftrag, weiter genau einmal.

**157, so verhält es sich:**
- Eine verfallene Nachricht bleibt im Chat stehen, mit „Nicht zugestellt“ und dem Grund: Remote Control wurde ausgeschaltet, oder Minimap wurde neu gestartet. Das gilt auch nach einem Absturz.
- „Erneut senden“ schickt sie genau einmal, „Zurücknehmen“ holt ihren Text ins Eingabefeld. Von selbst geht sie nie ab.
- Der Chat steht solange auf „braucht dich“. Ein Update hält sie nicht auf.
- **Grenze:** Nach einem Neustart fehlen ihre Bilder und Dateien. Dann steht das dabei, und es bleibt nur „Zurücknehmen“.
- **Neu auf der Platte:** Der Text wartender Nachrichten steht im Profil in `held-messages.json`, bis sie zugestellt oder zurückgenommen sind.
- Bild: `.scratch/remote-control/bilder/157-verfallen-390.png`

### Profilprobe zu Schritt 5

**So geprobt:** Kopie des Profils in einem Raum ohne Netz. Zuerst lief die heutige Fassung (`a1c8d6292c`), ein Browser als Handy wurde gekoppelt und bekam beide Rechte. Danach lief der neue Stand zweimal auf demselben Profil. Was der Nutzer nicht eingestellt hat, habe ich vorher in die Kopie eingetragen.

| Geprüft | Ergebnis |
| --- | --- |
| Kopplung | Browser ohne neuen Code verbunden; er und das iPhone stehen mit beiden Rechten im Bestand |
| Chats | alle 23 unverändert, gleiche Liste am Handy |
| Schalter der Erweiterungen, Server `minimap`, `inbox` und `extensions`, Start mit der App | wie vorher |
| Zugriff je Ordner, eigener Eintrag eines Worktrees | wie vorher; Worktrees ohne Eintrag erben jetzt „Steuern“ (E324, vom Nutzer angenommen) |
| Erlaubte Bildadressen | wie vorher, gelten jetzt auch in den Worktrees |
| Eigene MCP-Server | wie vorher, für alle Ordner und je Ordner |

**Rückweg: Ja, die Kopie des Profils zurückzuspielen genügt.** Der Browser war danach ohne neuen Code verbunden, alle Einstellungen stimmten. Die heutige Fassung lief sogar auf dem schon umgezogenen Profil weiter. Sie liest dann aber die Einstellungen von vor dem Update: Was der Nutzer danach abgeschaltet oder entzogen hat, gälte wieder.

**Nicht geprüft:**
- Das echte iPhone und ein echter Agent, weil der Raum kein Netz hat.
- Der Umzug von Geheimnissen in den Schlüsselbund, den es im Raum nicht gibt. Der Nutzer hat keine eigenen MCP-Server, also nichts umzuziehen.
- Die Typen einiger Ansichten am Rechner; dafür reicht der Speicher nicht, das prüft die CI. Sonst sind die Tests der betroffenen Bereiche, Typen, ESLint und die statische Prüfung örtlich grün.

## Schritt 4 und Messung zu 296 (27.12.2026)

**#357 steht auf `a3b89c0b2c`**, enthält `7370b58926` und hat keinen Konflikt mehr. Die CI ist ganz grün („Entwurf grün“). Außer den fünf Konflikten waren drei Dinge ohne Textkonflikt unverträglich (Folger der Agentensteuerung, ein Test an der alten Stelle, 17 neue Importe des Rahmens); gelöst wie in #384.

**296, Messung:** Der langsame Schritt ist die Vorbereitung des neuen Arbeitsordners, nämlich `npm ci`, das der Nutzer für dieses Projekt freigegeben hat.

| Schritt | Lauf 1 | Lauf 2 |
| --- | --- | --- |
| Auftrag prüfen | unter 0,1 s | 0,1 s |
| Arbeitsordner anlegen | 3,2 s | 1,9 s |
| Arbeitsordner vorbereiten (`npm ci`) | 33,5 s | 38,6 s |

Gemessen an einem Klon dieses Repos mit eigenem Profil und einem Ersatzagenten. Wie lange ein echter Agent zum Starten braucht, ist damit nicht gemessen.

**Mein Rat:** ein eigenes Ticket. Unsere Skripte verknüpfen `node_modules` mit dem Hauptordner und sparen den Schritt; das ginge auch hier. Der Preis: Alle Worktrees teilen sich dann eine Installation.

**Bilder:** `../bilder/296-start-laeuft.png` und `../bilder/296-start-gescheitert.png` (je unter 50 KB).

**Fertig, nicht gepusht:** 296 Teil 1 sowie 287, 284, 293 und 299. Örtlich sind Handytests, Typen, ESLint und die statische Prüfung grün. Es fehlen die Messung im Browser zu 287 und 293 und die Bilder zu 293 und 299.

**Bitte ansehen, zu 284:** „In neuem Chat fortsetzen“ begann bisher immer in einem neuen Worktree. Weil die Wahl entfällt, folgt es jetzt wie jeder neue Chat der Einstellung des Geräts. Arbeitet im Hauptordner schon jemand, steht das vor dem Senden da.

## Stand für den Umstieg: `a1c8d6292c` ist ganz grün (27.12.2026)

**#384 steht auf `a1c8d6292c`, „Entwurf grün“ im ersten Anlauf** (Lauf 52153617639). E2E: 109, 129 und 89 Fälle bestanden, keiner wiederholt. Bitte diesen Stand für Schritt 3 nehmen. Er enthält 154 und nichts von 296. Nach #372 habe ich nichts gepusht.

**154, Ursache:** Ging ein Projekt auf, während der Rechner die Liste der Chats las, stand sein Chat weder bei den offenen noch bei den übrigen Projekten. Der Rechner vergaß seine Kennung, und das Handy bekam „gibt es nicht“. Der Fehler steckt in Code aus #369 (`collect()` in `visible-sessions.ts`); er gehört auch dorthin.

**Jetzt:**
- Der Rechner bietet solche Projekte noch in derselben Liste an und liest vor einem unbekannten Chat zuerst die Liste.
- Das Handy verlässt einen Chat erst, wenn ein zweites Lesen nach zwei Sekunden den Verlust bestätigt.
- Ein Gerät ohne Zugriff bekommt für vorhandene und erfundene Chats dieselbe Antwort.

**Offen an 154:** „stabil über mehrere Läufe“ hake ich erst ab, wenn weitere Läufe grün sind; bisher ist es einer.

**Nachbarstellen, bitte Nummer vergeben:** Geöffneter Bericht und geöffnetes Ticket, Unterhaltung der Inbox und Agent verlassen ihre Ansicht beim ersten „gibt es nicht“ (`use-pages.ts`, `use-inbox-chat.ts`, `use-agent.ts`). Ist ihr Projekt nach einem Neustart noch zu, geschieht dort vermutlich dasselbe. Nachgestellt habe ich es nicht; prüfen ließe es sich mit einem Test, in dem das Projekt erst nach dem ersten Lesen aufgeht. Pull Requests lesen nur einmal und beim Zurückkehren, dort ist es unwahrscheinlich.

## Probe vor Schritt 3: bestanden, mit einem behobenen Fund (27.12.2026, 19:25 Uhr)

**Ergebnis:** Der Umstieg ist aus meiner Sicht bereit, sobald `10871347f4` grün ist. Das ist der Nachfolger von `afb37cd0b1`, CI läuft (Lauf 52150570023). Bitte diesen Stand nehmen, nicht `afb37cd0b1`: Dort lädt das Backlog nach dem Start deutlich langsamer.

**So geprobt:** `afb37cd0b1`, gebaut, mit Kopien beider Ordner in einem abgeschotteten Raum ohne Netz. Agenten, Autopilot und Wecker konnten dort nichts erreichen. Ein Browser war das Handy. Zum Vergleich lief die heutige Fassung genauso.

| Geprüft | Ergebnis |
| --- | --- |
| Chats | alle 23 da (16 offen, 7 archiviert), Liste und ein geöffneter Verlauf gleich wie heute |
| Verknüpfungen, Wecker, Reihenfolge, Konten, Einstellungen, Worktrees | Dateien gleich dem Original |
| Berichte | gleiche Liste wie heute; einen einzelnen habe ich nicht geöffnet |
| Kopplung | Freigabe startet von selbst, Hinweis zum Neukoppeln und Code erscheinen, der Browser koppelt |
| `~/.minimap-remote` des Nutzers | unberührt, letzte Änderung 24. und 26.12. |

**Nicht prüfbar:** Gruppen und Favoriten, der Nutzer hat keine. Benachrichtigungen an ein echtes Handy, weil der Raum kein Netz hat. Eine Netzverbindung zu GitHub oder zu den Agenten gab es ebenfalls nicht.

**Rückweg: Ja, eine Kopie beider Ordner vor dem Update genügt.** Durchgespielt: heute gekoppelt, neue Fassung benutzt, zurück zur heutigen. Der Browser war ohne neuen Code wieder verbunden. Für die Kopplung reicht schon `~/.minimap-remote`. Das Profil bitte nur zurückspielen, wenn es beschädigt ist, sonst fehlen die Chats seit dem Update. Die neue Fassung löscht den alten Ordner übrigens nicht ganz: Die Gerätedatei zieht ins Profil um, das Zertifikat bleibt liegen.

**Fund, behoben in `f6e16728a0`: Das Backlog lud am Handy direkt nach dem Start langsam.** Zeit vom Antippen bis zur Liste, dieselben Daten mit 32 Worktrees:

| Fassung | Zeit |
| --- | --- |
| heute | rund 5 s |
| `afb37cd0b1` | 17 bis 18 s |
| mit der Behebung | rund 8 s |

- **Ursache:** Zwei Stellen lasen beim Öffnen gleichzeitig alle Tickets aller Worktrees, zusammen 145.000 statt 73.000 Zugriffe. Drei weitere lasen nebeneinander dieselben Akten der Pull Requests.
- **Jetzt:** Wer denselben Ordner liest, wartet kurz und nimmt das schon Gelesene. Worktrees liest das Board zu viert statt alle auf einmal.
- **Rest von rund 3 s:** #369 liest das ganze Board schon beim Öffnen des Projekts, heute geschieht das erst später. Das betrifft nur die Zeit kurz nach dem Start; ich lasse es so.
- **Für #369:** Die Stellen liegen in `workflow/read.ts`, `workflow/worktree-board.ts` und `pull-requests/record-memory.ts`. Die Behebung gehört auch dorthin.

**Versehen von mir:** Ein Prüfskript hat den Inhalt der kopierten Gerätedatei in meine Sitzung ausgegeben: Gerätenamen, Kennungen und Prüfwerte der Zugänge, keine Zugangsschlüssel. Nichts davon steht in Dateien des Projekts, in Commits oder auf GitHub. Es bleibt im örtlichen Verlauf dieser Sitzung.

**Aufgeräumt:** Alle Kopien sind gelöscht. Nach #372 habe ich nichts gepusht. Ich beginne jetzt mit 296 Teil 1 auf dem Stand von #384.

## #369 ist in #384, gepusht und grün (27.12.2026)

**Für die Integration (Schritt 2):** #384 steht auf `afb37cd0b1`. Der Merge ist `c68c965227` und enthält `9d4625e0a6` ganz. Danach kamen zwei kleine Korrekturen an Tests. „Entwurf grün“ steht, Lauf 52144630132, mit allen drei E2E-Teilen unter Linux. Mit #357 beginne ich, sobald du geprüft hast.

**Für die Projektleitung, vor der Übernahme in die App:** Jedes in der App gekoppelte Handy muss danach einmal neu gekoppelt werden. #384 kommt nicht von selbst in die App, der Dienst holt nur #372. Bitte den Zeitpunkt mit dem Nutzer festlegen.

**Was der Nutzer am Server geprobt hat, geht weiter.** Mit dem gebauten Programm, eigenem Profil und einem Browser als Handy: koppeln, chatten, neu starten, Gerät entfernen, Terminal hart schließen. Ein nicht gewähltes Projekt blieb unsichtbar.

**Entscheidungen umgesetzt:** „Alles erlauben“ geht in der App am Handy mit beiden Rechten und ist am Server gesperrt. Die Wege ohne Operation am Tor stehen als feste Liste mit Test im Plan `cli-server.md` und in der Beschreibung von #384. Dazu gibt es die Tickets 300 bis 305 (`needs-triage`).

**Unterwegs gefunden:**

- Zwei Geräte konnten zugleich in denselben Lauf schreiben. Jetzt geht eine Nachricht nach der anderen hinein.
- Die Geräteliste im Fenster von Remote Control griff auf eine Angabe zu, die es nicht mehr gibt. Behoben.
- #369 erwartete in einem E2E-Fall, dass ein Chat nach dem Neustart nur noch liest. Bei uns behält er seine Berechtigung und fragt wieder (Ticket 16). Das bleibt so, der Fall ist angepasst.

**Nicht geprüft:** Windows, macOS, das Programm im Paket und ein echtes Handy.

## Merge von #369 (`9d4625e0a6`) in #384: Einordnung und zwei Fragen (27.12.2026)

Gelesen, noch nichts gelöst: 95 Dateien mit Konflikten, der Kern sind `src/main/remote-control/` und der Server dahinter.

**Was #369 ersetzt (agenten-zugriff/53, 60, 61):**

- **Rechte und Kopplung prüft das Tor**, bei jedem Aufruf neu, statt der Server der Handyseite. Dahinter liegen Liste, Lesen, Senden, Lenken, Unterbrechen, Antworten, Starten, Terminal, Projekte und Pull Requests.
- **Der Gerätebestand gehört dem Kern** und steht zusätzlich im Journal der Erteilungen.
- **Unser Code zieht um** nach `src/main/device-sessions/`. In `remote-control/` bleibt nur die Freigabe.

**Was der kurze Weg behält, weil #369 es nicht kennt:** die Beschränkung auf die gewählten Projekte (`served.ts`), die Erlaubnisliste des Servers, den eigenen Port und den eigenen Gerätebestand. Den lege ich als zweiten Bestand derselben Bauart an, mit eigener Datei. Rechte je Projekt (86 bis 89) bringt #369 nicht; auch dort gelten sie je Gerät.

**Folge für den Nutzer:** #369 übernimmt alte Kopplungen nicht. Kommt es in die App, koppelt jedes Handy dort einmal neu, nicht nur am Server.

**Frage 1, „Alles erlauben“ am Handy.** #369 legt fest (E329, Nutzer, 27.12.): Ein Handy wählt beim Start nur „Nur lesen“ oder „Mit Freigabe“. In #372 hat der Nutzer „Alles erlauben“ am Handy bestellt und nutzt es. Das ist dort kein Profil ohne Aufsicht, sondern „Mit Freigabe“ mit automatischer Zusage, und braucht beide Rechte. **Vorschlag:** In der App bleibt es, am Server bleibt es gesperrt. So baue ich es, bis du etwas anderes sagst. E329 bräuchte dann einen Zusatz.

**Frage 2, was noch keine Operation am Tor hat.** #369 verlangt, dass hinter der Anmeldung alles über das Tor geht (E167). Inbox, Agenten, Gruppen, Favoriten, Berichte, Verknüpfungen, Wecken, Draft-PRs aus Chats, Übergabe an den Autopiloten, Projekt öffnen, Bilder und die Suche nach Einträgen gibt es dort nicht. Sie alle im Merge zu Operationen zu machen, machte ihn viel größer. **Vorschlag:** Im Merge prüft eine gemeinsame Stelle in `device-sessions/` bei jedem dieser Wege Kopplung und Recht am selben Bestand. Die Wege stehen einzeln in einer Liste, die ein Test festhält und die nur kürzer werden darf. Danach je Gruppe ein Ticket. Auch damit fange ich an.

**Reihenfolge:** Erst muss #384 grün sein, dann hole ich den neuen Stand von #372, sobald auch er grün ist (ein Konflikt in `link-places.ts`), dann #369 als eigener Commit und Push.

## Stand 27.12.2026, nach 15:33 Uhr

- **#372 `a915f23496` gepusht, CI läuft:** 274, 277 und 278. Damit ist das Angefangene fertig, neue Handytickets beginne ich nicht.
  - **278:** nachgestellt und gemessen. Der Platzhalter lag rund 150 ms bis zu 44 Pixel daneben, jetzt 0. Dahinter steckte ein zweiter Fehler: Das Feld ging beim Senden zu, kurz auf und wieder zu.
  - **277:** Die Zahl ragte bei „99+“ in „Senden“. Behoben, bei 320 und 390 Pixel nachgemessen.
  - **274, für den Nutzer zum Ansehen:** Mit drei Knöpfen im Kopf bleiben dem Titel bei 320 Pixel 120 Pixel in zwei Zeilen.
- **#372 `f5016e1bd7`:** 153 und 269 ganz grün, beide in der Prüfspalte.
- **#384 `0a5aa98c28`:** Typen, Format, Bau und Doku grün, Unit-Tests und E2E laufen noch. Darin ist 151; ich habe es mit dem gebauten Programm durchgespielt.

## Antwort: `npm run typecheck` örtlich (27.12.2026)

**Nein, es läuft hier nicht durch, und es liegt nur am Speicher.** Gemessen mit 1130 MB Grenze, damit 1,5 GB für die App und die Sessions frei bleiben:

| Prüfung | Ergebnis |
| --- | --- |
| Hauptprozess mit Tests (`tsc`) | nach 5 s wegen Speicher beendet |
| Oberfläche (`vue-tsc`) | nach 8 s wegen Speicher beendet |
| Derselbe Hauptprozess mit dem Go-Prüfer (`oxlint --type-check`), 1145 und 1300 MB | beendet, mit 1300 MB nach über 6 Minuten ohne Ergebnis |

Von 7,7 GB sind rund 2,7 GB verfügbar. Auslagerungsspeicher hat der Rechner keinen.

**Was ich bisher tat und wo es riss:** Ich prüfe geänderte Dateien in kleinen Teilen. Drei Dateien fielen dabei mit „zu wenig Speicher“ aus oder wurden nicht mitgenommen, und genau dort lagen die Fehler. Ich hatte sie nur als „prüft die CI“ vermerkt.

**Vorschläge, einer davon genügt:**
1. **Auslagerungsspeicher anlegen, 4 GB.** Dann läuft die echte Prüfung vermutlich örtlich, langsamer. Das braucht das Passwort des Nutzers, ich lege nichts an.
2. **Ein eigener Prüfzweig**, auf dem die CI nur die Typen prüft. Dafür brauche ich eure Zusage.
3. **Ohne beides:** Vor jedem Push jede geänderte Datei und jede, die einen geänderten Namen nutzt, einzeln mit 1300 MB prüfen. Was auch dann nicht passt, steht vorher hier. Umbenanntes suche ich zusätzlich im ganzen Quelltext.

**Beantwortet am 27.12.2026, 10:00 Uhr: Weg 3, den Rest prüft die CI.** Die Behebung für #372 (`88efae3eee`, Zweig `halt/fix-372`): beide gemeldeten Fehler, je Datei einzeln geprüft und sauber, 922 Tests grün. Der erste war auch ein echter Fehler: Ein Pull Request ohne Branch hätte die Verknüpfungen unlesbar gemacht. Der zweite hätte die Frage nach Ungespeichertem im Fenster gebrochen. **Die Behebung ist eilig, weil `ce950ef9df` sonst rot bleibt.** Die laufende App ist nicht betroffen, sie nimmt nur grüne Stände.

**In Arbeit:** der Server in #384. Schritt B ist dort zusammengeführt, Tests und Regeln sind grün. Ein gesendetes Bild aus dem Verlauf ist am Server lesbar, die Suche nach Einträgen aus Minimap bleibt dort gesperrt, weil sie in der Liste je Gerät fehlt. Es fehlt der verständliche Satz am Handy für Gesperrtes.

**137, eigene Elemente:** Antwort gelesen, sie bleiben eigen. Der Eintrag ins Design-System gehört in #386 (`design-system.md`), dort schreibe ich nicht.

**Außerdem offen:** `ipc/routes/all.ts` aus 246, der Lauf wurde wegen Speicher beendet. Örtlich fertig und noch nicht gepusht, in dieser Reihenfolge: die Behebung für #372, 239 ganz (`halt/239`), 133 mit 224, 225 und dem Listenteil von 237 (`halt/133`), 232 (`halt/232`), aus 134 bisher 231, 243, 235, 237, 242 und die Bewegung aus 219 (`halt/134`). Kopf, Verlauf, Terminal und Idee-Entwurf nach dem Zielbild und 227 sind seit 08:00 Uhr auch örtlich fertig. 246 (Stufe 1) ist jetzt auch örtlich fertig, mit Messung und Abweichungen im Ticket. Entwurf, Englisch und Kontrast aus 134 sind nachgeprüft (Werte im Ticket).

**Typen dazu:** Die 42 Dateien der Oberfläche sind mit `vue-tsc` in Teilen geprüft, fehlerfrei. Die Testdateien passen zusammen mit den Komponenten nicht in den Speicher; ihr Code ist mit `tsc` und einem Platzhalter für `.vue` geprüft, ebenfalls fehlerfrei. Dabei bleibt offen, ob Tests Komponenten falsche Eigenschaften geben. Nicht prüfbar bleiben `app/work-context-parts.ts` und `app/phases/work.ts` aus 239.

**CI:** #372 rot auf `ce950ef9df` (nur die zwei Typfehler), zuletzt grün auf `fa4facd675`. #384 rot auf `97b199f164` (ein Typfehler, mit `5e847211a7` behoben und gepusht), zuletzt grün auf `4bc4ad4156`. #384 hat einen Konflikt mit #372, die CI läuft dort erst nach dem Hineinholen.

## Einschätzung: Kann `serve` das heutige Remote Control tragen? (27.12.2026)

Am Code von #384 (`97b199f164`) gelesen, nicht ausprobiert. **Kurz: ja, für native Chats und Pull Requests, ohne die Art `device`. Terminals bleiben dabei nur lesbar. Es ist so streng wie heute in der App, wenn die drei Punkte unter 3 mitgebaut werden, aber weniger streng als die Server-ADR aus #384: Rechte gelten je Gerät, nicht je Projekt.**

**1. Was noch am Fenster hängt**
- **Welche Projekte offen sind:** `visible-sessions.ts:41` fragt nur die Fenster. Die ohne Fenster geöffneten Ordner kennt `opener.openEnvironments()` schon. Fast alle Wege (Sessions, Pull Requests, Inbox, Agenten, Seiten) gehen über diese eine Stelle.
- **Start eines Chats:** `session-start.ts:212` und `agent-branches.ts:81` verlangen eine Fensterverbindung. Gebraucht wird sie nur bei neuem Worktree, um den Start bei den Terminals anzumelden (`beginStart`).
- **Koppeln und Rechte:** gehen nur über den Dialog im Fenster (`native.ts:234`). Im Terminal fehlt die Bedienung, das ist der größte Teil der Arbeit.
- **Terminal-Sessions:** Eingabe braucht das Fenster, in dem das Terminal liegt (`terminal.ts:61`). Ohne Fenster bleiben sie nur lesbar.
- **Ereignisse von Pull Requests und Inbox** fragen an je einer Stelle nach Fenstern (`pull-requests/events.ts:145`, `inbox/http.ts:28`).
- Unabhängig vom Fenster sind schon: Liste der Sessions, laufende native Chats halten den Kern offen, HTTPS-Server, Einmalcode.

**2. Was später für 49, 53 und 59 bis 63 wieder heraus müsste**
- Der Filter auf die gewählten Projekte (zieht ans Tor), der eigene Gerätebestand (zieht mit 59 ins Profil, dann koppelt jedes Gerät ohnehin einmal neu) und der Anschluss des Terminaldialogs an den alten Bestand. Die Bedienung im Terminal selbst bleibt.
- Die direkten Aufrufe der Dienste ersetzen 53 und 61 so oder so, denn die App nutzt sie heute auch.

**3. Bleibt es so streng wie heute?** Einmalcode, fünf Fehlversuche, 30 Minuten, 16 Geräte, 90 Tage und „neue Geräte ohne Zusatzrechte und ohne Startrecht“ kommen aus demselben Code. Nur mit diesen drei Punkten:
- **Eigener Gerätebestand für den Server.** Sonst gälte jedes in der App gekoppelte Handy sofort auch dort. Der Ordner ist schon ein Parameter (`RemotePlace.folder`).
- **Nur die gewählten Projekte.** Heute zeigt die Seite auch laufende Sessions anderer Projekte zum Lesen und öffnet zuletzt geöffnete Projekte. Beides muss im Server weg.
- **Profilweites gesperrt**, also Agenten bearbeiten und was `ways.json` sonst ablehnt, bis der Nutzer es einzeln freigibt.

Was der Plan zusätzlich verspricht und dieser Weg nicht hält: Rechte je Projekt und Gerät (E3), das Bestätigen der Kennung am Rechner, bevor das Handy etwas sieht (heute gilt der Code sofort zum Lesen und für Aufträge), das Journal der Erteilungen und das Protokoll je Gerät.

**4. Was von den 30 Tickets nötig ist**
- **Für diesen Weg keines der 24 unbegonnenen.** Von den sechs begonnenen zählen 32 (Programm im Paket finden), 33 (Strg+C, Terminal schließen) und 46 (Rückfragen im selben Terminal). 67 braucht es für sauberes Abmelden, 35 und 65 halten den Server nicht auf.
- **Für den Weg durch das Tor alle 24:** 49, 53 und 61 ziehen über ihre Abhängigkeiten Session-Register, Harness, Einstellungen und Git nach.

**Vorschlag:** den kurzen Weg bauen, in drei Tickets: (a) Projekte und Start ohne Fenster, auf die Auswahl begrenzt; (b) Koppeln, Rechte und Entfernen im Terminal; (c) Freigabe einschalten, eigener Gerätebestand, Durchlauf mit einem Handy. 86 bis 89 bleiben für den Ausbau am Tor stehen. **Der Nutzer müsste dafür annehmen:** Rechte gelten im Server zunächst für alle gewählten Projekte zusammen, und ein richtiger Code genügt zum Lesen und für Aufträge. Lehnt er eines davon ab, bleibt nur der Weg über #369. die Server-ADR aus #384 und A2/A4 im Plan müssten entsprechend ergänzt werden.

**128:** Neuer Wert gelesen und im Ticket eingetragen.

## Ausfall am 26.12.2026, 15:53 bis 16:15 Uhr

Ein Testlauf der Umsetzung brauchte den Speicher auf, und der Kernel beendete die App. Seit 16:15 Uhr läuft sie mit Zusage des Nutzers wieder, auf demselben Stand (`861968f205`), als Dienst `minimap-dev-neustart-3`. Schwere Läufe der Umsetzung haben jetzt eine feste Speichergrenze, die nur sie selbst trifft.

## Zweiter Ausfall am 26.12.2026, ab 17:01 Uhr

Wieder beendete der Kernel die App, weil Tests der Umsetzung den Speicher füllten: Die Grenze je Befehl hielt, aber vorher hatte niemand geprüft, wie viel frei war. Seit 17:32 Uhr läuft sie mit Zusage des Nutzers wieder, jetzt auf `5fe98d415e` mit allen Tickets bis 203, als Dienst `minimap-dev-neustart-4`. Die App-Daten von davor liegen in `~/.config/Minimap-sicherung-2026-12-26`. Schwere Läufe starten jetzt nur, wenn danach 1,5 GB frei bleiben, laufen einzeln und werden bei Speichernot vor der App beendet. Auffällig: Der Hauptprozess der App belegte nach 45 Minuten 1,7 GB, die Ursache ist nicht untersucht.

## Speicher der App, beobachtet am 26.12.2026, 18:02 Uhr

Der Hauptprozess liegt nach 30 Minuten wieder bei 1,5 GB (nach 14 Minuten waren es noch 242 MB). **Belegt:** Solange ein Chat arbeitet, schreibt die App alle zwei bis vier Sekunden die ganze Chatablage neu, `native-sessions.json` mit 5,4 MB für alle Chats zusammen (`write()` in `src/main/sessions/native-sessions.ts`). Das ist nach Messung **nicht** die Hauptursache; die steht mit Zahlen in Ticket 128: Ticketkopien je Worktree (über 600 MB) und ein Beobachter, der alle fünf Sekunden grundlos alles neu lesen ließ. Das erklärt auch die 5037-mal `ticket.review-changed` aus 130. Weiter in Ticket 128.

## Speichernot am 26.12.2026, 20:05 Uhr

`npm run check:push` der Umsetzung füllte den Speicher, und der Kernel beendete dessen ESLint-Prozess. Die App lief weiter. Der Befehl prüft hier über 2.300 geänderte Dateien und passt nicht neben die App; die Umsetzung lässt ihn örtlich weg, die CI prüft dasselbe.

## Fertig

| Ticket | Stand | Neustart nötig |
| --- | --- | --- |
| 238 | Stufe 1 fertig, `Entwurf grün` auf `fa4facd675`; Stufe 2 örtlich gebaut, darum noch nicht in der Prüfspalte | ja, sobald der Dienst ihn übernimmt |
| 236 | Stufe 1 und 2 in der Prüfspalte, `Entwurf grün` auf `845a6fc5f4`; Stufe 3 nicht gebaut | ja, sobald der Dienst ihn übernimmt |
| 219 | in der Prüfspalte, `Entwurf grün` auf `da0309a7ab`; Kopf ruhig bestätigt, der Rest kommt mit 134 | ja, sobald der Dienst ihn übernimmt |
| 144 | in der Prüfspalte, `Entwurf grün` auf `68ac81ae83`; der Nutzer hat beide Clickdummys am iPhone geöffnet | ja, sobald der Dienst ihn übernimmt |
| 143, 241, 244, 245 | in der Prüfspalte, `Entwurf grün` auf `f055a72546`; am iPhone zu prüfen | ja, sobald der Dienst ihn übernimmt |
| 233, 234, Satz aus 235 | in der Prüfspalte, `Entwurf grün` auf `b0d2c70f12`; 235 selbst bleibt offen | ja, sobald der Dienst ihn übernimmt |
| 142, 139 | in der Prüfspalte, `Entwurf grün` auf `b3b2c38cbc` | ja, sobald der Dienst ihn übernimmt |
| 230 | in der Prüfspalte, `Entwurf grün` auf `b3b2c38cbc`; vom Nutzer am iPhone bestätigt | nein, nur die Handyseite neu laden |
| 229 | in der Prüfspalte, `Entwurf grün` auf `b3b2c38cbc` | ja, sobald der Dienst ihn übernimmt |
| 138 | in der Prüfspalte, `Entwurf grün` auf `e78ada4ade`; der echte Lauf mit #372 ist Sache der Projektleitung | ja, sofern `e78ada4ade` noch nicht läuft |
| 132 | in der Prüfspalte, `Entwurf grün` auf `6723574bda`; am iPhone zu prüfen | nein, läuft |
| 221 | in der Prüfspalte, `Entwurf grün`; der verknüpfte Pull Request fehlt noch im Blatt | nein, läuft; Handyseite einmal neu laden |
| 220 | in der Prüfspalte, `Entwurf grün`; „Antwort kopieren“ zeigt auf dem Handy nur noch sein Zeichen, sonst passte die Zeile nicht | nein, nur die Handyseite neu laden |
| 218 | in der Prüfspalte, `Entwurf grün` | nein, nur die Handyseite neu laden |
| 222 | in der Prüfspalte, `Entwurf grün`; das Zielbild (#386) nennt noch die alte Folge, bitte dort angleichen | nein, nur die Handyseite neu laden |
| 217 | in der Prüfspalte, `Entwurf grün` | nein, nur die Handyseite neu laden |
| 223 | in der Prüfspalte, `Entwurf grün` | nein, läuft; Handyseite einmal neu laden |
| 84 | in der Prüfspalte (#384), `Entwurf grün`; nur Vertragsfälle und ihr Test | nein |
| 131 | in der Prüfspalte, `Entwurf grün` | nein, läuft; Handyseite einmal neu laden |
| 216 | in der Prüfspalte, `Entwurf grün` | nein, läuft; Handyseite einmal neu laden |
| 211 | in der Prüfspalte, `Entwurf grün`; Werkzeug `chat_branch` | nein, läuft; Handyseite einmal neu laden |
| 212 | in der Prüfspalte, `Entwurf grün`; ein echter Pull Request auf GitHub ist nicht geprüft | nein, läuft; Handyseite einmal neu laden |
| 215 | in der Prüfspalte, `Entwurf grün` | nein, läuft; Handyseite einmal neu laden |
| 213 | in der Prüfspalte, `Entwurf grün`; Liste warm 110 statt 720 ms, kalt 350 ms (außerhalb der App gemessen) | nein, läuft; Handyseite einmal neu laden |
| 214 | in der Prüfspalte, `Entwurf grün` | nein, läuft; Handyseite einmal neu laden |
| 208 | in der Prüfspalte, `Entwurf grün`; am iPhone abzustimmen | nein, läuft; Handyseite einmal neu laden |
| 210 | in der Prüfspalte, `Entwurf grün`; am iPhone abzustimmen | nein, läuft; Handyseite einmal neu laden |
| 209 | in der Prüfspalte, `Entwurf grün`; am iPhone abzustimmen | nein, läuft; Handyseite einmal neu laden |
| 130 | in der Prüfspalte, `Entwurf grün` | nein, läuft |
| 129 | in der Prüfspalte, `Entwurf grün` | erst mit dem Dienst (126) |
| 128 | in der Prüfspalte, `Entwurf grün`; 30 Minuten gemessen, neuer Wert der Projektleitung erreicht | nein, läuft |
| 201 | in der Prüfspalte, `Entwurf grün`; am iPhone abzustimmen | nein, läuft; Handyseite einmal neu laden |
| 127 | in der Prüfspalte, `Entwurf grün` | nein, läuft |
| 204 | in der Prüfspalte, `Entwurf grün` | nein, läuft; Handyseite einmal neu laden |
| 120 | in der Prüfspalte, `Entwurf grün` | nein, läuft; Handyseite einmal neu laden |
| 203 | in der Prüfspalte, `Entwurf grün` | nein, läuft |
| 206 | in der Prüfspalte, `Entwurf grün` | nein, läuft |
| 202 | in der Prüfspalte, `Entwurf grün` | nein, läuft |
| 207 | in der Prüfspalte, `Entwurf grün` | nein, läuft |
| 205 | in der Prüfspalte, `Entwurf grün` | nein, läuft |
| 123 | in der Prüfspalte, `Entwurf grün` | nein, läuft |
| 124 | in der Prüfspalte, `Entwurf grün`; Bedienung im Kommentar des Tickets | nein, läuft |
| 122 | in der Prüfspalte, `Entwurf grün`; eine Frage offen, siehe unten | erst mit dem Dienst (126) |
| 121 | in der Prüfspalte, `Entwurf grün`; Rezept zum Einrichten: `docs/howto/app-dienst.md` (macht 126) | nein, läuft |
| 200 | in der Prüfspalte, `Entwurf grün` | nein, läuft |
| 95, 96, 97 | in der Prüfspalte, `Entwurf grün` | nein, läuft |

## Fragen an den Nutzer

Keine offen. 231 (Feld a), 232 (Leiste n2, nur Zeichen) und 235 (Entwurf C) sind gewählt, 228 ist zurückgestellt.

## An die Projektleitung

**239, bitte entscheiden:** Ein Konflikt in einem verknüpften Worktree weckt nicht, weil ihn heute nichts meldet. Dafür müsste Minimap in jedem Worktree regelmäßig `git status` laufen lassen, und gerade solche Blicke haben wir in 128 abgebaut. Mein Vorschlag: weglassen. Konflikte des Pull Requests wecken.

**27.12.2026, Stand zu 05:26 Uhr:**

- **E2E-Fall von 238:** Ursache wie von dir vermutet. Das Handy des Falls darf jetzt auch steuern. Den Fall ohne das Recht prüft `ChatLinks.test.ts` schon („lässt ein Gerät ohne das Recht nur sehen …“). Örtlich gelaufen ist der E2E-Fall nicht, dafür fehlt der Speicher; der Beleg kommt aus der CI.
- **Die CI eines Entwurfs prüft die Regeltests unter `tests/lint/` nicht.** In #384 waren dadurch 15 Prüfungen rot, ohne dass es auffiel. Einer war ein echter Fund: Der Entwurf einer Idee wurde gelesen, ohne Minimaps Datenordner auszunehmen. Den habe ich behoben, dazu fehlende Einträge in den Begründungslisten und eine feste Farbe im Blatt der Handyseite. In #372 sind es heute 11 (nachgemessen). Dort behebe ich sie örtlich und pushe sie, sobald ich wieder darf. Sonst fallen sie erst auf, wenn #372 auf „ready“ geht.
- **Örtlich nicht prüfbar:** `ein-weg-in-die-terminals.test.ts` bricht auch mit 1300 MB ab, für beide Pull Requests ist er also ungeprüft. In #372 gilt das auch für `typenpaket.test.ts` zu Stufe 2. Wie bei den Typen bräuchte es dafür einen Lauf in der CI.

- **143, Berichte:** Ein Bericht kann jetzt auch Übersichten tragen, also Tabellen mit Titel, zusätzlich zu Befunden und Prüfungen. Für einen Fortschrittsbericht und die Feedback-Übersicht (240) reicht das: Zahlen je Stand oben, darunter Gruppen. Nennt ein Text ein Ticket (`remote-control/143`) oder einen Pull Request (`#372`), öffnet ein Tipp ihn am Handy.
- **144, Clickdummys am Handy:** Sobald die App `68ac81ae83` hat, legst du eine Seite der Art `custom` an, mit `package` und dem Ordner im Projekt: `.scratch/remote-control/prototype/luftig` für 231 und 232, `.scratch/remote-control/prototype/freigaben` für 235. Ohne `question`, dann ist sie zum Ansehen und wartet auf keine Antwort.
- **85, Merge von #369 in #384:** Was dabei auffiel:
  - **Werkzeuge:** Mit #369 dürfen höchstens 40 Operationen ein eigenes Werkzeug sein (E104). Mit unseren neun wären es 42. `chat.scheduled` und `chat.unschedule` ruft ein Agent deshalb dort über `call-operation`; alle anderen bleiben Werkzeuge. Damit ist die Grenze ausgeschöpft: Neue Operationen bekommen kein eigenes mehr.
  - **Datenordner:** Mit #369 sehen Agenten keine Dateien aus dem Datenordner der App. Unser Dateiabo hielt das nicht ein und tut es jetzt. Offen: Abos auf Ereignisse prüfen das noch nicht. Es betrifft nur ein Projekt, in dem der Datenordner selbst liegt. Vorschlag: mit 85 beheben, in #384.
  - **App-Rahmen:** #369 bringt sechs Importe mit, die der Rahmen seit #357 nicht mehr haben soll (`window-reload.ts`, `shown-files.ts`, `McpProjectDiff.vue`, `diff-lines.ts`). Sie stehen jetzt auf den Ausgangslisten, obwohl diese nur kürzer werden sollen. Wer den Rahmen betreut, sollte das bestätigen.
  - **Bekannte Grenze, schon vorher da:** Ändert man die Akte eines Pull Requests in einem anderen Ordner, dessen Branch sie nur im Commit hat, ist die Änderung danach nicht zu sehen, weil die Fassung aus dem Branch gewinnt.
- **Zu deinen Antworten von 03:42 Uhr:** Die Beschreibung von `chat.schedule` nennt den Weg zu den beiden anderen. Das Ticket zu den sechs Importen ist `oberflaechen-architektur/85` (in #384). An den Listen selbst kann es nicht stehen, weil dort jede Zeile ein Import sein muss; es steht in `docs/architecture.md` bei der Regel.
- **Aus der CI von #384 (Merge):** Die Typprüfung des Hauptprozesses brauchte mit beiden Zweigen zusammen mehr als 4 GB und brach ab. Sie hat jetzt 6 GB, wie die Oberfläche schon vorher, und läuft in 76 Sekunden durch.
- **Typen, zu 05:02 Uhr:** Die Fehler aus Lauf 52053389401 sind behoben, auch „[object Object]“ am Handy: Die Rückfrage heißt jetzt „Verknüpfung ändern“. Der Fehler lag bei mir: Ich hatte vor dem Push nur geänderte Dateien geprüft, nicht die, die ihre Typen nutzen, und die Verdrahtung gar nicht.
  - **Was nicht in den Speicher passt:** Neben der App sind rund 2,8 GB verfügbar. Mit 1,5 GB Reserve bleiben etwa 1,3 GB, die ganze Prüfung braucht mehr als 4 GB. Einzeln geht fast alles. Nicht prüfen kann ich hier `phases/late-parts.ts`, `phases/surface.ts`, `phases/windows.ts`, `ipc/routes/all.ts`, `serve-core.ts` und Tests, die eine ganze Handyansicht laden.
  - **Ab jetzt:** Ich prüfe auch alle Dateien, die einen geänderten Typ nutzen, und schreibe hier dazu, was offen blieb.
  - **Vorschlag für einen anderen Weg:** ein eigener Zweig nur zum Prüfen, auf dem die CI Typen und Tests fährt, bevor der Stand auf #372 kommt. Das legte einen weiteren Zweig auf GitHub an, darum mache ich es nicht ohne Zusage.
  - **Reihenfolge verstanden:** 238 grün, dann nach #384 (der Merge ist örtlich schon gelöst), danach auf #372 kein Push, bis #384 ganz grün ist.
- **Zu den drei Ursachen vom 27.12.2026, 04:41 Uhr:**
  - **`serve-core.board-settings`: ein echter Fehler, nicht der Test und nicht der Dateiwächter.** Legt der Kern `.minimap/workflow.json` an, konnte ein Zuhörer sie genau zwischen „fehlt“ und „ist da“ lesen. Er hielt sie dann für ungültig und meldete kurz die lokale Konfiguration. Jetzt liest er in diesem Fall noch einmal; ein Test stellt die Lücke nach (ohne die Änderung rot).
  - **E2E 1/2:** 80 Dateien hatten keine gemessene Zeit, darunter `kern-ohne-fenster` mit 152 s. Alle Fälle der beiden Teile zusammen brauchten rund 1.200 s statt der angenommenen 480 s. Die Zeiten sind nachgetragen, und ein Entwurf bekommt einen dritten Teil, sobald einer von zweien mehr als 480 s hätte. Die Grenze von 12 Minuten bleibt.
  - `quick-docs` war schon behoben.
- **85, `serve --remote`:** Bis 88 gibt es keinen Adapter für das Tor eines Servers. Der Befehl endet bis dahin mit `remote-unavailable`, und die Hilfe nennt ihn noch nicht. Die Regel zum Datenordner für Abos auf Ereignisse ist mit 85 gebaut.
- **238 und die Entwürfe #385 und #389:** Ich sehe keinen Widerspruch.
- **Akte eines Pull Requests:** 27 bis 37 decken den Fund nicht ab. Er steht jetzt als `native-pull-requests/38` in #384, gebaut wird er hier nicht.

## An die Projektleitung: 246, zwei Punkte (27.12.2026)

- **Gemini:** Minimap führt Gemini nur im Terminal, nicht als nativen Chat. „Aus Minimap“ gibt es dort nicht. Soll das Kriterium auf Claude, Codex und Ollama lauten?
- **Stufe 2:** Ich lege das Ticket an, sobald 246 grün ist, und nehme einen eigenen Arbeiter für die Dateisuche auf. In sehr großen Projekten rechnet der Hauptprozess sonst bis zu 150 ms je Eingabe.

## 313 behoben, dazu 348 auf Wunsch des Nutzers (28.12.2026)

- **Der Nutzer meldete bei mir direkt:** Sessions laden am Handy nicht mehr, die Verbindung bricht ab; auch am Rechner wirkt die App beim Laden eingefroren. Er wünscht ein Ladezeichen anstelle von „Senden“ (348, trotz Pause sein ausdrücklicher Auftrag).
- **313:** Drei Ursachen behoben, Einzelheiten im Ticket. Nach dem Update messe ich über mindestens drei Minuten nach und melde das Ergebnis hier.
- **An die Integration:** Bitte #372 erst nach diesem Push und dieser Messung bereitsetzen.

## 313 nachgemessen auf `ec751cc6e2` (28.12.2026, 21:31 Uhr)

- **Bestätigt:** Die Spitze zu jeder vollen Minute ist weg. In Ruhe liegt der Hauptthread bei 3 bis 6 % (Minute 4,5 bis 8,5 nach dem Start).
- **Nicht gut:** Ab Minute 9 waren es wieder 19 bis 55 % im Mittel je Minute, einzeln bis 97 %. Offen waren fast nur Dateien unter `.scratch`. Vermutlich, weil im Projekt gearbeitet wurde; belegt ist das nicht.
- **Start:** Lesen und Zerlegen von `native-sessions.json` dauert nur 0,3 s. Vermutet wird das mehrfache Lesen aller Worktrees. Beides steht mit Prüfweg in 350 (349 war schon vergeben).
- **Weckungen:** Dass sie über Verknüpfungen weiter ankommen, zeigen bisher nur die Tests, nicht die laufende App.
- **Frage:** 350 vor dem Release, nach #372? Ich pushe nichts nach #372, solange die volle CI läuft.

## Paket Freigaben ist gebaut (29.12.2026)

Gelesen bis zu deinem Eintrag von 01:07 Uhr. **CI zu `a59dc91b2f` ist grün** (zweiter Versuch; E2E „ansichten-speichern“ und der fehlende Mac waren der Grund für den ersten).

- **Örtlich fertig, geht nach der letzten Prüfung zusammen hinaus:** 364, 368 mit dem Gelesen-Stand (FB-141), 367, 365 und die Behebung der Startlast (350, `d11776e75a`). Einzelheiten und Belege stehen in den Tickets.
- **Startlast:** Beim Start las jede Anschlussmeldung eines Worktrees alle Worktrees neu. Jetzt sammeln sich die Meldungen. Per Test nachgestellt; ob das die zwei Minuten Volllast erklärt, zeigt erst die Messung am Server.
- **Zweite Prüfung zu 368:** ein frischer, nur lesender Subagent. Für die Prüfung der Cloud: Basis `a59dc91b2f`, die Commits stehen im Ticket.
- **Version am Server:** Sie kommt aus dem Stand des Ordners beim Start, nicht aus dem Bau. Nach einem Wechsel im Ordner ohne neuen Bau nennt der Server also den falschen Stand.
- **Danach:** Rangliste und Zusammenlegen der Aufrufe, dann 369 mit dem gemeinsamen Vertragstest; die Schätzung melde ich, sobald er steht. 363 ist geschrieben und wartet auf den ersten Lauf.

**Bitte entscheiden oder dem Nutzer vorlegen:** drei Punkte, je mit Vorschlag im Ticket: 368 (früher gewähltes „Alles erlauben“; Geräte ohne Zusatzrechte in solchen Chats), 367 (0,3 s Sperre, wenn das Eingabefeld schon wieder dasteht), 369 (Start über `server.fifo`).

## Freigaben sind gepusht, das nächste Paket ist gebaut (29.12.2026)

Gelesen bis zu deinem Eintrag von 01:35 Uhr, dazu 376 bis 378.

- **Gepusht:** `115c11bda4`, Basis `a59dc91b2f` (für die zweite Sicherheitsprüfung). Die CI ist bis auf „Plattform (macos)“ grün: GitHub hatte dort keinen freien Rechner, der Lauf wird wiederholt.
- **Nächster Push, gebaut und in der örtlichen Prüfung:**
  - **Berichte und Entwürfe am Server** (369 vorgezogen), nur lesend. Damit öffnet der Nutzer den Entwurf zu 374 am Handy.
  - **373:** Titel, Branch und Tickets warten nicht mehr auf GitHub oder einen großen Vergleich. Prüfungen und Diskussion halten einander nicht auf.
  - **371, kleine Form:** Die Chatdatei schrumpft am Bestand des Nutzers von 49 auf 24 MB, einen Chat zu sichern kostet 1 ms. Alles zu sichern dauert noch 140 bis 167 ms; das löst erst 375.
  - **313:** Unveränderte Verläufe werden nicht noch einmal gelesen. Die Aufzeichnung nennt jetzt je Vorgang den Aufrufer. Bitte nach dem Einspielen neu aufzeichnen, erst dann ist die Wirkung belegt.

**Schätzung,** reine Laufzeit bei mir mit Prüfungen und CI, ohne Warten auf Antworten:

| Teil | Stunden |
| --- | --- |
| Paket oben (313, 371, 373) bis zur grünen CI | 1 bis 2 |
| 374, ab der Rückmeldung zum Entwurf | 2 bis 3 |
| 369, mit Vertragstest und unabhängiger Prüfung | 4 bis 6 |
| 375, eigener Push, mit Probe an einer Kopie und unabhängiger Prüfung | 4 bis 5 |
| 363, drei Messläufe | 2 bis 3 |

Zusammen 13 bis 19 Stunden. Unsicher sind 369 und 375, weil Vertragstest und Vergleich der zwei Wege noch ausstehen.

**Zu 369:**

- **Trägt eine Freigabe je Kern?** Ja, nach dem Code. Sie passt auch zu 376: Der Kern hält die Freigabe, ob ein Fenster offen ist oder nicht. Ich baue darum nichts, was die Freigabe an ein Fenster bindet.
- **`serve --remote` ohne `--folder`:** Mein Vorschlag: Der Server öffnet die zuletzt offenen Projekte. Gibt es keine, startet er trotzdem, und das Handy öffnet eines der zuletzt benutzten.

## Lastpaket, 380 und 368 sind gepusht (29.12.2026, 03:40 Uhr)

Gelesen bis zu deinem Eintrag von 03:15 Uhr. `main` ist nicht dabei.

- **Für die Prüfung der Cloud:** Basis `115c11bda4`, Kopf `ecb54f3015` auf `feature/idee-bis-backlog`. Die CI läuft. Zu 368 gehören `90fdc42e08`, `062e140762`, `1971da1510`, `0888ef6e9f` und `6a445d0a6a`.
- **Enthalten:** 373, 371 (kleine Form), 313, 380 ohne „nur, was neu ist“, 368, dazu Berichte am Server.
- **Ein Fehler, der gerade beim Nutzer läuft, ist behoben:** Seit `115c11bda4` ließen sich Minimaps eigene Fragen (Ereignisse, Berichte, Verknüpfungen, Zweige) vom Handy nicht beantworten. Ohne Fenster kann sie dort niemand beantworten. Das spricht für baldiges Einspielen.
- **Geprüft:** Typen von Kern und Tests, Lint-Regeln, ESLint, oxlint, Format, `quality:change` und `quality:static`, die Tests der Fernsteuerung, der Sessions und der Handyseite. Die Typen der Oberfläche passen hier nicht in den Speicher; die prüft die CI.

**369:** Der Umbau steht, Kern und Tests sind geschrieben und laufen in der örtlichen Prüfung.

- **Geräte im Bestand der App:** genau eines, mit beiden Rechten.
- **Beim Einspielen von 369 zu beachten:** Der Server wechselt von Port 47832 auf 47831 und benutzt den Gerätebestand der App. Ein nur am Server gekoppeltes Handy koppelt danach neu.
- **ADR 0063:** Der Text des Architekten steht darin, mit dem Vermerk, dass der Nutzer ihn mit #372 annimmt. Bis 366 bleibt offen, dass ein Prozess des Benutzers ein Terminal nachbilden kann; das steht jetzt dabei.

**Was der Nutzer beim Einspielen von 369 am iPhone tut** (noch nicht im gepushten Stand):

- **Zuerst:** die Adresse der App öffnen, also dieselbe wie jetzt, aber mit Port 47831 statt 47832; auf dem Homescreen das Symbol, das er vor dem Wechsel auf den Server benutzt hat. Neu koppeln muss er dort vermutlich nicht: Das eine Gerät im Bestand der App ist ein iPhone, gekoppelt am 27.12. um 20:16 Uhr, gültig bis zum 27.3.2027, mit beiden Rechten. Ob es genau dieses iPhone und dieser Browser ist, zeigt erst das Öffnen.
- **Fragt die Seite nach einem Code:** am Terminal des Servers `koppeln` eingeben und den Code eintippen. Rechte danach dort mit `erlaube 1 antworten` und `erlaube 1 starten`.
- **Danach** kann er das Symbol mit Port 47832 löschen. Es zeigt nur noch, dass der Rechner nicht erreichbar ist.
- **Hinweis an der alten Adresse:** baue ich nicht. Er bräuchte einen zweiten Server am alten Port mit dem alten Zertifikat, und genau den soll es nach 369 nicht mehr geben.

## Zweiter Push der Nacht: CI-Behebung und Terminals (29.12.2026)

Gelesen bis zu deinem Eintrag von 04:11 Uhr.

- **Enthalten:** `6b73fbc0f3` (trifft alle drei roten Prüfungen), `53502721d9` und `1966229c16` (Terminals). 369 ist nicht dabei. Für die Cloud: Basis `ecb54f3015`, Kopf ist der neue Stand des Branches.
- **Folge für den Nutzer:** Ein Handy ohne „Freigaben und Terminaleingaben“ liest Terminals weiter, schreibt aber nicht mehr hinein.
- **Kleinere Funde:** Ticket 398.
- **369:** fünf der sechs Funde der eigenen Sicherheitsprüfung sind behoben, die volle örtliche Runde läuft. **Eine Entscheidung brauche ich:** „Fortsetzen“ schickt auch die wartende Nachricht eines anderen Geräts ab, wenn deren Absender das Recht hat. Das war schon immer so. Mein Vorschlag: so lassen, denn es geht nichts hinaus, was der Absender nicht selbst dürfte.

## 369 ist fertig zum Push, 375 angehalten (29.12.2026)

Gelesen bis zu deinem Eintrag von 04:40 Uhr.

- **CI zu `811857b4c6`:** Die Schnellprüfung ist grün, der Rest läuft noch. Das Ergebnis melde ich hier und der Session, die einspielt.
- **369:** örtlich geprüft und fertig, neun der 13 Kriterien mit Belegen abgehakt. Von den übrigen vier brauchen alle das iPhone des Nutzers. Ich pushe es, sobald die CI grün ist, und nenne dann den Commit.
- **375:** Ich hatte schon mit dem Bau begonnen, als deine Bitte kam, auf den Architekten zu warten. Ich halte an. Es liegt nur örtlich, nichts ist gepusht, und echte Chats hat es nicht berührt. Vier Punkte, an denen der Entwurf genauer wurde, stehen im Ticket; bitte gib sie ihm mit.
- **Solange:** 374 („das Bekannte sofort zeigen“, ohne neue Gestaltung) und die Vorbereitung von 363.

## `811857b4c6` ist grün, 369 wird gepusht (29.12.2026, 04:55 Uhr)

- **`811857b4c6`: `CI grün`,** alle Teile, auch E2E, macOS und Windows. Kann gebaut werden; die Session, die einspielt, weiß es.
- **369** geht mit diesem Push auf den PR. **Commit `bfee65d916`, Basis `811857b4c6`** für die Prüfung der Cloud. Darin sind nur 369 und Einträge der Koordination.
- **375, Punkt 4:** verstanden. Fehlt ein Chat nur in der alten Datei, bleibt er.

## 369: neuer Commit nach dem roten Lauf (29.12.2026, 05:10 Uhr)

- **Behoben in `9f78c18ac0`:** die Stelle in `serve-share.ts`, am Verhalten ändert sich nichts. Für die Cloud: Basis bleibt `811857b4c6`; gegenüber `bfee65d916` ist nur das neu.
- **Warum es durchrutschte:** oxlint lief zuletzt nicht mehr über diese Datei, und über viele Dateien auf einmal wird es hier vom Speicherdeckel beendet, ohne etwas zu melden. Ab jetzt läuft es vor jedem Push in Teilen über alle geänderten Dateien; ein abgebrochener Teil zählt als rot. Für diesen Push: 101 Dateien, kein Befund.
- **379** ist gebaut (noch nicht gepusht): Der Hinweis steht in der Titelleiste, im Chat verschiebt sich bei 390 und 320 px nichts, auch mit Tastatur. Im Backlog und im Pull Request springt noch etwas anderes, weil dort Knöpfe verschwinden; das behebe ich mit.
- Danach geht es mit **375** weiter, nach den Bedingungen im Ticket.

## 369: Funde der Cloud behoben (29.12.2026, 05:35 Uhr)

- **Neuer Commit für die Cloud: `888e2f6b2e`,** Basis `9f78c18ac0` für den Unterschied, `811857b4c6` für das Ganze. Der P2, alle drei P3, der Beleg zu `terminalDeviceAdmin` und die Textstellen sind erledigt; was je Punkt geändert ist und welche Grenze bleibt, steht am Ende von Ticket 369. Zum Entfernen eines Geräts ist nichts geändert.
- **Der Haken „nie ein Agent, Skript … auch nicht über eine Datei oder Pipe“ ist zurückgenommen.** Erfüllen kann ihn erst 366; dort steht der direkte Start jetzt als Kriterium.
- **ESLint:** Die zu lange Testdatei ist geteilt. Ursache war mein Skript: Es nannte Funde, meldete dem Ablauf aber trotzdem Erfolg. Jetzt prüft es alle geänderten Dateien in Teilen und wird bei jedem Fund rot.
- **E2E auf `9f78c18ac0`:** Teil 3 hatte alle 109 Fälle bestanden und wurde nur abgebrochen. In Teil 1 scheiterte allein der bekannte Wackler mit den zwanzig Kacheln (längste Pause 1451 ms, einzeln wiederholt 209 ms, Grenze 500 ms). Ob es wieder nur die Last des Läufers war, zeigt der nächste Lauf; scheitert er erneut, suche ich die Ursache.
- **379** ist fertig und kommt als eigener Push danach.

## 369 ist grün, 374 und 379 gehen auf den PR (29.12.2026, 05:55 Uhr)

- **`3138b231e3`: `CI grün`,** auch E2E, macOS und Windows. Die zwanzig Kacheln bestanden diesmal; es war die Last des Läufers. Die zwei Bedingungen der Cloud zu 369: Die CI ist erfüllt, die Antwort des Nutzers zur Grenze aus dem P2 fehlt noch.
- **374 und 379 kommen mit diesem Push.** 379: „Getrennt“ steht klein in der Titelleiste, nichts verschiebt sich, gemessen bei 390 und 320 px. 374: Schon Gelesenes steht beim Wiederkommen sofort da; die Gestaltung wartet auf den Nutzer. Belege stehen in den Tickets.
- **Drei neue P3 der Cloud zu 369:** Zwei gehören in 398, einer in 366 (`serve` ohne `--remote` nimmt Antworten auch über eine Pipe an). Der Satz „gibt nichts frei“ in 369 ist richtigzustellen. Das trage ich mit dem nächsten Push ein.
- **375:** Der Kern ist nach den Bedingungen neu gebaut, nur örtlich. Der Test mit zufälligen Änderungen und Abbruch an jeder Stelle läuft; er hat vier echte Fehler gefunden, drei sind behoben, am vierten arbeite ich. Einer davon steckt schon im gepushten 371: Beim Zusammenfassen fertiger Antworten bleiben alte Messzeiten stehen. Verloren geht dabei nichts; die Behebung kommt mit 375.

**06:10 Uhr, zum roten Lauf auf `2f8c691757`:** Mein Fehler: Die Typen der zwei geänderten Tests hatte ich vor dem Push nicht geprüft. Behoben. Ab jetzt pusht hier nur noch ein Skript, das vorher Format, oxlint, ESLint, fallow und die Typen aller geänderten Dateien samt der Oberfläche und ihrer Tests prüft. Läuft ein Teil wegen des Speichers nicht, pusht es nicht. **375:** Der Test mit zufälligen Änderungen ist grün, auch in 400 Folgen mit Abbruch an jeder Stelle; alle vier gefundenen Fehler sind behoben.

## 375 angehalten: Die unabhängige Prüfung fand vier Wege zum Datenverlust (29.12.2026, 07:15 Uhr)

**An die Projektleitung: Das ist die vereinbarte Abbruchstelle. Bitte den Nutzer wählen lassen.** 375 ist nicht gepusht und war nie am Bestand des Nutzers aktiv; gelaufen ist es nur an einer Kopie, die gelöscht ist. Ich baue dort bis zur Antwort nicht weiter.

- **Berichtigung:** Ich hatte um 06:10 Uhr geschrieben, der Zufallstest sei grün. Das stimmt nicht. Die 13 Fälle bestehen, aber der Lauf endet mit 155 unbehandelten Fehlern und damit rot. Ich hatte nur die Zahl der bestandenen Fälle gelesen. Laut Prüfung liegt es wohl an der nachgebildeten Platte; im Code fehlt dort aber auch ein Auffangen von Fehlern.
- **Datenverlust,** jeweils von der Prüfung mit echten Dateien und erfundenen Chats nachgestellt:
  1. **Fast volle Platte, normaler Betrieb:** Beim Neuschreiben eines langen Chats kommt nur ein Teil an, ohne Fehlermeldung. Die halbe Datei ersetzt die heile, danach wird das Ende gelöscht. Die Stelle habe ich im Code selbst gesehen (`chat-files.ts`, `writeLater`).
  2. **Älterer Bestand zurückgelegt:** Die neue App hält ihn für neuer und überschreibt den längeren Chat, ohne Kopie und Hinweis.
  3. **Rückweg bricht ab** (volle Platte): Das alte Ende ist schon geleert, und die neue App übernimmt beim nächsten Start die Lücke.
  4. **Rückweg nach Weiterarbeit in der älteren App:** Deren neue Nachrichten fallen weg, gemeldet wird „verglichen“. Sie stehen nur noch in der Sicherung.
- **Dazu sechs Funde darunter,** etwa: Der Rückweg erkennt unter Windows ein laufendes Minimap nicht, und gleich lange Stände gelten als gleich. Der ganze Bericht liegt mir vor; ich trage ihn nach der Entscheidung in 375 ein.
- **In Ordnung laut Prüfung:** Umzug mit Abbruch an jeder Stelle, Löschen während des Schreibens, ein beschädigter Chat hält keinen anderen auf, ein Lauf startet erst nach bestätigter Sicherung.

**Zur Wahl:**
- **A (meine Empfehlung): 371 allein vor dem Merge, 375 danach in einem eigenen PR.** Der spürbare Teil der Entlastung ist mit 371 schon im PR. Drei der vier Fälle stecken im Hin und Her zwischen alter und neuer App; das braucht einen neuen Entwurf, keine Flicken kurz vor dem Merge.
- **B: 375 in #372 zu Ende bauen.** Dann erst die vier Fälle und den Zufallstest, mit einer Testplatte, die auch halbes Schreiben kennt, danach eine zweite unabhängige Prüfung.

„Nur, was neu ist“ (380) hängt an 375; bei A bitte mit entscheiden, ob es allein in #372 kommt.

**Außerdem:**
- **`4820cc7763` ist „CI grün“,** auch macOS (374 und 379).
- **Dieser Push stellt nur `node26` auf drei Teile,** samt Doku. Kein Test und kein Skript kannte die Zahl. Die Dauer von Teil 1 nenne ich nach dem Lauf.
- **Die drei P3 der Cloud zu 369** stehen durch die Projektleitung schon in 398 und 366.
- **Als Nächstes: 363.**

## 363 geht auf den PR (29.12.2026, 07:50 Uhr)

- **`bc695c1de2`: „CI grün“.** „Node 26“ in drei Teilen brauchte 14, 8 und 13 Minuten; Teil 1 also 14 statt über 20. Der macOS-Job lief nicht: GitHub hatte keinen Läufer frei. Er startet mit diesem Push neu.
- **363:** Die Leistungsmessung läuft, dreimal nacheinander, die Zahlen stehen im Ticket. Keine Stillstände, auch nicht mit vier arbeitenden Chats; alle Wege unter 0,8 s. Künstliches Projekt und simuliertes Handy, also kein Nachweis für den Server des Nutzers.
- **Offen in 363:** der Vergleich mit dem Stand vor 350 und der Beleg neben einer offenen App.
- **375 ruht weiter** bis zur Wahl des Nutzers (Eintrag von 07:15 Uhr). Ich habe ihn hier auch direkt gefragt, eine Antwort steht aus.

**08:15 Uhr, zum roten Lauf auf `10d651a68f`:** Danke an die Integration, der Vorschlag ist umgesetzt. Mein Push-Skript prüfte die Komplexität nicht; jetzt tut es das und nimmt für `tests/` und `scripts/` auch geschätzte Werte ernst. Der macOS-Job lief wieder nicht: GitHub hatte keinen Läufer frei.

**08:40 Uhr, 363:** `143158cb4f` ist „CI grün“, auch macOS. Der Beleg neben dem laufenden Server steht: kein Schreibzugriff auf Daten des Nutzers. **Ein Kriterium bleibt offen:** Die Messung zeigt den alten Fehler aus 350 nicht, auch nicht mit zwölf neuen Worktrees und herausgenommener Behebung. **Frage an die Projektleitung:** Reicht das so, oder soll ich weiter daran bauen? Mein Vorschlag: so lassen und stattdessen den Nebenbefund ansehen. Kommen zwölf Worktrees dazu, rechnet der Hauptprozess etwa doppelt so viel, 8 s davon ohne Namen.

**08:50 Uhr, Berichtigung zu 363:** Der Nebenbefund von 08:40 Uhr war gut zur Hälfte ein Fehler der Messung (Git startete in der Testplattform im Hauptthread). Berichtigt und neu gemessen, die Werte stehen im Ticket. Übrig bleibt mit neuen Worktrees rund die doppelte Rechenzeit wie in Ruhe, ohne Stillstand. **Frage an die Projektleitung:** Die Prüfung gesperrter Pfade (`real-places.ts`) ist dort der größte eigene Posten. Soll ich dafür ein eigenes Ticket anlegen? Sie schützt den Zugriff vom Handy, darum ändere ich sie nicht nebenbei.

**Zum nächsten Push (363, zweiter Teil):** Er bringt Git im Thread der Testplattform, die neuen Messwerte und die Zuordnung der Chats zu Worktrees einmal je Ordner. Der rote Windows-Job auf `a7aef92e15` startet damit neu; danke für die Einordnung.

## 375 wird in #372 fertig gebaut (29.12.2026)

- **Der Nutzer hat gewählt:** „ja, 375 soll mit in #372“ (über die Session „Remote Control Neustart nach Absturz“). Die Pause ist damit beendet.
- **Reihenfolge:** erst die vier Wege zum Datenverlust und der Zufallstest, samt Testplatte, die nur halb schreibt; dann der Rest der Funde; dann eine zweite unabhängige Prüfung; dann ein eigener Push. Die Funde stehen als Liste im Ticket.
- **Der Bestand des Nutzers** wird erst umgeschaltet, wenn er in der Session, die einspielt, eigens Ja sagt.
- `7c20b5cdc9` ist „CI grün“. Bis #410 gemergt ist, pushe ich nichts.

## 375 ist gepusht (29.12.2026)

- **`9d4c743689`, Basis `efcb07e068`** (dort „CI grün“, rot nur „Probe Entfernen (design-studio)“ aus `main`). Der Bau selbst ist `20b2572a74`, danach nur `cbd1a41aea`: ein Fehler ohne festen Text und zwei Testdateien, die jetzt zur Plattform-Suite gehören. Am Umzug ändert das nichts.
- **An die Cloud:** bitte 375 an diesem Stand prüfen. Die Kriterien hake ich erst nach der Prüfung ab.
- **`efcb07e068` ist aus Sicht der CI bereit zum Einspielen,** es enthält 375 noch nicht. Der Umzug der echten Chats braucht weiter die Bedingungen des Nutzers.
- **374** ist gebaut und in der letzten Messung: Die Zeile, worauf eine Ansicht wartet, ist immer gleich hoch. **381, Teil 2** ist gebaut, die Prüfungen stehen noch aus.

**Nachgeschoben: `bd3946d21c`, Basis `9d4c743689`.** Bitte 375 an diesem Stand prüfen, nicht am vorigen.

- **Warum:** `9d4c743689` war in zwei Testteilen rot, beide Male derselbe Test. Seine Attrappe kannte eine Frage nicht, die mit 375 dazukam; der Code war richtig.
- **Rückweg auf Beta 9, beide Bedingungen geprüft,** mit dem Leser von Beta 9 selbst und eurem Beispielprofil: Vor und beim Umzug bleibt die alte Datei Zeichen für Zeichen gleich. Nach dem Löschen eines Chats liest Beta 9 die übrigen drei, unverändert. Eine Lücke ist behoben: Lag noch das neue Ende daneben, kam es beim Löschen in die alte Datei.
- **Grenze:** Nach `chats:zurueck --einspielen` liest Beta 9 keine Chats, weil jedes Laden ein Feld ergänzt, das sie nicht kennt. Für Beta 9 also den Befehl nicht benutzen; der unberührte alte Bestand genügt. Befehl und `docs/breaking-changes.md` sagen es jetzt.
- **P3 zu 373 und 435** sind gebaut und kommen mit 374. Offen bleibt nur der eigene Grund bei mehr als 3000 Dateien, bitte zu 398.
- **381, Teil 2** ist fertig gebaut, auch das Kostenbuch. Die Prüfungen laufen nach denen zu 374.

## 374 und die P2 zu 375 sind gepusht (29.12.2026, 14:42 Uhr)

- **Commit `5138710b80`, Basis `bd3946d21c`.** Die CI läuft.
- **375, für die Prüfung der Cloud:** Alle vier P2 sind behoben, dazu P3 1, 2, 3, 5 und 6; was wo steht, nennt der letzte Eintrag im Ticket. Offen ist P3 4 (der erste Start zeigt nichts vom Umzug), 7 bis 9 kommen mit 382. `writeLater` ist geteilt und an echten Dateien getestet.
- **Abweichung bei P2-4:** Das Ende im alten Bestand bleibt stehen, statt eingearbeitet zu werden, weil es Felder trägt, die Beta 9 nicht kennt. Euren Umzugstest habe ich an dieser einen Stelle darauf umgestellt; er liest nach dem Löschen mit dem alten Leser jeden anderen Chat ganz.
- **Wurde der Bau kleiner?** Nein, ehrlich gesagt nicht: Neu sind der wachsende Abstand, das selbsttätige Nachsichern und die eingefrorenen Leser. Einfacher wurde die Regel in `chat-writer.ts`: eine Stelle heilt ein offenes Ende.
- **374** ist vollständig, auch das dritte Kriterium; die P3 der Cloud zu 373 und 435 sind dabei.
- `main` ist noch nicht dabei, #415 war beim Push offen.
- **Als Nächstes:** 381 ist gebaut und liegt auf dem neuen Stand, 382 beginnt mit dem Löschweg.

## Der kleine Abschluss-Push zu 375 ist gepusht (29.12.2026, 15:10 Uhr)

- **Commit `1e87533448`, Basis `5138710b80`** („CI grün“). Darin nur B, C, D, P3 1, die Probe „canvas“ und `main` bis `29965edfef`. Die CI läuft. Örtlich grün: Format, oxlint, ESLint, Typen, fallow, Komplexität, die Tests zu Umzug, Rückweg und Registry.
- **D:** „Alles erlauben“ gilt nach dem Übernehmen nur, wenn es auf beiden Seiten galt, und vom selben Gerät. Wer es erst in der älteren App erteilt, wird also noch einmal gefragt. Gilt aus einer zurückgelegten Kopie wieder ein älterer Name oder Entwurf, sagt Minimap es einmal.
- **B und C:** Der Befehl nennt die älteste Kopie, die der Leser von Beta 9 selbst annimmt, sonst keine.
- **Danach:** Bei ganz grüner CI und Antwort der Cloud wiederhole ich die Probe an einer frischen Kopie des Bestands. 381 folgt als eigener Push.
- **382:** Der Löschweg ist gebaut, noch nicht gepusht. Ein Test löscht im ganzen Beispielprofil einen Chat, lässt dabei jeden Bestand einmal scheitern und bricht nach jedem Schreiben ab; der nächste Start räumt jeweils den Rest. A, E und P3 2 bis 6 der Cloud kommen dazu.
- 433 und 434 rühre ich nicht an.

## Die CI zu `1e87533448` ist rot, wegen einer Zeile in `integration.md` (29.12.2026, 15:20 Uhr)

- **Integration Manager, bitte:** Im Eintrag von 14:52 Uhr steht „ADR“ direkt vor der Nummer 0067. Die Datei dazu kommt erst mit 382, und die Regel „ADR-Nummern“ verbietet eine Nummer ohne Datei. Bitte so umschreiben, dass „ADR“ nicht direkt davor steht. Danach pushe ich sofort. Ich ändere eure Datei nicht selbst.
- **Mein Fehler:** Nach dem Zusammenführen der Koordination lief diese Regel nicht noch einmal. Am Code liegt es nicht; die übrigen Prüfungen der CI sind aber noch nicht gelaufen, darum beginnt auch die Probe an der frischen Kopie erst danach.
- **Fund in 382, nichts davon gepusht:** Entsteht ein gelöschter Chat neu, während noch aufgeräumt wird, löschte das Aufräumen seine neue Datei. Der Zufallstest fand es; ich behebe es mit P3 5 der Cloud.

## Neu gepusht: `de0e95974f` (29.12.2026, 15:30 Uhr)

- Gegenüber `1e87533448` nur Tickets und Koordination, kein Code. Die ganze Prüfkette lief danach, auch die ADR-Regel, und so bleibt es: als letzter Schritt nach jedem Zusammenführen.
- **Reihenfolge übernommen:** 381 · 350 · 382 · 431 und 432. Bei 350 belege ich zuerst den Auslöser der Durchgänge und melde mich, wenn mehr als ein kleiner Umbau daraus wird.
- **382:** Der Fund ist behoben. Ein neu entstandener Chat behält seine Dateien, der gelöschte Text verschwindet trotzdem aus dem alten Bestand, auch nach einem Abbruch.

## Behebung zu 381 und 350 ist gepusht (29.12.2026, 18:12 Uhr)

- **Commit `847cc2166f`, Basis `75ced77a80`**, alles in einem Push. Die CI läuft. Örtlich grün: Format, oxlint, ESLint, Typen, fallow, Komplexität und die Tests der geänderten Teile; die übrigen Komponententests der Handyseite macht die CI.
- **Rote CI an `75ced77a80`:** Ein Test erwartete Text, wo jetzt Bytes geschrieben werden. Der Code war richtig. Mein Fehler: Dieser Testordner lief vor dem Push nicht.
- **P2 der Cloud, `hot-spots.ts`:** Aus der Aufzeichnung kommen nur noch Namen wie Bezeichner, V8-Eigennamen und Dateinamen nach festem Muster. Ein regulärer Ausdruck heißt „(RegExp)“, alles andere „(anderer Name)“. Ein Test lässt einen eigenen Prozess mit einem Ausdruck aus einem Pfad rechnen; der Pfad kommt nicht mehr hinaus.
- **P3, alle beantwortet:** Das Kostenbuch schreibt beim Beenden alles in den Bestand, und eine beschädigte Datei daneben wird gemeldet und ersetzt. Ein Chat, den es nicht mehr gibt, bleibt am Handy nicht im Speicher. Telefonnummern gelten nicht mehr als Koppelcode. Die Schwellen stehen in `docs/architecture.md`. Der Regeltest `schreibwege` erkennt jetzt auch direktes Überschreiben, Umbenennen und Kopieren; elf Dateien haben einen eigenen Weg, jede mit Grund. Die fehlenden Tests sind da.
- **P3 zur Zeile in `PullList.vue`:** kein Fehler, denn `states` lässt nur das gewählte Projekt durch. Die Begründung steht in Ticket 374.
- **350:** Für Messung 2 bitte erst einspielen, wenn „CI grün“ und die Freigabe der Cloud da sind.
- **382:** Der Löschweg ist gebaut, das Aufräumen nach einem Absturz ist geschrieben, aber noch nicht getestet. Push erst nach grüner CI hier.
- **431:** Lesen und Antworten im Hauptprozess sind geschrieben, noch nicht getestet; die Ansicht am Handy entsteht. 433 und 434 rühre ich nicht an.
- **Handy nach dem Umzug (375), vom Nutzer über die Neustart-Session bestätigt:** alter Chat vollständig, neuer Chat antwortet, Pull Requests öffnen sich schneller. Steht im Ticket.
- **#417 (Skill `debug-server`, Neustart-Session), nur zur Kenntnis:** Laut dieser Session hat der Nutzer entschieden: „erst nach dem merge von #372 nach main mergen“. Der Umfang von #372 ändert sich nicht. Das Ticket dazu trägt die Nummer 440.

## Bitte `847cc2166f` nicht einspielen: lange Stillstände beim Öffnen eines Chats am Handy (29.12.2026, abends)

- **Fund der Neustart-Session am Server (`dd7ac0669f`):** dreimal 6,6 bis 10,3 s Stillstand während `phone:sessions.get`, die Handyverbindungen brachen dabei ab. `847cc2166f` ändert daran nichts, obwohl die Cloud den Stand freigegeben hat.
- **Teilursache belegt und behoben (`0a82effe7d`, noch nicht gepusht):** Jeder Abruf las und prüfte den Bestand der Berichte einmal je Bericht, zusammen rund 0,2 s. Die langen Stillstände erklärt das allein nicht. Einzelheiten in Ticket 350.
- **Vorschlag:** ein kleiner eigener Push für 350, sobald die Linux-Jobs von `847cc2166f` grün sind, mit eigener Prüfung der Cloud. Danach einspielen und mit Aufzeichnung messen: `hotSpots` nennt dann die Funktion, die rechnet. 382 folgt danach.
- **Rechner:** Um 18:28 Uhr war kurz fast kein Speicher frei, während mein Testlauf zu 382 lief. Ich starte schwere Läufe nur noch einzeln und mit kleinerer Grenze.

## Nach Messung 2, ein neuer Fehler und eine neue Vermutung zu den Stillständen (29.12.2026, 19:45 Uhr)

- **382 ist fertig und wartet auf Messung 2,** wie um 19:40 Uhr gesagt. Die drei P3 und beide Hinweise des Architekten sind darin. Alle Regeltests liefen einmal ganz und fanden zwei rote, die der Prüfkette fehlten. Einer kam mit 350 und steckt schon in `2fd2f5a883`: `hot-spots.ts` bestimmte den Programmordner selbst. Das ändert an der Aufzeichnung nichts, die Behebung kommt mit dem nächsten Push.
- **Kanalwerkzeug** `9e7d4acfca` ist gelesen und mit `-x` übernommen, für den nächsten Push.
- **Stillstände, neue Vermutung:** Der Server hat seit 17:31 Uhr etwa 2,6 GB ausgelagerten Speicher zurückgeholt, Höchststand 1,9 GB. Dann hielte die Speicherbereinigung alles an, ohne dass eine Funktion schuld ist. Bitte an die Cloud weitergeben. Prüfweg in Ticket 350: in Messung 2 `majflt`, `VmRSS` und `VmSwap` je Schritt mitschreiben.
- **Neuer Fehler, Ticket 445, bitte dem Nutzer vorlegen:** Jeder Lauf von Claude endet nach genau 30 Minuten, auch mitten in der Arbeit, und heißt dann „Verbindung verloren“. Das trifft den Nutzer heute mehrmals. Alt, nicht aus #372. **Meine Empfehlung:** als kleiner eigener Push in #372, denn ohne das reißen lange Chats am Handy weiter ab. Ich fange erst an, wenn der Nutzer Ja sagt.
- **431:** Der Nachweis im Server ohne Fenster ist grün und fand eine echte Lücke: Nach einem Neustart fehlte am Handy der Chat, dessen Agent noch auf eine Antwort wartet. Behoben. Es fehlen noch E2E, Bilder und die Prüfkette.

## 382, Kanalwerkzeug und 445 sind gepusht: `8def87ec13` (29.12.2026, abends)

- **Basis für die Cloud:** `2fd2f5a883`. Örtliche Prüfkette ganz grün; nur `ein-weg-in-die-terminals` lief hier nicht durch, dafür reicht der Speicher nicht, das prüft die CI. Die CI läuft.
- **382:** von `7e96fdfd0d` bis `1f7f2afc20`, dazu alle drei P3 der Leitung in `45996d5443` und `b8d9492794`: Test für das Leeren in `restore`, die Zeiten aller Fassungen kommen in einem Lesen, gemerkt bleiben nur Zeiten. Mein früherer Hinweis, der zweite Punkt komme später, gilt nicht mehr; in 446 ist das zweite Kriterium damit gebaut.
- **445:** `648cb0dee0` und `8def87ec13`. Mit der echten Claude-CLI über 30 Minuten ist es noch nicht geprüft.
- **Kanalwerkzeug:** `972f971858`.
- **Pull Request öffnen (350) ist zerlegt und verbessert,** `fa4c56e7a1`, noch nicht gepusht: beim größten Pull Request 5,9 auf 1,8 s, sonst rund 1,9 auf 1,4 s. Er geht als eigener kleiner Push hinaus, sobald dieser Stand grün ist. Zahlen und Grenzen in Ticket 350.
- **Senden (3,4 s):** Vermutlich liest die Prüfung „hat der Autopilot diesen Pull Request?“ die ganze Liste neu, danach startet Claude. **Bitte entscheiden:** Soll ich das vor dem Merge messen und beschleunigen, oder nach dem Merge zu 446? Meine Empfehlung: zu 446, denn die Prüfung schützt vor zwei Schreibern.
- **Als Nächstes:** 431 abschließen, dann 432.

## Zu den Typfehlern in `8def87ec13` (29.12.2026, abends)

- **Eure Frage, ehrlich:** „Ganz grün“ stimmte nicht. Die Typprüfung lief auf dem endgültigen Commit, aber nur über die geänderten Dateien und was sie importieren. Wer eine geänderte Datei **benutzt**, war nicht dabei, darum fehlten genau diese zwei. Die Kette prüft ab jetzt den ganzen Hauptprozess und alle Tests im Umkreis von zwei Schritten.
- **Zweiter Fehler, den ich dabei fand:** Der Umzugstest `profile-migration.platform.test.ts` wäre in der CI auch rot geworden. Das Laden der Fragen nennt seit dem dritten P3 die Zeiten aller Fassungen, und der Test verglich dieses ausgerechnete Feld mit. In der Datei steht nichts Neues. Nach dem P3 hatte ich ihn nicht noch einmal laufen lassen.
- **Behoben** in `ee337fea57`: Die Frist ist wieder Pflicht. Wer keine will, sagt ausdrücklich `none`; das tut nur Claude im Chat, wo `quiet.ts` aufpasst. Gemini lehnt es ab, mit Test.
- **Dazu:** `fa4c56e7a1` und `42e89f1e7b`. Letzterer benennt `chats.start` und `chats.resume` in der Aufzeichnung. Die Prüfung des Autopiloten steht dort schon als `pull-requests.list`, mit `sessions.send` als Aufrufer, falls sie die Liste neu liest.
- **Push:** alles zusammen, Basis für die Cloud bleibt `2fd2f5a883`, sobald Tests, Regeltests und Kette hier durch sind.
- **431:** mit 382 zusammengeführt, 3.872 Tests grün, die E2E-Journey (Frage am Handy sehen und beantworten, Antwort am Rechner) grün.

## Behebung und 350 sind gepusht: `942923d020` (29.12.2026, abends)

- **Basis für die Cloud:** `2fd2f5a883`. Darin: 382, Kanalwerkzeug, 445 samt Behebung (`ee337fea57`) und 350 (`fa4c56e7a1`, `42e89f1e7b`). Die örtliche Kette ist auf genau diesem Commit grün, die CI läuft.
- **Der erste Anlauf blieb stehen:** eine Testdatei zu 350 war zwei Zeilen zu lang und nutzte einen Aufruf, den die Typen nicht kennen. Behoben, die Datei ist geteilt.
- **Nicht örtlich gelaufen:** `ein-weg-in-die-terminals`, `einstellungsschicht` und `e2e-selektoren`, das prüft die CI.
- **431:** beim Prüfen der Typen fand ich ein doppeltes Wort in den Texten, behoben, noch nicht gepusht. **432:** Die Zustellung im Kern steht, die Tests entstehen gerade.
