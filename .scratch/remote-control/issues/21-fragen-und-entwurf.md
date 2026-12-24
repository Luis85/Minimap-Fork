---
stage: build
---

# 21: Eine Frage nach der anderen, mit wachsendem Entwurf

**What to build:** Der Agent stellt im Gespräch je eine Frage mit Empfehlung. Die Antwort ist eine Auswahl, eigener Text oder beides; daneben wächst der Entwurf mit Ergebnis, Entscheidungen, offenen Fragen und Tickets.

**Type:** task

**Blocked by:** 20

**Status:** ready-for-agent

Plan: [Von der Idee zum Backlog](../specs/idee-bis-pr.md) · Entscheidungen 4, 6, 10

**Anforderungen:** A2

## Abnahmekriterien

- [ ] Eine Frage zeigt ihre Antworten, die Empfehlung ist benannt, aber nicht vorausgewählt; ohne Auswahl und Text ist „Antworten“ gesperrt.
  - Prüfung: standard · Komponententest · studio
- [ ] Auswahl und Text kommen zusammen beim Agenten an, bei Claude und bei Codex.
  - Prüfung: critical · Test der Anbieteradapter · manual
- [ ] Jede neue Frage steht nach dem Laden ganz oder mit ihrem Anfang im Bild und wird vorgelesen.
  - Prüfung: standard · Komponententest · studio
- [ ] Der Entwurf wird aus Plan und Tickets im Worktree gelesen, nummeriert die Entscheidungen und lässt leere Abschnitte weg.
  - Prüfung: standard · Unit-Test des Lesens, auch mit ungültigen Dateien · studio
- [ ] Ohne offene Frage und mit Tickets steht „Entwurf vollständig“ da.
  - Prüfung: standard · Unit-Test · studio

## Comments

- Entwurf: [Clickdummy](../prototype/ausbau/README.md)
- Gebaut. Bei Codex zeigt Minimap Fragen mit Auswahl, sobald Codex sie stellt (`item/tool/requestUserInput`). In seiner Vorgabe tut es das nur im Planmodus; sonst steht die Frage im Text, die Antwort ist die nächste Nachricht, und die Liste nennt die erste offene Frage aus dem Entwurf. Die Einstellung von Codex ändert Minimap nicht.
