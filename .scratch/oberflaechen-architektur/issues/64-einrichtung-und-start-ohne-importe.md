# 64: Einrichtung und Start ohne Importe aus Bereichen

**What to build:** Einrichtung und Startseite gehören zum Rahmen und importieren heute Sessions, Board und Sandbox; offen ist, wie sie das Nötige bekommen.

**Type:** task

**Blocked by:** 13, 39

**Status:** needs-info

Plan: [App-Rahmen als reine Hülle](../specs/app-rahmen-als-huelle.md) · ohne Stufe · Entscheidungen 9, 60

**Anforderungen:** A1, A21

**Offen:** Der Plan nennt keine Stufe und keine Art von Beitrag; Ticket 13 legt den Weg fest.

Nach der Nachzählung: `setup` → `sessions/ProviderSegment.vue`, `workflow/StartSessionToggle.vue`, `workflow/WorkflowDialog.vue`, `sessions/new-session-form`, Store `workflow-board`; `start` → `sessions/status` (2), dazu 10 Importe aus `shared/sandbox` und `shared/session`.

## Abnahmekriterien

- [ ] Der Weg je Import steht fest (Beitrag, gemeinsames Modul oder Umzug) und ist als Entscheidung im Plan nummeriert.
  - Prüfung: review · Verweis auf Ticket 13 · manual
- [ ] `components/setup` und `components/start` importieren keinen Bereich.
  - Prüfung: standard · Erlaubnisliste ohne diese Zeilen · test
- [ ] Einrichtung und Startseite verhalten sich wie vorher, auch ohne geöffnete Umgebung.
  - Prüfung: standard · Bestehende Tests grün; E2E `--affected` · test
- [ ] Gegenüber `main` ist keine `expect(`-Zeile in bestehenden Tests entfernt oder geändert, in Unit-Tests und E2E; erlaubt sind Importpfade und Mocks der Listen.
  - Prüfung: standard · `git diff main -- tests` zeigt keine entfernte oder geänderte `expect(`-Zeile · manual

## Comments

- 2026-12-24, geschnitten mit `slice-tickets` aus dem Plan „App-Rahmen als reine Hülle“.
