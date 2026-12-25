---
stage: build
---

# 31: Das Backlog vom Handy sofort mit GitHub abgleichen

**What to build:** Ein Knopf im Backlog holt den Stand von GitHub sofort, statt auf den Abgleich im Hintergrund zu warten.

**Type:** task

**Blocked by:** None

**Status:** ready-for-agent

Plan: [Von der Idee zum Backlog](../specs/idee-bis-pr.md) · Entscheidung 25

**Anforderungen:** A5

## Abnahmekriterien

- [ ] „GitHub abgleichen“ holt den Stand aller offenen Projekte sofort; danach stehen neue Pull Requests und das neue Alter da, oder der Grund, warum es nicht ging.
  - Prüfung: standard · Unit- und Komponententest · studio
- [ ] Doppeltes Antippen und ein laufender Abgleich fragen GitHub nicht zweimal.
  - Prüfung: standard · Unit-Test · studio
- [ ] Ohne Repository auf GitHub fehlt der Knopf.
  - Prüfung: standard · Komponententest · studio

## Comments

- Gebaut in PR #372.
