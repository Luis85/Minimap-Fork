---
stage: build
---

# 20: Eine Idee beginnt ein Gespräch im eigenen Worktree

**What to build:** Die Handyseite öffnet mit „Was soll entstehen?“. Aus einem Satz und einem Projekt entsteht ein Branch mit eigenem Worktree und ein Gespräch darin.

**Type:** task

**Blocked by:** 17

**Status:** ready-for-agent

Plan: [Von der Idee zum Backlog](../specs/idee-bis-pr.md) · Entscheidungen 2, 4, 5, 10, 11

**Anforderungen:** A1

## Abnahmekriterien

- [ ] Der Reiter Idee ist die Startseite und listet Ideen, bis sie übergeben sind, mit Status als Wort und offener Frage.
  - Prüfung: standard · Komponententest · studio
- [ ] Absenden legt einen neuen Branch und Worktree vom Hauptbranch des gewählten Projekts an; der Hauptordner bleibt unverändert.
  - Prüfung: critical · Test am Hauptprozess mit echtem Git-Repository · manual
- [ ] In diesem Gespräch schreibt der Agent nur im Worktree ohne Rückfrage; Pfade außerhalb, auch über Verweise, und Befehle fragen.
  - Prüfung: critical · Test der Regel mit Pfaden außerhalb und Symlinks · manual
- [ ] Der Ablauf funktioniert in einem Projekt ohne Skills von Minimap.
  - Prüfung: standard · Test mit leerem Repository · manual
- [ ] Ohne das Recht „Sessions starten“ lehnt der Rechner ab; das Handy zeigt den Weg zu den Rechten.
  - Prüfung: critical · Test am Hauptprozess · manual
- [ ] Scheitert das Anlegen, bleibt der Text stehen und der Grund steht da.
  - Prüfung: standard · Komponententest · studio

## Comments

- Entwurf: [Clickdummy](../prototype/ausbau/README.md)
- Gebaut. Strenger als das Kriterium zum Schreiben: Pfade außerhalb des Worktrees lehnen die Anbieter schon ab, statt zu fragen; Einstellungen von Git und Agenten (`.git`, `.claude`, `.codex`, `.mcp.json`) gelten nie als erlaubt.
- Die Angabe zur Idee steht am gespeicherten Chat (`idea`). Eine ältere Fassung von Minimap liest einen solchen Verlauf nicht.
