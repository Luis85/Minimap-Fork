# 02: Clickdummy des Prüfflusses

**What to build:** Ein Clickdummy zeigt den ganzen Prüffluss in der echten App-Gestaltung: Prüfliste → Ticket mit Abschnitt „Abnahme“ → Diff einer Datei mit Prüfnotiz → Abnehmen oder Zurückgeben; seine Abnahme durch den Nutzer gibt den Bau frei, ein Test mit fünf Personen läuft daneben.

**Type:** prototype

**Blocked by:** 01

**Status:** needs-triage

## Abnahmekriterien

- [ ] Der Clickdummy liegt unter `.scratch/verified-delivery/prototype/prueffluss/` und deckt die vier Stationen ab, je mit leerem, normalem und fehlerhaftem Zustand („Basis unbekannt“, „ohne Beleg“, „veraltet“).
- [ ] „Zur Prüfung“ erscheint als Chip an Kachel und Kopf der Session, der Session-Status bleibt bei vier Wörtern (Q5); der Diff steht in der App (Q2).
- [ ] Er zeigt das Urteil einer Review-Session im Abschnitt „Abnahme“ (Q14) und nach dem Zurückgeben nur „Neue Session (Nacharbeit)“ (Q16).
- [ ] Der Nutzer hat den Clickdummy abgenommen; seine Änderungen sind in die Tickets der drei Bereiche eingearbeitet. Das gibt den Bau frei (Q20).
- [ ] Der Test mit fünf Personen ist vorbereitet: Aufgaben, eine absichtlich eingebaute fehlerhafte Änderung und die Regel „mindestens 4 von 5 entscheiden, ohne die App zu verlassen, und finden sie“ (Q8). Er blockiert den Bau nicht; seine Ergebnisse kommen, sobald er lief, unter `## Comments` und als Korrektur in die Tickets.

## Comments
