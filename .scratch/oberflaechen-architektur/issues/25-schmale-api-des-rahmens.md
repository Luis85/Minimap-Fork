# 25: Die schmale API des Rahmens statt des Stores `view`

**What to build:** Ansichten lesen den Zustand des Rahmens und wünschen Navigation über eine schmale API; neue Dateien außerhalb des Rahmens importieren keinen Rahmen-Store mehr.

**Type:** task

**Blocked by:** 02, 18, 22

**Status:** ready-for-agent

Plan: [App-Rahmen als reine Hülle](../specs/app-rahmen-als-huelle.md) · Stufe 1 · Entscheidungen 17, 31, 53

**Anforderungen:** A17, A21

## Abnahmekriterien

- [ ] Eine API des Rahmens bietet Lesen (was gezeigt wird) und `navigate`; sie gibt keinen Zugriff auf Fokus, Esc, Verlauf oder Tabs.
  - Prüfung: standard · Exporte der API gegen A17 abgeglichen; Unit-Tests · test
- [ ] Die Sperre ist scharf: Der Test aus Ticket 18 scheitert, wenn eine Datei, die nicht auf der Liste steht, einen Rahmen-Store importiert.
  - Prüfung: standard · Probe-Import in einem Wegwerf-Commit ist rot · test
- [ ] Mindestens eine bestehende Datei eines Bereichs ist auf die API umgestellt und von der Liste gestrichen; das Rezept für den Umstieg steht in `docs/howto/`.
  - Prüfung: standard · Diff der Liste zeigt die Streichung · manual
- [ ] Gegenüber `main` ist keine `expect(`-Zeile in bestehenden Tests entfernt oder geändert, in Unit-Tests und E2E; erlaubt sind Importpfade und Mocks der Listen.
  - Prüfung: standard · `git diff main -- tests` zeigt keine entfernte oder geänderte `expect(`-Zeile · manual

## Comments

- 2026-12-24, geschnitten mit `slice-tickets` aus dem Plan „App-Rahmen als reine Hülle“.
