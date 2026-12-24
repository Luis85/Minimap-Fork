# 65: Suche und `ui` ohne Importe aus Bereichen

**What to build:** Die Suche importiert Bausteine des Explorers und des Terminals, und drei Komponenten in `ui/` importieren `git-bar`; offen ist, was davon gemeinsam wird und was in seinen Bereich zieht.

**Type:** task

**Blocked by:** 13, 39

**Status:** needs-info

Plan: [App-Rahmen als reine Hülle](../specs/app-rahmen-als-huelle.md) · ohne Stufe · Entscheidungen 28, 42, 60

**Anforderungen:** A1, A21, A22

**Offen:** Der Plan nennt keine Stufe; Ticket 13 legt den Weg fest.

Nach der Nachzählung: `search` → `explorer/FileGlyph.vue` (3), `terminal/mention` (1); `ui/DiffBody.vue` → `git-bar/diff-fold`, `ui/DiffTable.vue` und `ui/GitDiffNumbers.vue` → `git-bar/review-files`, dazu 2 Importe aus `shared/git/diff-lines`. Mit A22 wird `ui/` Host-API und darf keine Kern-Erweiterung importieren.

## Abnahmekriterien

- [ ] Für `FileGlyph`, `mention` und die drei Diff-Komponenten steht fest, ob sie gemeinsam werden oder in ihren Bereich ziehen; die Entscheidung ist im Plan nummeriert.
  - Prüfung: review · Verweis auf Ticket 13 · manual
- [ ] `components/search` und `components/ui` importieren keinen Bereich.
  - Prüfung: standard · Erlaubnisliste ohne diese Zeilen · test
- [ ] Dateisuche und Diff-Ansichten sehen aus und verhalten sich wie vorher.
  - Prüfung: standard · Bestehende Tests grün · test
- [ ] Gegenüber `main` ist keine `expect(`-Zeile in bestehenden Tests entfernt oder geändert, in Unit-Tests und E2E; erlaubt sind Importpfade und Mocks der Listen.
  - Prüfung: standard · `git diff main -- tests` zeigt keine entfernte oder geänderte `expect(`-Zeile · manual

## Comments

- 2026-12-24, geschnitten mit `slice-tickets` aus dem Plan „App-Rahmen als reine Hülle“.
