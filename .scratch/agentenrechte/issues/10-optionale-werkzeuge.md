# 10: Optionale Werkzeuge wie Node je Projekt zuschalten

**What to build:** Der Nutzer schaltet je Projekt zusätzliche Werkzeuge zu, zuerst Node, ohne sie selbst zu installieren.

Plan: [Rechte und Werkzeuge der Agenten](../spec.md)

**Type:** task

**Blocked by:** 08

**Status:** needs-triage

## Abnahmekriterien

- [ ] Vor dem Bau ist entschieden, ob Minimap Node mitliefert oder auf Wunsch lädt, mit Größe, Lizenz und dem Weg für Sicherheitsupdates.
  - Prüfung: review · Entscheidung des Nutzers · Nutzer
- [ ] Ein geladenes Werkzeug kommt aus einer festen Quelle, und seine Prüfsumme wird vor dem ersten Start geprüft.
  - Prüfung: critical · Test mit falscher Prüfsumme · manual
- [ ] Ohne Zuschalten sieht der Agent das Werkzeug nicht. Eine Installation des Nutzers bleibt unberührt.
  - Prüfung: standard · Test · manual

## Comments

- 2026-12-29 · Aus dem Wunsch des Nutzers geschnitten.
