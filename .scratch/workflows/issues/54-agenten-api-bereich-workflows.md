# 54: Agenten-API: Bereich `workflows`

**What to build:** Der Katalog der Agenten-API (ADR 0034) bekommt `workflows.list`, `show`, `validate`, `render`, `draft.create`, `draft.change`, `draft.discard`, alle mit `needsApp: false`. Ohne App arbeiten sie auf dem Projektordner des Aufrufers; mit App gehen sie durch das Tor mit der Stufe *Entwerfen* für Schreiben.

**Type:** task

**Blocked by:** 51, 52, 53, agenten-zugriff/14, agenten-zugriff/16

**Status:** needs-triage

Plan: [Workflows mit Agenten entwerfen](../specs/workflows-mit-agenten-entwerfen.md) · W5, W7, W8, W11 · Einstieg `src/shared/agent-api/` (Katalog), `src/main/agent-api/` (Handler), CLI und stdio-Server aus agenten-zugriff/14 und /16

## Abnahmekriterien

- [ ] Jede Operation steht einmal im Katalog mit Schemas, Gründen, Stufe, Wirkung und `needsApp: false`; MCP-Werkzeug und CLI-Befehl werden daraus abgeleitet.
  - Prüfung: standard · Registertest des Katalogs · manual
- [ ] `workflows.show` liefert Gliederung (Schritte in Flussreihenfolge mit Typ, Rolle, Skill oder Befehl, Wegen, Bedingungen), Definition, Befunde und Revision.
  - Prüfung: standard · Unit-Test · manual
- [ ] `workflows.render` liefert am MCP-Gesicht `type: "image"`, an der CLI eine Datei oder stdout.
  - Prüfung: standard · Test beider Gesichter · manual
- [ ] `draft.change` mit veralteter Revision liefert `revision-changed`; `draft.discard` lehnt veröffentlichte Fassungen ab.
  - Prüfung: standard · Unit-Test · manual
- [ ] Ohne laufende App funktionieren alle Operationen über CLI und stdio-Server; mit laufender App prüft das Tor die Stufe, und ein Aufruf über der Stufe antwortet sofort `access-pending`.
  - Prüfung: review · E2E-Journey mit und ohne App · manual
- [ ] Schreibende Operationen erreichen nur Dateien unter `.minimap/workflows/` des Projekts; ein Pfad außerhalb ist ein Grund.
  - Prüfung: review · Unit-Test mit Pfadversuchen · manual

## Comments

20.12.2026 · Aus dem Wunsch „Workflows mit Agenten entwerfen“; abgestimmt mit agenten-zugriff (Session „Agent access to Minimap“). Offen vor dem Bau: O1 (Zugriff ohne App, mit agenten-zugriff abzustimmen). Prüftiefen sind Vorschläge.
