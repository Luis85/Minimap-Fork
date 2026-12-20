# 06: Sandbox-Projekte nach einem Absturz aufräumen

**What to build:** Beim Start findet Minimap Sandboxes, die keine laufende Instanz hält, löscht unveränderte still und zeigt geänderte als „Verwaist“ auf der Startseite.

**Type:** task

**Blocked by:** 02, 04, 05

**Status:** needs-triage

## Abnahmekriterien

- [ ] Beim Start liest Minimap den Sandbox-Ordner des eigenen Profils; eine Sandbox gilt als verwaist, wenn keine laufende Instanz sie hält (Sperre je Instanz, nicht nur die Prozessnummer)
  - Prüfung: critical · Test: zweite Instanz eines anderen Profils fasst die Sandboxes des ersten nicht an · manual
- [ ] Unveränderte Verwaiste und Reste `.loeschen-<id>` löscht Minimap still, nach den Regeln aus 04 (kein Verfolgen von Verknüpfungen)
  - Prüfung: standard · Unit-Test mit Fake-Dateisystem · manual
- [ ] Geänderte stehen zuerst in „Zuletzt geöffnet“ mit „Verwaist“ (Farbe und Wort von „braucht dich“), „Behalten …“ und „Löschen“; „Löschen“ fragt mit Name, Änderungen und Worktrees
  - Prüfung: review · Komponententest; Screenshot wie Clickdummy-Zustand `verwaist` · studio
- [ ] Eine Sandbox, in der beim Beenden eine Session außerhalb lief, heißt „Nicht gelöscht“; „Löschen“ ist aus, solange dort ein fremder Prozess schreibt
  - Prüfung: critical · Test mit fremder Session · manual

## Comments
