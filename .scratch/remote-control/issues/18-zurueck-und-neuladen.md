---
stage: build
---

# 18: Zurück-Geste und Neuladen behalten die Stelle

**What to build:** Die Zurück-Geste des Handys geht in der Handyseite eine Ansicht zurück, und nach dem Neuladen steht dieselbe Ansicht mit dem angefangenen Text wieder da.

**Type:** task

**Blocked by:** None

**Status:** ready-for-agent

Plan: [Von der Idee zum Backlog](../specs/idee-bis-pr.md) · Entscheidungen 5, 10

**Anforderungen:** A1

## Abnahmekriterien

- [ ] Zurück im Browser führt von einer geöffneten Session, Idee oder einem Pull Request zu ihrer Herkunft, erst dann aus der Seite.
  - Prüfung: standard · Komponententest mit `popstate` · studio
- [ ] Nach dem Neuladen stehen Ansicht und nicht gesendete Texte wieder da; nach „Trennen“ sind sie weg.
  - Prüfung: standard · Komponententest · studio
- [ ] Die Reiter eines Pull Requests sind mit ihrem Inhalt verknüpft (`aria-controls`).
  - Prüfung: review · Komponententest · studio

## Comments

- Entwurf: [Clickdummy](../prototype/ausbau/README.md)
- Gebaut am 24.12.2026 in PR #372; Kriterien werden nach dem CI-Lauf abgehakt. Belege: `Place.test.ts`.
