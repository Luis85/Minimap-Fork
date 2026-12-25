---
stage: build
---

# 37: Ein Projekt, dieselben Wörter, ein Weg zurück

**What to build:** Projektwahl, Überschriften und „Zurück“ verhalten sich auf allen Reitern gleich.

**Type:** task

**Blocked by:** None

**Status:** ready-for-agent

Plan: [Von der Idee zum Backlog](../specs/idee-bis-pr.md) · Entscheidungen 35, 36

**Anforderungen:** A4

## Abnahmekriterien

- [ ] Das gewählte Projekt gilt für Sessions und Backlog und ist in „Neue Session“ vorgewählt.
  - Prüfung: standard · Komponententest · studio
- [ ] „Zurück“ führt aus jedem Reiter erst zum Chat.
  - Prüfung: standard · Komponententest · studio
- [ ] Filter und Abgleich stehen im Backlog in einer Zeile; ein Projekt steht darunter nur, wenn sein Abgleich hakt.
  - Prüfung: standard · Komponententest und Bilder bei 320 und 390 px · studio
- [ ] Antwortet der Rechner nicht und gibt es keinen früheren Stand, steht „Nicht geladen“ da.
  - Prüfung: standard · Komponententest · studio

## Comments

- Gebaut in PR #372.
