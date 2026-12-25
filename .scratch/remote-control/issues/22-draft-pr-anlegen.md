---
stage: build
---

# 22: Draft-PR aus dem Entwurf anlegen

**What to build:** „Draft-PR anlegen“ pusht den Branch der Idee und öffnet daraus einen Draft-PR; Repository und Sichtbarkeit stehen davor da.

**Type:** task

**Blocked by:** 21

**Status:** ready-for-agent

Plan: [Von der Idee zum Backlog](../specs/idee-bis-pr.md) · Entscheidungen 3, 4

**Anforderungen:** A2

## Abnahmekriterien

- [ ] Vor dem Antippen stehen Repository und „öffentlich“ oder „privat“ neben dem Knopf; ohne diese Angabe ist er gesperrt.
  - Prüfung: critical · Komponententest · studio
- [ ] Ein Antippen legt genau einen Draft-PR mit Plan und Tickets an, auch bei doppeltem Antippen oder verlorener Antwort.
  - Prüfung: critical · Test am Hauptprozess mit falschem GitHub · manual
- [ ] Scheitern Push oder GitHub, stehen Grund und „Erneut versuchen“ da, und der Entwurf bleibt.
  - Prüfung: standard · Unit-Test je Grund · studio
- [ ] Spätere Antworten im Gespräch landen als Commits im selben Pull Request.
  - Prüfung: standard · Test am Hauptprozess · manual

## Comments

- Entwurf: [Clickdummy](../prototype/ausbau/README.md)
- Gebaut. Hinaus gehen nur `spec.md` und `issues/*.md` der Idee, auch wenn das Projekt `.scratch/` ignoriert. Ändert der Branch noch andere Dateien, legt Minimap nichts an und nennt den Grund. Verlangt das Projekt Git-Hooks oder Signaturen, bleibt der Commit wie bisher beim Terminal.
- „Genau einer“ hängt nicht an der Antwort: Vor und nach dem Anlegen fragt Minimap GitHub nach dem Pull Request zum Branch der Idee.
- Nachgeführt wird bei jeder neuen Frage und am Ende eines Laufs, auch bei ausgeschalteter Freigabe. In der Beschreibung ändert Minimap nur den Teil zwischen seinen Marken. Ist der Pull Request geschlossen, geht nichts mehr hinaus.
