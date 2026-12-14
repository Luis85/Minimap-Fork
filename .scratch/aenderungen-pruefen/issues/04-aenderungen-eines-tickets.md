# 04: Änderungen eines Tickets öffnen

**What to build:** Aus den Ticket-Details öffnet „Änderungen“ die Liste der geänderten und offenen Dateien des Worktrees, in dem das Ticket umgesetzt wurde, und von dort die Diff-Ansicht.

**Type:** task

**Blocked by:** 03

**Status:** needs-triage

## Abnahmekriterien

- [ ] Das Ticket findet seinen Worktree über die bestehende Verknüpfung von Ticket, Session und Worktree; hat es mehrere, wählt der Nutzer, der neueste steht oben.
- [ ] Nur Tickets mit Worktree (Q11): ohne Worktree oder ohne bekannte Basis zeigt die Ansicht „Kein Worktree“ bzw. „Basis unbekannt“ und keine Liste, die vollständig wirkt.
- [ ] Dieselbe Zusammenfassung („12 Dateien, +340 −88“) wie im Abschnitt „Abnahme“ (`verified-delivery/04`), aus derselben reinen Funktion.
- [ ] Unit-Tests für die Zuordnung Ticket → Worktree und die Komponente.

## Comments
