# 02: Diff einer Datei am Port lesen

**What to build:** Der Port `GitCli` liefert den Diff einer Datei seit der Abzweigung und den ihrer offenen Änderungen; der vorhandene Leser der Git-Leiste liefert die Hunks mit Zeilennummern.

**Type:** task

**Blocked by:** 01

**Status:** needs-triage

## Abnahmekriterien

- [ ] Der Vergleich nutzt `diffLinesOf`, `DiffView` und `MAX_PATCH_BYTES` aus `src/shared/git/diff-lines.ts` wie die Git-Leiste (Q21). Ein abgeschnittener Patch gilt beim Prüfen als „Zu groß“.

- [ ] Befehle mit Namen am Port, wie im ADR aus 01: committet `diff --no-color --no-ext-diff --no-textconv -M <basis>...<branch> -- <datei>` im Hauptordner, offen `diff --no-color --no-ext-diff --no-textconv HEAD -- <datei>` im Ordner des Worktrees; eine nicht verfolgte Datei kommt als ganz neu, ohne `git`.
- [ ] Ergebnis als Hunks (alte und neue Zeilennummer, Art je Zeile) oder ein Grund aus einer geschlossenen Menge: `too-large` (Grenze im Leser, Vorschlag 5 000 Zeilen oder 1 MB), `binary`, `unreadable`, `unknown-worktree`, `unknown-base`.
- [ ] Namen von Branch, Basis und Pfad, die Git als Option lesen könnte, starten kein `git` (`src/shared/git/ref-name.ts`).
- [ ] Gelesen wird nur auf Anfrage der Ansicht, nie in einem eigenen Abstand.
- [ ] Aufzeichnungen in `fixtures/git/diff-lines.json` erweitern (Umbenennung, gelöscht, neu, binär, CRLF, kein Zeilenende am Schluss); Unit-Tests für Leser, Adapter und Route; Vertrag mit Valibot.

## Comments
