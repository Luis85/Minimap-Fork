---
stage: build
---

# 06: Sandbox-Projekte nach einem Absturz aufräumen

**What to build:** Beim Start findet Minimap Sandboxes, die keine laufende Instanz hält, löscht unveränderte still und zeigt geänderte als „Verwaist“ und verweigerte als „Nicht gelöscht“ auf der Startseite.

Plan: [Entscheidungen](../specs/sandbox-projekt.md) 11, 12, 14, 19, 25; Clickdummy-Zustände `verwaist`, `loeschen`; [ADR 0045](../../../docs/adr/0045-sandbox-projekte-im-eigenen-ordner.md).

**Type:** task

**Blocked by:** 03, 04, 05

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Beim Start liest Minimap den Sandbox-Ordner des eigenen Profils; eine Sandbox gilt als nicht gehalten, wenn keine laufende Instanz ihre Sperre hält (Sperre je Instanz, nicht nur die Prozessnummer)
  - Prüfung: critical · Test: eine zweite Instanz eines anderen Profils fasst die Sandboxes des ersten nicht an; eine Sperre einer laufenden Instanz bleibt respektiert · manual
- [ ] Unveränderte, nicht gehaltene Sandboxes und Reste `.loeschen-<id>` löscht Minimap still über den Baustein aus 04
  - Prüfung: standard · Unit-Test mit Fake-Dateisystem · manual
- [ ] Geänderte stehen zuerst in „Zuletzt geöffnet“ mit „Verwaist“ (Farbe und Wort von „braucht dich“), „Behalten …“ (05) und „Löschen“; „Löschen“ fragt mit Name, Änderungen und Worktrees
  - Prüfung: review · Komponententest; Screenshot wie Clickdummy-Zustand `verwaist` · studio
- [ ] Trägt die Markierung `notDeleted` (aus 04), heißt die Karte „Nicht gelöscht“; „Löschen“ ist aus, solange ein fremder Schreiber darin läuft
  - Prüfung: critical · Test mit Fake eines fremden Prozesses · manual

## Comments

- 2026-12-20: Übergabe an den Autopilot.
- 2026-12-22: Gebaut in Welle 4 (d5a297e7e bis 57f8502e4), Prüfung am Ende. Offen bis dahin: echter Absturz mit laufender Session, „Behalten …“ mit dem echten Ordnerdialog, die Karte unter 560 px.
