# 04: Git-Aktionen ausführen

**What to build:** Der Port `GitCli` bekommt die Befehle aus dem ADR; Befehle mit möglicher Abfrage laufen sichtbar in node-pty, und Aktionen, die Dateien ändern, fragen vorher nach, wenn Sessions im Ordner arbeiten.

**Type:** task

**Blocked by:** 02

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] `GitCli` bietet die Befehle aus ADR 0022 als benannte Befehle; das Lesen der Ausgaben liegt als reine Funktionen in `src/shared/git/` mit Aufzeichnungen unter `fixtures/git/`.
- [ ] Fetch, Pull und Push laufen in node-pty; fragt Git etwas, klappt unter der Aktion ein Terminal auf (I6). Ohne Abfrage bleibt es zu.
- [ ] Jede Aktion liefert ein Ergebnis mit `reason` aus einer geschlossenen Menge, kein geworfener Fehler; die Leiste zeigt den Grund als Wort.
- [ ] Branch wechseln, Pull, Verwerfen und Stash fragen vorher nach, wenn Sessions im Hauptordner arbeiten, und nennen sie (I4); Vormerken, Commit, Fetch und Push fragen nicht.
- [ ] Es läuft höchstens eine schreibende Aktion je Ordner zugleich; der Zustand der Leiste wird danach sofort neu gelesen.

Entscheidungen in [`../spec.md`](../spec.md).

## Comments
