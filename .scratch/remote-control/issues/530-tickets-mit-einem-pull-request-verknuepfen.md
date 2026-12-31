---
stage: verify
---

# 530: Tickets lassen sich direkt mit einem Pull Request verknüpfen

**What to build:** Nutzer und Agenten verknüpfen Tickets mit einem Pull Request und lösen sie wieder. Die Liste steht in seiner Akte auf dem Rechner, nicht mehr nur im Text der Beschreibung.

**Type:** task

**Blocked by:** –

**Status:** ready-for-agent

Verwandt: 238 (Chat verknüpfen), native-pull-requests/19, 531, 532

## Anlass

Der Nutzer am 31.12.2026: „Ich möchte in der Lage sein Tickets direkt mit einem PR zu verknüpfen, ein Agent soll via CLI oder MCP ebenso in der Lage sein Tickets mit einem PR verknüpfen zu können. Ich möchte für einen PR den wir lokal haben und bearbeiten nicht von git abhängig sein um seinen Umsetzungsfortschritt zu sehen. Auf der PR Detail Seite müssen wir auch aufräumen. Ganz oben soll die Details Box Komponente sein, dann die verknüpften Sessions, dann eine Fortschrittskomponente mit Progressbar, aufklappbar um alle verknüpften Tickets in einer Liste zu sehen. Dann die Beschreibung. Ich möchte rein inhaltlich nicht auf Github warten müssen, Oben werden immer die lokalen Daten geladen, Github reichert nur an.“

## Befund

**Belegt** (`main` auf `c192afbe31`): Welche Tickets zu einem Pull Request gehören, liest Minimap nur aus Pfaden unter `## Tickets` in der Beschreibung (`ticketsIn`, `src/shared/pull-request-record.ts`). Der Release-PR #428 nennt dort fast nur Gruppen in Worten; gefunden wird ein einziges Ticket, obwohl der Plan 69 nennt.

## Abnahmekriterien

- [x] Die Akte trägt ein eigenes Feld `tickets` mit Pfaden, denn Nummern gibt es doppelt. Steht das Feld da, gilt nur es, auch leer. Fehlt es, gilt wie bisher die Beschreibung.
  - Prüfung: critical · Unit-Test
  - Beleg: `tests/unit/shared/pull-request-record.test.ts`
- [x] Das erste Verknüpfen oder Lösen übernimmt die Tickets aus der Beschreibung ins Feld; keines geht verloren.
  - Prüfung: critical · Unit-Test
  - Beleg: `tests/unit/main/ipc/plugins/pull-requests/ticket-links.test.ts`
- [x] App, Skripte (`scripts/lib/pr-record.mjs`) und Abgleich mit GitHub behalten das Feld beim Schreiben. Eine ältere Fassung von Minimap liest die Akte weiter.
  - Prüfung: critical · Unit-Test je Schreibweg
  - Beleg: `tests/unit/scripts/pr-record-felder.test.ts`, `pr-record-app.test.ts`, `tests/unit/main/pull-requests/merged-records.test.ts`
- [x] Eine Operation im Katalog verknüpft und löst mehrere Tickets auf einmal, über CLI und MCP gleich, mit demselben Recht wie andere Änderungen am Backlog (`control`). Sie nimmt Pfade und `bereich/nummer`; bei doppelter Nummer oder unbekanntem Ticket ändert sie nichts und nennt die betroffenen.
  - Prüfung: critical · Vertragstest für CLI und MCP
  - Beleg: `tests/unit/main/ipc/plugins/pull-requests/ticket-links.test.ts` (CLI, Fenster, MCP über `call-operation`)
- [x] Ein Aufruf verknüpft und löst auch über mehrere Pull Requests hinweg, je Pull Request mit eigener Liste. Die Antwort nennt je Pull Request und Ticket das Ergebnis; ein Fehler bei einem Pull Request lässt die anderen gelten, und nichts scheitert still.
  - Prüfung: critical · Vertragstest für CLI und MCP
  - Beleg: ebenda, auch derselbe Pull Request mehrmals in einem Aufruf
- [x] Noch einmal dasselbe verknüpfen ändert nichts. Gleichzeitige Änderungen an der Akte gehen nicht verloren; eine beschädigte oder widersprüchliche Akte wird nicht überschrieben.
  - Prüfung: critical · Unit-Test
  - Beleg: ebenda
- [x] Verknüpfen und Lösen brauchen kein Netz, schreiben nichts auf GitHub und verschieben kein Ticket.
  - Prüfung: critical · Test ohne Netz
  - Beleg: ebenda; jeder Weg zur Plattform wirft im Test
- [x] Der Nutzer verknüpft Tickets auf der Seite des Pull Requests über eine Suche und löst sie dort wieder. Ein Gerät ohne das Recht dazu sieht die Knöpfe nicht.
  - Prüfung: critical · Komponententest und Vertragstest · Nutzer
  - Beleg: `tests/unit/renderer/src/phone/PullTickets.test.ts`, `tests/unit/renderer/src/components/pull-requests/PrTickets.test.ts`, E2E `jobs/18-vom-handy-weiterarbeiten/fortschritt-eines-pull-requests`; die Probe des Nutzers steht aus
- [x] Mehr als 100 Tickets fallen nicht still weg: Zahl und Liste sagen, wie viele fehlen.
  - Prüfung: standard · Unit-Test
  - Beleg: `tests/unit/main/ipc/plugins/pull-requests/local-first.real-git.test.ts` (130 Tickets); die Grenze liegt jetzt bei 500


## Comments

- 31.12.2026, Projektleitung: Angelegt auf Wunsch des Nutzers, ein eigener Pull Request gegen `main` zusammen mit 530 bis 532.
- 31.12.2026, 12:32 Uhr, Projektleitung: Um mehrere Pull Requests je Aufruf ergänzt. Der Nutzer: „Agents sollen tickets und prs auch batch verarbeiten können“. Der Rest davon steht in 533.
- 31.12.2026, Umsetzung: Gebaut in #456. Zwei Gegenlesungen, ihre Funde sind behoben. Bekannte Grenzen: Ein Ticket, das nur im Hauptordner liegt, lässt sich verknüpfen und steht dann als „nicht gefunden“ in der Liste, bis es im Branch des Pull Requests liegt. Ist der Branch nirgends ausgecheckt, lässt sich nichts verknüpfen, denn eine geänderte Kopie der Akte in einem anderen Ordner sähe danach niemand. Lässt sich nach dem Verknüpfen der eigene Stand nicht speichern, bleibt eine frühere Freigabe stehen.
