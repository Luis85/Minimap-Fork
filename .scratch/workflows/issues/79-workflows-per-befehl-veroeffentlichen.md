# 79: Workflows per Befehl prüfen und veröffentlichen

**What to build:** Ein Befehl prüft Entwürfe unter `.minimap/workflows/` und veröffentlicht sie, mit denselben Regeln wie die App.

**Type:** task

**Blocked by:** None

**Status:** needs-triage

## Abnahmekriterien

- [ ] Der Befehl prüft einen oder alle Entwürfe und nennt je Befund Datei, Schritt und Regel.
- [ ] Mit einer Option veröffentlicht er eine neue Fassung; die App öffnet sie ohne Befund.
- [ ] Eine vorhandene Fassung überschreibt er nie.
- [ ] Prüfung und Veröffentlichung nutzen den Code der App, keine Kopie.

## Comments

- 23.12.2026: aus der [Retro zu PR 330](../../../docs/retros/pr-feature-wertstrom-73e0668.md), Verbesserung 4.
