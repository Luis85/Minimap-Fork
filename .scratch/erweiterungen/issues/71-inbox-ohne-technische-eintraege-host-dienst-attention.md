# 71: inbox ohne technische Einträge, Host-Dienst `attention`

**What to build:** `inbox` bezieht App-Dateien, Dateien, Wächter, Fenster, Protokoll und Plattform über Host-Dienste. Für Systemhinweis und Tray kommt der Dienst `attention` dazu, den nur Kern-Erweiterungen bekommen.

**Type:** task

**Blocked by:** 65, 66, 67, agenten-zugriff/48, workflow-board/71

**Status:** needs-info — wartet auf die zweite Prüfung des Entwurfs

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 10 · Entscheidungen 86, 137, 138, 161

**Anforderungen:** A10

Einträge, die dieses Ticket entfernt (9 von 122 in `tests/lint/core-glieder-erlaubt.ts`): `inbox`: `appFiles`, `files`, `watcher`, `log`, `platform`, `registry`, `scopes`, `tray`, `ports.systemNotice`. Ziel je Eintrag: [Tabelle der Einordnung](../../architecture/research/einordnung/e-host-dienste.md). Belege: `src/main/ipc/plugins/inbox/turn-context.ts:38` (Vorlagen), `src/main/ipc/plugins/inbox/autopilot.ts:75` (`folderAt`).

**Wartet auf die zweite Prüfung des Entwurfs:** erster [Bericht](../../architecture/research/einordnung/k-pruefung-host-dienste.md), Befunde 1 bis 14. Die Kriterien folgen dem überarbeiteten Entwurf; gebaut wird erst nach der zweiten Prüfung.

## Abnahmekriterien

- [ ] `attention` zeigt einen Systemhinweis (`notice`), lässt den Tray neu zeichnen (`tray`) und meldet Wartendes an Titel und Dock (`show`). Der Abschnitt im Tray bleibt der Beitrag `tray` der Erweiterung.
  - Prüfung: standard · Test mit dem Fake des Ports · manual
- [ ] Die Session-Vorlagen liest `inbox` über die Operation des Boards (`workflow.templates`, workflow-board/71) statt über `appFiles.file()` und `src/main/workflow`; eine Wurzel in den App-Daten gibt es nicht. Ob der Arbeitsordner einer Session noch ein Worktree der Umgebung ist und ob es ihn noch gibt, prüfen `files.worktree` und `files.kind` statt `folderAt`. `.minimap/chats` je Stamm beobachtet `files.watch`.
  - Prüfung: standard · Bestehende Tests der Inbox laufen gegen die Dienste; Test: Vorlage im Nutzerdatenordner erscheint im Turn · manual
- [ ] Die 9 Einträge aus dem Hinweis stehen nicht mehr in `tests/lint/core-glieder-erlaubt.ts`; kein neuer kommt dazu.
  - Prüfung: standard · Regeltest `tests/lint/core-glieder.test.ts` läuft mit der kürzeren Liste · manual
- [ ] Die Probe „Entfernen“ läuft für `inbox`.
  - Prüfung: standard · `npm run probe:remove -- <id>` je Erweiterung · manual
- [ ] Das Verhalten im Fenster ist unverändert.
  - Prüfung: standard · `node tests/e2e/run.mjs --affected` · manual

## Comments
