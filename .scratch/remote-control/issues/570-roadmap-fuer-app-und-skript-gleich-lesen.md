# 570: Die Roadmap mit ihrem Fortschritt lesen, für App und Skript gleich

**What to build:** Der Hauptprozess liefert die Roadmap eines Projekts mit dem Fortschritt jedes Vorhabens, und `npm run ueberblick` rechnet mit demselben Code. Noch ohne Ansicht.

**Type:** task

**Status:** ready-for-agent

Teil von 569 (Ansicht am Handy; Vorrang des Nutzers vom 1. Januar 2027). Verwandt: projektkarte/13, geteilte-domaene/15.

Heute liest und rechnet allein das Skript: `scripts/ueberblick/dokumente.ts` (Format von `docs/ueberblick/roadmap.md`), `stand.ts` (Auswertung), `lesen.ts` (Dateien, Git, GitHub). Die App kann davon nichts nutzen.

## Grenzen

- Nur lesen. Umordnen und Entscheiden kommen später.
- Das Format von `roadmap.md` bekommt zwei freiwillige Felder je Vorhaben (Product Manager, 2. Januar 2027): **Wartet auf:** mit einem Satz und **Release:** mit der Version, etwa 0.1.0. Fehlt eines, ist es „nicht angegeben“; erraten wird nichts. Vorhandene Dateien bleiben gültig.
- Nennt ein Vorhaben ein Release, kommt sein Fortschritt aus dem Umfang in `.scratch/releases/plan/<version>.md`, also aus den Tickets, die dazugehören.
- Der Fortschritt zählt heute alle Tickets der genannten Bereiche, auch alte. „Mehrere Factories“ gälte so mit 69 von 131 als halb gebaut, obwohl es gerade beginnt. Die Antwort nennt darum die Zahlen und woraus sie stammen; einen Anteil zeigt die Ansicht vorerst nur beim Release.
- Merges und offene Pull Requests sind eine Zugabe: Ohne GitHub oder ohne Git zählen die Tickets, und die Antwort sagt, was fehlt.
- Der Hauptprozess liest das Board über den vorhandenen Weg, nicht ein zweites Mal.

## Ablage (Solution Architekt, 2. Januar 2027)

- Format und reine Auswertung in `src/shared/roadmap/` mit `parser.ts` und `progress.ts`, gemeinsam für Skript und App.
- Operation `roadmap.read`, Stufe „Sehen“, in der Umgebung des Aufrufers, ohne Schreibwirkung.
- Der Handler im Hauptprozess nutzt die vorhandene Sicht auf das Board und den Datei-Port. Git und GitHub sind optional; eine zweite Inventur der Tickets gibt es nicht.
- Der Umfang eines Release geht der Zählung der Bereiche vor. Zahlen kommen mit ihrer Herkunft und den fehlenden Quellen.

## Abnahmekriterien

- [ ] Format und Auswertung liegen als reine Funktionen in `src/shared`; das Skript nutzt sie, und seine Ausgabe (`--json` und Text) ist für dieses Repository vorher und nachher gleich.
  - Prüfung: critical · Unit-Test und Vergleich beider Ausgaben im Ticket
- [ ] Eine Operation im Katalog, Stufe „Sehen“, liefert die Abschnitte „Jetzt“, „Danach“, „Später“ und „Nicht“ in ihrer Folge, je Vorhaben Titel, Warum, Fertig wenn, entschieden mit Datum und Person oder Vorschlag, „wartet auf“, das Release und den Fortschritt. Über Fenster, Handy und CLI gleich.
  - Prüfung: critical · Vertragstest je Aufrufer
- [ ] Die Zahlen der Operation und des Skripts stimmen für dieselben Dateien überein.
  - Prüfung: critical · Test über beide Wege
- [ ] Ohne Datei, mit unlesbarer Datei und mit einem einzelnen fehlerhaften Vorhaben kommt je eine eigene, geschlossene Antwort; die übrigen Vorhaben bleiben lesbar. Nichts wird geschrieben.
  - Prüfung: critical · Unit-Test je Fall
- [ ] Es geht ohne GitHub und in einem Ordner ohne Git-Repository.
  - Prüfung: critical · Test am Hauptprozess
- [ ] Mit 75 Bereichen und 2.400 Tickets blockiert das Lesen den Hauptprozess nicht länger als 50 ms am Stück.
  - Prüfung: standard · Messung mit erzeugtem Projekt

## Comments

- 2027-01-02, angelegt von der Inbox der Factories auf Anregung des Orchestrators, damit der lesende Teil vor dem Clickdummy gebaut werden kann.
- 2027-01-02: Hinweise von UX aus dem Clickdummy (`arbeit/ux-zielbild-session`, `4785ab711f`) eingearbeitet.
