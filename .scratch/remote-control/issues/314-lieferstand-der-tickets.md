# 314: Lieferstand: Was ich für meine Token als Nächstes bekomme

**What to build:** Eine Ansicht zeigt die Tickets des Projekts in drei Buckets „Open“, „Active“ und „Done“, in der Reihenfolge, in der sie geliefert werden. Die Reihenfolge lässt sich je Bucket ändern, und Farben machen den Fortschritt auf einen Blick lesbar.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-116 · Verwandt: Entwurf zum Backlog (#387, Etappe 3), workflow-board/60 (Prioritätslisten), 97 (was baubar ist), releases/04 (Releases-Ansicht), kosten (Verbrauch je Ticket), 48, 279

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer: „wir brauchen eine delivery progress view für die tickets des projekts. Ich möchte in 3 Buckets sehen „Open“, „Active“, “Done“ was ich für meine Token als nächstes bekomme. Buckets können in sich priorisiert werden. Die Progress View setzt Farben ein.“

**Nutzen:** Der Nutzer sieht, wofür sein Verbrauch gerade und demnächst eingesetzt wird, und lenkt es mit einer Bewegung, statt Pläne in Textdateien zu lesen.

## Befund

**Belegt** (nur gelesen):

- Das Projekt hat gut 2.700 Tickets. Rund 1.400 davon stehen in der Stufe `verify`, also gebaut und noch nicht abgenommen. Wohin diese Stufe zählt, bestimmt das ganze Bild.
- Das Board kennt sechs Spalten: Inbox, Clarify, Ready, Build, Verify, Closed, jede mit eigener Farbe (`.minimap/workflow.json`).
- Eine gespeicherte Reihenfolge gibt es für Epics und Features (`priority.ts`), nicht für einzelne Tickets.
- Verbrauch lässt sich Tickets schon zuordnen, über die Sessions, die daran gearbeitet haben (`assignment.ts`). Eine Schätzung für künftige Tickets fand sich nicht.
- Das Backlog am Handy zeigt Pull Requests, keine Tickets. Der Entwurf #387 bringt Tickets dorthin, kennt aber keine solche Ansicht über alle Bereiche.

## Vorschlag

| Bucket | Enthält | Farbe zeigt |
| --- | --- | --- |
| Open | Inbox, Clarify, Ready | baubar, wartet auf eine Entscheidung, blockiert |
| Active | Build | arbeitet gerade, wartet auf dich, hängt |
| Done | Verify, Closed | noch zu prüfen, abgenommen |

Oben steht ein farbiger Balken über alle drei Buckets, darunter die Buckets selbst. Am Handy ist immer einer offen; „Als Nächstes“ steht in Open ganz oben. „Nicht umgesetzt“ und Archiviertes zählen nicht mit.

## Abnahmekriterien

- [ ] Vor dem Bau probiert der Nutzer einen Clickdummy am iPhone mit echten Zahlen des Projekts: Buckets, Farben, Ziehen, großer Bestand.
  - Prüfung: critical · Clickdummy · Nutzer
- [ ] Jedes Ticket steht in genau einem Bucket, nach seiner Spalte am Board. Ein Wechsel der Spalte erscheint ohne Neuladen.
  - Prüfung: critical · Unit-Test je Spalte
- [ ] Open beginnt mit dem, was als Nächstes gebaut wird: baubare Tickets in der gewählten Reihenfolge. Blockierte und ungeklärte sind erkennbar und nennen den Grund.
  - Prüfung: critical · Unit-Test · Nutzer
- [ ] Innerhalb eines Buckets ändert der Nutzer die Reihenfolge durch Ziehen und ohne Ziehen über ein Menü („Nach oben“, „Als Nächstes“). In einen anderen Bucket lässt sich nichts ziehen.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Die Reihenfolge liegt im Projekt und gilt auf jedem Gerät. Ein Agent kann sie lesen; der Autopilot nimmt Tickets in dieser Folge. Ordnen zwei Geräte zugleich, geht nichts still verloren.
  - Prüfung: critical · Test am Hauptprozess
- [ ] Wer nichts geordnet hat, bekommt eine sinnvolle Folge aus der Priorität von Epic und Feature.
  - Prüfung: standard · Unit-Test
- [ ] Jede Zeile nennt Titel, Feature und Zustand. In Active steht zusätzlich der bisherige Verbrauch, in Done der gesamte. Fehlt er, steht nichts da; geschätzt wird nicht.
  - Prüfung: standard · Komponententest mit und ohne Verbrauch
- [ ] Die Farben folgen denen des Boards und der Pull Requests. Kein Zustand ist nur an der Farbe zu erkennen, auch hell, dunkel und bei Farbfehlsichtigkeit.
  - Prüfung: critical · Komponententest, Kontrastmessung · Nutzer
- [ ] Mit 3.000 Tickets steht die Ansicht am iPhone nach höchstens einer Sekunde und rollt flüssig. Done zeigt zuerst das Neueste und lädt den Rest nach. Der Hauptprozess wird dabei nicht spürbar belastet (313).
  - Prüfung: critical · Messung · Nutzer
- [ ] Ein Tipp öffnet das Ticket, von dort geht es zu Pull Request und Session. Zurück führt an dieselbe Stelle.
  - Prüfung: standard · Komponententest
- [ ] Nach Epic und Feature lässt sich eingrenzen; die Wahl bleibt am Gerät.
  - Prüfung: standard · Komponententest

## Comments

- 27.12.2026, Feedback: Vorgeschlagen für Etappe 3 (#387), weil sie Tickets am Handy überhaupt erst einführt.
- 27.12.2026, Feedback: Annahmen: `verify` zählt zu Done, mit eigener Farbe „noch zu prüfen“, weil die Token dafür schon ausgegeben sind. Gemeint ist die Handyseite. „Für meine Token“ heißt Reihenfolge der Lieferung und der tatsächliche Verbrauch, kein Budget.
- 27.12.2026, Projektleitung: Angenommen für Etappe 3 (#387), zuerst der Clickdummy mit echten Zahlen. Gebaut wird erst nach der Antwort des Nutzers dazu und erst, wenn 313 behoben ist. Ob `verify` zu Done zählt, entscheidet der Nutzer; ich rate wie Feedback zu Done mit eigener Farbe.
- 27.12.2026, Entscheidung des Nutzers: `verify` zählt zu Done, mit eigener Farbe „noch zu prüfen“.
