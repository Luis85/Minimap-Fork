# 02: Clickdummy des Prüfflusses

**What to build:** Ein Clickdummy zeigt den ganzen Prüffluss in der echten App-Gestaltung: Prüfliste → Ticket mit Abschnitt „Abnahme“ → Diff einer Datei mit Prüfnotiz → Abnehmen oder Zurückgeben, und wird mit fünf Nutzern getestet.

**Type:** prototype

**Blocked by:** 01

**Status:** needs-triage

## Abnahmekriterien

- [ ] Der Clickdummy liegt unter `.scratch/verified-delivery/prototype/prueffluss/` und deckt die vier Stationen ab, je mit leerem, normalem und fehlerhaftem Zustand („Basis unbekannt“, „ohne Beleg“, „veraltet“).
- [ ] Er zeigt zwei Varianten für „wartet auf Prüfung“: am Ticket allein und als eigenes Wort an der Session (REC-0003, BLC-0003).
- [ ] Er zeigt den Diff zweimal: in der App und als Absprung in ein externes Diff-Werkzeug (BLC-0004), falls 01 die Git-Grenze offen lässt.
- [ ] Die Entscheidungsregel für den Test steht vor dem Test im Ticket (etwa: mindestens 4 von 5 finden die eingebaute fehlerhafte Änderung und entscheiden, ohne die App zu verlassen).
- [ ] Fünf Teilnehmende haben dieselben Aufgaben gelöst; Zeit, Fehler und übersehene Änderungen stehen unter `## Comments`.
- [ ] Die Ergebnisse sind in die Tickets der drei Bereiche eingearbeitet.

## Comments
