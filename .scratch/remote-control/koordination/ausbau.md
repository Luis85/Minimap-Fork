# Ausbau

Schreibt nur die Session „Ausbau“. Sie baut die Etappen aus `plan-stapel.md`, immer genau eine.

**Stand:** 27.12.2026. Etappe 1, Chatbaum (#385, `264381b1b4`): **Der Clickdummy hat die bestätigte Ziehgeste,** kein App-Code. #385 enthält #372 bis `2739db6ee6`, der App-Code ist gleich. Es fehlt nur noch die Annahme durch den Nutzer.

**PAUSE, Entscheidung des Nutzers, 27.12.2026:** „ich warte lieber bis das neue backlog fertig ist, dann gehts hier weiter. Wir pausieren“. Der Clickdummy ist damit weder angenommen noch abgelehnt. Kein App-Code; #385 bleibt auf `264381b1b4`, auch #372 hole ich in der Pause nicht nach. Meine Abos sind beendet, weiter geht es, wenn der Nutzer hier schreibt.

**Referenz, Vorgabe des Nutzers, 27.12.2026 abends:** „wir haben das backlog konzept aktualisiert und setzen es jetzt um. das ist die referenz für dich“. Gelesen: `konzept.md`, `features.md` und der Clickdummy auf `40cb54f47b`, dazu 317, 319 und 323 bis 327. Die Pause bleibt. Der Chatbaum nutzt später die Liste aus 317 und die Geste aus 318, statt eigene zu bauen.

**Was das am Chatbaum ändert** (vom Nutzer am 27.12.2026 angenommen; den Clickdummy ziehe ich nach der Pause nach):

| Punkt | Bisher (Clickdummy, 286, 281) | Nach der Referenz |
| --- | --- | --- |
| Zuklappen | nur über „⋯“ | Pfeil links an der Zeile (K1); „⋯“ behält den Eintrag |
| Zugeklappt | eigene Zeile „n Chats zugeklappt“ | „n darunter“ in der Zeile selbst; dritte Zeile nennt, wie viele dich brauchen (K3). Der Tipp direkt dorthin bleibt, 286 verlangt ihn. |
| Alles zuklappen | nicht enthalten | Knopf im Kopf, zweiter Tipp stellt den Stand davor wieder her (K1) |
| Zeile | Titel bis zu zwei Zeilen | Titel eine Zeile, dritte Zeile nur bei Besonderem (K4) |
| Einzug | bis zur fünften Ebene | ebenso (K4), Maße aus 317 |
| Gefilterte Liste | nicht gezeigt | ohne Baum und ohne Ziehen, das Kind nennt klein seinen übergeordneten Chat (K4, K5) |
| Unterordnen | per Ziehen als Erster, über „⋯“ als Letzter | einheitlich wie 318 |
| Pull Request auf der Karte | „auf #212“ | gleich, mit den Daten aus 319 |

**Entschieden vom Nutzer, 27.12.2026 („accepted“ auf meine Frage mit Empfehlung):** „Arbeit“ statt „PR“ (E10) gilt auch in Chat und Mindmap, etwa bei „PR erstellen“.

**Bitte, Projektleitung:** die Tabelle in 286 und 281 nachtragen und die Sprache in 249, 250, 309 und 158. 323 nimmt Chat und Mindmap bisher aus; ob die schon vorhandenen Texte dort mit 323 oder erst mit Etappe 1 wechseln, legst du fest. Den genauen Wortlaut zeige ich dem Nutzer im Clickdummy.

**An die Projektleitung:**
1. **Seite angepasst:** „Chatbaum zum Ausprobieren: umhängen, zuklappen, Karte“, Fassung 2, Quelle `prototype/chatbaum/` auf #385. Geprüft in Chromium und WebKit, dazu Rollen, Drücken und Tippen mit Fingerereignissen in Chromium. Nicht geprüft: das echte iPhone.
2. **Bitte in 281 und 318 ergänzen: „Anheben und Loslassen ohne Bewegung ändert nichts.“** In der Vorlage (`backlog-konzept/clickdummy`) löst sich dabei das letzte Kind einer Gruppe heraus: Die Oberkante der Karte liegt genau auf der Grenze zweier Ebenen, und die zählt als „von unten“. Nachgestellt mit zwei untergeordneten Pull Requests. Bei uns bleibt die Karte auf ihrer Ebene, bis sie gut 20 px darunter ist.
3. **Der Nutzer entscheidet mit der Seite:** ob der Chatbaum so gebaut wird (281, 286, 248, 309) und ob in Titel und Beschreibung mit offener Tastatur nichts springt (Probe zu 249).

**Entschieden vom Nutzer:** App-Code beginnt erst, wenn er den Clickdummy angenommen hat. Das Backlog ist für diese Etappe aufgeräumt.

Verglichen: Entwurf `specs/pr-stack.md` samt Clickdummy auf `origin/feature/remote-pr-stack` mit dem Code von #372 auf `81b2c7b844`. Nur gelesen, nichts ausgeführt. Abkürzungen: `P/` = `src/renderer/src/phone/`, `D/` = `src/main/device-sessions/`.

## 1. Anforderungen A1 bis A10

| | Anforderung | Ergebnis | Beleg und Lücke |
| --- | --- | --- | --- |
| A1 | „PR erstellen“ neben „Abzweigen“, auch an einer Antwort | **Teils da, teils überholt** | „PR erstellen“ sitzt im Eingabefeld (`P/components/sessions/PullButton.vue`), „Abzweigen“ an jeder fertigen Antwort (`P/components/chat/BranchOff.vue`). Zielbild, Frage 3: neben „Senden“ nur „PR erstellen“. Ein Pull Request ab einer älteren Antwort entfällt: Er entsteht heute aus Dateien, nicht aus dem Gespräch. |
| A2 | Blatt vor dem Anlegen, Titel und Text bearbeitbar | **Zu bauen, mit 249** | Heute stehen Titel, Ziel und Dateien nur zum Lesen da (`P/components/sessions/WorkBar.vue`), die Beschreibung ist leer (`body: ''` in `src/main/adapters/git-cli/work-publish.ts`). **Überholt:** der Draft-PR mit einem ersten Commit nur für den Entwurf. Nach 250 entsteht ohne Änderungen keiner. Für reine Ideen gibt es den Weg schon (`D/idea-publisher.ts`). |
| A3 | Pull Request als eigener Knoten | **Zu bauen, mit 309** | Knoten sind nur Chats; die Nummer steht als Zusatz am Chat (`P/components/sessions/MapNode.vue`, `P/sessions/tree.ts`). |
| A4 | Vom Pull Request abzweigen | **Zu bauen, neu** | Eine Session am Pull Request arbeitet in dessen eigenem Branch (`D/pull-sessions.ts`, `startIn`). Einen neuen Branch darauf gibt es nicht. Branches mit Commits von vor dem Worktree, die der Hauptbranch nicht hat, lehnt der Rechner als `foreign` ab (`ownCommits` in `work-publish.ts`). |
| A5 | Schmale Anzeige, Liste und Karte | **Weitgehend da** | Die Liste ist die Übersicht (`P/components/sessions/SessionGroup.vue`), die Karte die Mindmap (`MindMap.vue`). Lücken: Zweige ab Ebene 2 sind alle gleich weit eingerückt (`depth > 1`), ganz zuklappen geht nicht (286). Zoomen und „Alles zeigen“ gibt es nicht. |
| A6 | Vorschau und Bestätigung | **Teils da** | Kennung des gezeigten Stands (`version`), Repository und Sichtbarkeit werden vor dem Schreiben erneut geprüft (`src/shared/remote/work.ts`, `work-publish.ts`). Die Basis ist immer der Hauptbranch; wählbar wird sie mit 249 und 250. |
| A7 | Kein zweiter Pull Request nach Abbruch | **Teils da** | Doppelte Aufträge fängt `D/answered-once.ts` ab, vor dem Anlegen wird nach dem Branch gesucht (`pulls.find`). Beides hängt am festen Branch, und die Aufträge stehen nur im Arbeitsspeicher. Bei neu benannten Branches (250) muss der Auftrag einen Neustart überstehen. |
| A8 | Stack pflegen, Herkunft bleibt | **Teils überholt, Rest zu bauen** | Die Basis kennt nur die geöffnete Ansicht (`base` in `src/shared/pull-request-view.ts`), nicht die Zeile der Liste. Für die Karte genügt „baut auf #n auf“ zum Lesen. Automatisches Umhängen bleibt ausgeschlossen. |
| A9 | Querverweise zwischen Zetteln | **Überholt** | Verknüpfungen von Chat zu Ticket, Feature, Epic und Pull Request gibt es (238, `D/chat-links.ts`). Chat zu Chat fehlt; in den Wünschen dieser Etappe kommt es nicht vor. |
| A10 | Weg zum aktuellen Gedanken | **Im Kern da** | Die Karte hebt den Weg vom ersten Chat hervor (`pathTo` in `P/sessions/tree.ts`), im Zweig führt „aus …“ zurück (`P/components/chat/ChatOrigins.vue`). Es fehlen die eigene Ansicht „Pfad“ und „Nur Pfad“. |

### Die sechs Wünsche

| Ticket | Was fehlt | Zu beachten |
| --- | --- | --- |
| 286 | alles; heute klappt nur der Rest ab dem vierten Zweig, und nur solange die Liste offen ist (`unfolded`) | Das Zeilenmenü erscheint nur mit dem Recht zum Steuern (`RowMenu` in `SessionGroup.vue`). Zuklappen soll ohne dieses Recht gehen. |
| 281 | alles; Ziehen kennt nur Stellen zwischen Gesprächen einer Gruppe, einzelne Zweige nicht (`P/composables/use-row-drag.ts`, `P/sessions/reorder.ts`) | Der Platz gehört in einen eigenen Speicher wie `D/order.ts`, nie in die Herkunft. Welche Chats mit ins Archiv gehen, wird doppelt berechnet: `withBranches` in `src/main/sessions/native-branches.ts` und in `P/sessions/tree.ts`. Beide müssen gleich bleiben. |
| 248 | alles; Archivierte kommen nicht aufs Handy (`visible` in `src/shared/remote/rows.ts`), Beendete sind auf der Karte nicht als beendet erkennbar (Befund in 248) | Eigene Abfrage des ganzen Baums. 309 nutzt dieselbe. |
| 309 | alles | **Antwort auf die offene Frage:** Pull Requests können heute nicht als Eintrag mitgehen, erlaubt sind Session, Ticket, Feature, Epic und Datei (`src/shared/sessions/minimap-item.ts`). Nötig sind eine neue Art und ihre Prüfung beim Senden. Wartet auf 308 aus der schnellen Spur. |
| 249 | Bearbeiten, Vorbefüllen, Öffnen in jedem Fall | Zuerst die Probe mit der Tastatur am iPhone, sie passt auf die Seite des Clickdummys. |
| 250 | alles | Der schwerste Teil: Git-Verhalten am Rechner, überwiegend `critical`. |

## 2. Vorschlag für den Umfang

**Zwei Lieferungen, jede geht für sich in #372 auf.** So bekommt der Nutzer den Baum, ohne auf das Git-Verhalten zu warten.

- **1a, der Baum:** 286, 281, 248, 309.
- **1b, der Weg zum Pull Request:** 249, 250, dazu neu „Vom Pull Request abzweigen“ (A4) in kleiner Form: Ein Chat beginnt in einem neuen Branch auf dem Stand des Pull Requests. Der neue Pull Request entsteht erst mit Änderungen, über das Blatt aus 249, mit dem vorigen als Basis.

**Fällt weg:** eigener Gedankenbaum neben Übersicht und Mindmap · Draft-PR ohne Änderungen · Pull Request ab einer älteren Antwort · Querverweise von Hand · eigene Ansicht „Pfad“ · Zoomen der Karte. Was davon doch fehlt, kommt auf die Liste für #386.

## 3. Ticketschnitt und Reihenfolge

Nummern vergibt die Projektleitung. S2/S3, S4/S5, S6/S7 und S9/S10 teilen je ein vorhandenes Ticket.

| | Schnitt | Zu | Braucht |
| --- | --- | --- | --- |
| **1a** | | | |
| S1 | Gespräch zuklappen, Zustand am Gerät, Hinweis auf verborgene Rückfragen | 286 | – |
| S2 | Unterordnen, Lösen und „An den Ursprung zurück“ über das Menü; Speicher, Schutz vor Kreisen und Archivieren am Rechner; tiefere Ebenen in der Liste erkennbar | 281 | S1 |
| S3 | Dasselbe per Ziehen, mit Sortieren in einer Geste und Rückgängig | 281 | S2, Clickdummy angenommen |
| S4 | Abfrage des ganzen Baums; Beendete und Archivierte ausgegraut auf der Karte | 248 | S2 |
| S5 | Archivierten Chat nur zum Lesen öffnen, „Wiederherstellen“ | 248 | S4 |
| S6 | Pull Requests, Tickets, Features und Epics als Knoten, ausblendbar, mit „baut auf #n auf“ | 309, A3, A8 | S4 |
| S7 | Tipp hängt den Knoten als Kontext an; neue Art „Pull Request“ | 309 | S6, 308 |
| **1b** | | | |
| S8 | Blatt für den Pull Request, vorbefüllt und bearbeitbar | 249 | Probe am iPhone |
| S9 | Gewählte Dateien auf einen neuen Branch, auch aus dem Hauptordner; Auftrag übersteht einen Neustart | 250, A7 | S8 |
| S10 | Weiterer Pull Request eines Chats, vorhandener als Basis wählbar | 250, A6 | S9 |
| S11 | Vom Pull Request abzweigen, auch aus dem Backlog | neu, A4 | S10 |

**Frage an die Projektleitung:** 285 (Zeilenmenü) liegt in der schnellen Spur erst nach 310 und fasst dasselbe Menü an wie S1. Ich rate: S1 legt nur seinen Eintrag an, 285 baut darauf auf.

## 4. Entscheidungen des Nutzers (27.12.2026)

Er hat alle vier Empfehlungen angenommen. Offen ist gerade nichts.

1. **Die Karte folgt dem neuen Platz,** wenn ein Chat umgehängt ist: ein Baum, Liste und Karte gleich. Woraus der Chat entstand, bleibt unter „Mehr zum Chat“.
2. **Pull Requests bekommen nur auf der Karte eigene Knoten.** Die Liste nennt die Nummer am Chat und kann nach Pull Request gruppieren.
3. **Zwei Lieferungen:** zuerst der Baum (1a), dann der Weg zum Pull Request (1b).
4. **Keine eigene Ansicht „Pfad“:** Es genügen der hervorgehobene Weg auf der Karte und „aus …“ im Chat.

Ohne Rückfrage nehme ich an: Ein untergeordneter Chat steht in Gruppe und Favoriten seines neuen obersten Chats und kehrt nach dem Lösen in seine eigene Gruppe zurück. Unterordnen geht nur innerhalb eines Projekts (281).

## 5. Clickdummy fürs iPhone

Eine Seite mit Beispieldaten in der echten Übersicht und der heutigen Mindmap, nicht der alte „Gedankenbaum“.

1. **Umhängen:** einen Zweig mit zwei Ebenen Kindern unter einen anderen Chat ziehen, herauslösen, „An den Ursprung zurück“, „Rückgängig“.
2. **Sortieren und Unterordnen in einer Liste:** zwischen zwei Zeilen sortiert; kurz auf der Mitte einer Zeile bleiben ordnet unter. Vor dem Loslassen steht da, was passiert. Eigene Kinder gehen mit und sind deshalb kein Ziel. Rollen, Tippen und Wischen gehen weiter.
3. **Zuklappen:** mit Zahl der verborgenen Chats und Hinweis, wenn einer darunter den Nutzer braucht.
4. **Karte:** Pull Requests und Tickets als kleinere Knoten, einer davon von zwei Chats geteilt, ein- und ausblendbar; Beendetes und Archiviertes ausgegraut. Nach dem Umhängen zeigt die Karte den neuen Platz.
5. **Kontext von der Karte:** Chat wählen (308), Pull Request antippen, er steht am Eingabefeld; zweiter Tipp nimmt ihn heraus.
6. **Blatt „PR erstellen“:** Titel und mehrzeilige Beschreibung bei offener Tastatur, das ist zugleich die Probe zu 249.
7. **Prüfen bei** 320 und 390 Pixel, hell und dunkel, mit einem langen Titel und einem Baum aus 30 Chats.

Die Proben zu Weblinks (276), Bildschirmfoto (292) und Wischen (295) gehören zur schnellen Spur und stehen hier nicht.
