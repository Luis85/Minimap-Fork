# 272: Reiter „Eventlog“ in der Inbox

**What to build:** Die Inbox am Handy hat zwei Reiter, „Nachrichten“ und „Eventlog“. Das Eventlog zeigt in einer Tabelle, was in Minimap gerade geschieht, und läuft live mit.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-081 · Verwandt: 138 (Agent abonniert Ereignisse), 236 (mehr Ereignisse von Git und GitHub), 233 (Ereignis im Verlauf), 239 (Ereignisse der Verknüpfungen), agenten-zugriff/42 (Ereignisse für Aufrufer des Katalogs)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 27.12.2026: „In der Inbox möchte ich einen Reiter „Eventlog“ und dort in einer tabelle den aktuellen eventstrom von Minimap nachverfolgen können“

**Nutzen:** Der Nutzer sieht unterwegs, was Agenten, Git, Pull Requests und Workflows tun, und versteht, warum ein Agent geweckt wurde.

## Befund

**Belegt** (nur gelesen):

- Der Strom ist da: Jedes Ereignis des Katalogs steht mit Name, Zeit und Kennungen in einem Journal am Rechner, höchstens 7 Tage und 50 MB ([ADR 0027](../../../docs/adr/0027-ereignisse-als-typisierter-strom-mit-journal.md), `docs/ereignisse.md`). Inhalte von Nachrichten oder Dateien stehen nicht darin.
- Das Handy bekommt davon bisher nichts als Liste. Das Journal liest nur vorwärts ab einem Cursor (`EventJournal.since`), nicht „die letzten 100“.
- Lesbare Namen gibt es in beiden Sprachen (`event-names`, genutzt in `event-line.ts`).
- Die Nutzlast kann den Pfad des Ordners und Namen von Branches enthalten.

**Gezählt** im Journal dieses Rechners, 25. bis 27.12.2026: 27.541 Ereignisse. Rund 89 % davon sind nur zwei Arten: „Prüfung eines Tickets geändert“ (13.712) und „Ticket angelegt“ (10.909). Alles andere, etwa Sessions, Git und Pull Requests, sind rund 2.900.

**Folgerung:** Ungefiltert wäre die Tabelle unbrauchbar. Gleichartige Ereignisse müssen zu einer Zeile werden.

## Vorschlag

| Zeit | Ereignis | Worum es geht |
| --- | --- | --- |
| 14:19 | Session · wartet auf dich | Name der Session |
| 14:17 | Pull Request · Prüfungen fertig, bestanden | #372 |
| 14:12 | Ticket · angelegt (38) | Bereich |

Das Neueste steht oben. Ein Tipp auf eine Zeile öffnet das Ziel, wenn es am Handy eine Ansicht dafür gibt. Ein Filter wählt die Gruppen: Sessions, Tickets, Git, Pull Requests, Workflows, Übriges.

## Abnahmekriterien

- [ ] Die Inbox hat die Reiter „Nachrichten“ und „Eventlog“, auf Englisch „Messages“ und „Event log“. Sie öffnet mit den Nachrichten; das Archiv bleibt dort erreichbar.
  - Prüfung: standard · Komponententest
- [ ] Das Eventlog ist eine Tabelle mit Zeit, Ereignis und Gegenstand in Worten statt technischer Namen. Sie passt bei 320 und 390 Pixel ohne seitliches Rollen, und Vorleser erkennen sie als Tabelle.
  - Prüfung: review · Komponententest, Bilder bei beiden Breiten
- [ ] Neue Ereignisse erscheinen von selbst innerhalb weniger Sekunden oben. Wer weiter unten liest, behält seine Stelle und sieht, dass es Neues gibt.
  - Prüfung: standard · Komponententest
- [ ] Beim Öffnen stehen die letzten 100 Zeilen da; Älteres lädt nach, so weit das Journal reicht. Nach einer Unterbrechung fehlt nichts und steht nichts doppelt.
  - Prüfung: critical · Test am Hauptprozess mit Journal, Komponententest
- [ ] Viele gleichartige Ereignisse kurz nacheinander stehen in einer Zeile mit ihrer Zahl. Sie lässt sich aufklappen.
  - Prüfung: standard · Unit-Test mit 1.000 Ticket-Ereignissen in einer Minute
- [ ] Ein Filter wählt Gruppen von Ereignissen; das Gerät merkt sich die Wahl.
  - Prüfung: standard · Komponententest
- [ ] Zu sehen sind nur Ereignisse des gewählten Projekts und solche der App selbst, etwa ein Update.
  - Prüfung: critical · Test am Hauptprozess mit zwei Projekten
- [ ] Der Rechner schickt nur, was das Gerät mit seinen Rechten auch sonst sehen darf. Pfade des Rechners, Zugangsdaten und Ereignisse zu Freigaben der Agenten-API verlassen ihn nicht.
  - Prüfung: critical · Test am Hauptprozess je Recht und Art
- [ ] Das Eventlog ist nur zum Lesen und zählt nicht zur Zahl am Reiter Inbox.
  - Prüfung: standard · Komponententest
- [ ] Solange es nicht offen ist, liest der Rechner das Journal dafür nicht und schickt nichts.
  - Prüfung: standard · Test am Hauptprozess
- [ ] Ohne Ereignisse, ohne Verbindung und bei nicht lesbarem Journal steht der Zustand als Wort da.
  - Prüfung: standard · Komponententest je Fall

## Comments

- 27.12.2026, Feedback: Annahmen: gemeint ist die Inbox am Handy; das Eventlog folgt dem gewählten Projekt wie die übrige Inbox. Für das Journal wurden nur Namen und Zeiten der Ereignisse gezählt, keine Nutzlast gelesen. Warum so viele Ereignisse zu Tickets entstehen, ist nicht untersucht.
- 27.12.2026, Feedback: Der Nutzer hat die Zusammenfassung mit den Annahmen angenommen: Inbox am Handy, gewähltes Projekt und Ereignisse der App selbst.
- 27.12.2026, Projektleitung: Freigegeben, nach 269 und 152 (weniger Wiederholungen bei Ereignissen zu Tickets), mit eigenem Push. Das Zusammenfassen bleibt trotzdem nötig.
