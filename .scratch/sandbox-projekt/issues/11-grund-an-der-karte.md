---
stage: build
---

# 11: Grund an der Karte „Nicht gelöscht“

**What to build:** Die Karte einer Sandbox, die sich nicht löschen ließ, nennt den Grund aus der Markierung.

**Type:** task

**Status:** ready-for-agent

Anlass: [Retro zu PR #278](../../../docs/retros/pr-claude-sandbox-projekt-9ca4c4-ef5e7c0.md). Die Markierung hält den Grund, `OrphanedSandbox.notDeleted` gibt nur Ja oder Nein weiter.

## Abnahmekriterien

- [ ] Jeder Grund, den die Markierung kennt, steht kurz an der Karte, deutsch und englisch
  - Prüfung: standard · Komponententest je Grund · studio
- [ ] Der Grund kommt als Wert aus einer geschlossenen Menge zur Oberfläche, nicht als Text
  - Prüfung: review · Vertrag und Katalog gelesen · manual
- [ ] Bei schmaler Karte bleibt der Text lesbar
  - Prüfung: standard · Ansicht bei 560 und 700 px · studio

## Comments
