# 43: Hauptchat am Rechner

**What to build:** Der Hauptchat eines Projekts steht am Rechner als eigener Eintrag „Chat“ fest in der Seitenleiste und lässt sich dort auch beginnen.

**Type:** task

**Blocked by:** None

**Status:** needs-info

Plan: [Von der Idee zum Backlog](../specs/idee-bis-pr.md) · Entscheidungen 20

**Anforderungen:** A1

## Abnahmekriterien

- [ ] „Chat“ öffnet den Hauptchat des Projekts; ohne einen steht dort das leere Eingabefeld, und die erste Nachricht beginnt ihn.
  - Prüfung: standard · Komponententest · Clickdummy `#rechner`, `#rechner-neu`
- [ ] In der Liste der Sessions steht er nicht noch einmal.
  - Prüfung: standard · Komponententest · Clickdummy `#rechner`
- [ ] Rechner und Handy führen dasselbe Gespräch, nie zwei nebeneinander.
  - Prüfung: critical · Unit-Test · gleichzeitiger Start

## Comments

- [Clickdummy](../prototype/hauptchat/README.md), wartet auf die Durchsicht des Nutzers.
