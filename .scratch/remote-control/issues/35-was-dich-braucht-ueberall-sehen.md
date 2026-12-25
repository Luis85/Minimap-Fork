---
stage: build
---

# 35: Was dich braucht, von überall sehen

**What to build:** Man sieht von jeder Ansicht aus, wo etwas wartet und was, und kommt nach der Antwort gleich zum Nächsten.

**Type:** task

**Blocked by:** None

**Status:** ready-for-agent

Plan: [Von der Idee zum Backlog](../specs/idee-bis-pr.md) · Entscheidungen 31, 32, 33

**Anforderungen:** A4

## Abnahmekriterien

- [ ] Am Reiter Backlog steht die Zahl der Pull Requests, die auf eine Antwort warten, auch ohne ihn zu öffnen; dafür gleicht der Rechner höchstens alle fünf Minuten ab.
  - Prüfung: standard · Unit- und Komponententest · studio
- [ ] Die Zahlen an den Reitern stimmen auch über einer geöffneten Session und nach dem Neuladen dort.
  - Prüfung: standard · Komponententest · studio
- [ ] Die Zeile einer wartenden Session nennt Frage, Befehl oder Datei; ein Gerät ohne das Recht für Freigaben erfährt davon nichts.
  - Prüfung: standard · Komponententest und Test am Server · studio
- [ ] Nach einer Antwort führt „Nächste“ zur nächsten wartenden Session.
  - Prüfung: standard · Komponententest · studio
- [ ] Eine Session nennt ihren offenen Pull Request in der Liste und im Kopf; „Zurück“ führt von dort wieder in die Session.
  - Prüfung: standard · Unit- und Komponententest · studio

## Comments

- Gebaut in PR #372.
