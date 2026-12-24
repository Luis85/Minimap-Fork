# 67: `files` in Worktrees: studio-assistants und pull-requests ohne technische Einträge

**What to build:** Der Dienst `files` erreicht auch die Worktrees der Umgebung als Wurzeln, die der Host ausstellt. Zwei Erweiterungen, die in Worktrees lesen und schreiben, verlieren damit ihre technischen Einträge.

**Type:** task

**Blocked by:** 57

**Status:** needs-info — wartet auf die zweite Prüfung des Entwurfs

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 10 · Entscheidungen 86, 137, 138, 163

**Anforderungen:** A10

Einträge, die dieses Ticket entfernt (4 von 122 in `tests/lint/core-glieder-erlaubt.ts`): `studio-assistants`: `files`, `registry`; `pull-requests`: `files`, `registry`. Ziel je Eintrag: [Tabelle der Einordnung](../../architecture/research/einordnung/e-host-dienste.md). Berührt kern-und-ports/09: `writeText` fällt dort mit `update` zusammen.

**Wartet auf die zweite Prüfung des Entwurfs:** erster [Bericht](../../architecture/research/einordnung/k-pruefung-host-dienste.md), Befunde 1 bis 14. Die Kriterien folgen dem überarbeiteten Entwurf; gebaut wird erst nach der zweiten Prüfung.

## Abnahmekriterien

- [ ] Der Host stellt je Worktree der Umgebung eine Wurzel aus (`files.worktree`) und prüft sie bei jedem Aufruf gegen die Liste der Worktrees; ein Ordner, der kein Worktree der Umgebung ist oder keiner mehr ist, wird abgewiesen (E138). Ein gespeicherter Pfad wird nur über diese Prüfung wieder Wurzel.
  - Prüfung: critical · Test mit zwei Umgebungen, einem fremden Ordner und einem entfernten Worktree · manual
- [ ] `files` deckt die übrigen Methoden aus Abschnitt 3 der Einordnung, die beide Erweiterungen rufen (anlegen, entfernen, Namen der Kinder, Verweis prüfen, Hash); Schreiben geht weiter über `update` mit `expect`.
  - Prüfung: standard · Konformitätstest des Dienstes gegen den Fake von `EnvironmentFiles` · manual
- [ ] Die 4 Einträge aus dem Hinweis stehen nicht mehr in `tests/lint/core-glieder-erlaubt.ts`; kein neuer kommt dazu.
  - Prüfung: standard · Regeltest `tests/lint/core-glieder.test.ts` läuft mit der kürzeren Liste · manual
- [ ] Die Probe „Entfernen“ läuft für `studio-assistants`, `pull-requests`.
  - Prüfung: standard · `npm run probe:remove -- <id>` je Erweiterung · manual
- [ ] Das Verhalten im Fenster ist unverändert.
  - Prüfung: standard · `node tests/e2e/run.mjs --affected` · manual

## Comments
