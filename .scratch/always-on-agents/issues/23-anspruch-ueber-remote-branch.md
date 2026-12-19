# 23: Anspruch über den Remote-Branch

**What to build:** Ein Ticket, dessen Branch `minimap/<feature>/<nn-slug>` auf dem Remote liegt, ohne lokalen Worktree und nicht gemergt, gilt als *auf anderem Rechner* und wird nicht abgeholt.

**Type:** task

**Blocked by:** 22

**Status:** needs-triage

Plan: [specs/rechneruebergreifend.md](../specs/rechneruebergreifend.md), Q94, Q98, Q108; ADR 0029.

## Offene Entscheidung

Nach dem Aufgeben eines Tickets (Q37, Worktree entfernt) bleibt sein Remote-Branch; ohne Regel steht das Ticket danach auf jedem Rechner dauerhaft *auf anderem Rechner*.

## Abnahmekriterien

- [ ] Remote-Branches des Autopilots werden nach dem Holen aus `refs/remotes/` gelesen und Tickets zugeordnet; fremd nur ohne lokalen Worktree und nicht in den ausgecheckten Branch gemergt; „gemergt“ nach der Prüfung aus ADR 0016, auch nach Squash-Merge.
  - Prüfung: review · Unit-Tests der Regel, Integrationstest mit zwei Klonen · manual
- [ ] Die Warteschlange führt solche Tickets als *auf anderem Rechner* mit Branch; nie *hängengeblieben*, nie abholbar, kein „Erneut starten“.
  - Prüfung: standard · Unit-Tests · manual
- [ ] Der PR-Link kommt, wenn GitHub verbunden ist, aus der vorhandenen GitHub-Anbindung; ohne sie nur der Branch.
  - Prüfung: standard · Unit-Test mit und ohne Anbindung · manual
- [ ] Die Board-Karte des Tickets zeigt das Wort *auf anderem Rechner*.
  - Prüfung: standard · Komponententest · studio

## Comments
