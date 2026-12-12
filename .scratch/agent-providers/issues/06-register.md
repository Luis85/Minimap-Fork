---
stage: build
---

# 06: Anbieterregister und Verträge einführen

**What to build:** Die vorhandenen Ports in compose je App registrieren und Angebote über geprüfte IPC-Daten liefern.

**Type:** task

**Blocked by:** 01, native-agent-sessions/03

**Status:** ready-for-agent

[Grundlage](../specs/architektur.md) · [Lieferplan](../specs/lieferplan.md) · Grundlage

## Abnahmekriterien

- [ ] Doppelte Instanzen, unbekannte Ziele und unpassende Optionen sind getestet. Der Renderer kann keine Befehle vorgeben.
- [ ] Zwei App-Instanzen bleiben getrennt. Ein hängender Anbieter blockiert die anderen Angebote nicht.

## Comments

12. Dezember 2026 · Welle 1, 6f05b40e. 88 gezielte Tests grün. Im breiten Lauf scheiterte „öffnet den Workspace-Umschalter aus einem Feld vor dessen Tastaturbehandlung“ in EnvironmentView.drawer.test.ts:251 mit „Unable to get button.choose-session“. Derselbe Test scheitert unter Last auch auf der Basis 1264867b in Zeile 276 bei „expect(field).not.toBeNull()“. Gemeinsame Prüfung folgt.

12. Dezember 2026 · Welle 1 im freigegebenen Integrationslauf. Prüfungen auf dem gemeinsamen Stand folgen.
