# 73: Host-Dienst `pty` für Git; `bindGit` und `openMonitor` werden eigene Ports

**What to build:** Git startet seine sichtbaren Läufe weiter selbst, über den Dienst `pty` (E139). Die zwei Zugänge an `core` vorbei werden eigene Ports: Git bekommt `GitCli` und `GitFiles` nicht mehr als Argument, der Systemmonitor seinen Zugang zur Diagnose nicht mehr als Closure (E140).

**Type:** task

**Blocked by:** 57

**Status:** needs-info — wartet auf die zweite Prüfung des Entwurfs

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 10 · Entscheidungen 86, 137, 139, 140

**Anforderungen:** A10

Einträge, die dieses Ticket entfernt (1 von 122 in `tests/lint/core-glieder-erlaubt.ts`): `git`: `pty`. Ziel je Eintrag: [Tabelle der Einordnung](../../architecture/research/einordnung/e-host-dienste.md). Berührt kern-und-ports/02 und 06 (ändern `GitFiles`) und 08 (Schnitt des Ordners `git`).

**Wartet auf die zweite Prüfung des Entwurfs:** erster [Bericht](../../architecture/research/einordnung/k-pruefung-host-dienste.md), Befunde 1 bis 14. Die Kriterien folgen dem überarbeiteten Entwurf; gebaut wird erst nach der zweiten Prüfung.

## Abnahmekriterien

- [ ] `pty.spawn` startet ein Programm im PTY und führt Ein- und Ausgabe; den Dienst bekommen nur Kern-Erweiterungen (E137).
  - Prüfung: critical · Typtest; Test mit dem Fake des PTY: Start, Eingabe, Ende · manual
- [ ] Der Haupt-Teil von Git bekommt `gitCli` und `gitFiles` an `context.ports` (57) statt `bindGit(internals)`; der Zusammenbau (`git-assembly.ts`, `app/phases/work.ts`) reicht kein `GitInternals` mehr.
  - Prüfung: standard · Typecheck; Suche nach `bindGit` ohne Treffer · manual
- [ ] Der Haupt-Teil des Systemmonitors bekommt seinen Zugang zur Diagnose als eigenen Port an `context.ports` statt als `traces.openMonitor`.
  - Prüfung: standard · Typecheck; Test des Monitors mit dem Fake des Ports · manual
- [ ] Der Eintrag aus dem Hinweis steht nicht mehr in `tests/lint/core-glieder-erlaubt.ts`; kein neuer kommt dazu.
  - Prüfung: standard · Regeltest `tests/lint/core-glieder.test.ts` läuft mit der kürzeren Liste · manual
- [ ] Die Probe „Entfernen“ läuft für `git`, `system-monitor`.
  - Prüfung: standard · `npm run probe:remove -- <id>` je Erweiterung · manual
- [ ] Das Verhalten im Fenster ist unverändert.
  - Prüfung: standard · `node tests/e2e/run.mjs --affected` · manual

## Comments
