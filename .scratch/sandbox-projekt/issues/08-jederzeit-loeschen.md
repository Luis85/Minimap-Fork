---
stage: build
---

# 08: Sandbox-Projekt jederzeit löschen (Schnitt 2)

**What to build:** „Sandbox löschen …“ im Ordnerumschalter und auf der Karte löscht eine offene Sandbox sofort, nicht erst beim Beenden.

Plan: [Entscheidungen](../specs/sandbox-projekt.md) 8, 12, 16; [ADR 0045](../../../docs/adr/0045-sandbox-projekte-im-eigenen-ordner.md).

**Type:** task

**Blocked by:** 04

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] „Sandbox löschen …“ fragt mit Name, Änderungen und laufenden Sessions; danach schließt das Fenster der Sandbox und die Startseite erscheint
  - Prüfung: standard · E2E-Journey mit Fake-Anbieter · manual
- [ ] Gelöscht wird über den Baustein aus 04; verweigert er (`foreign-writer`, `busy`), bleibt das Fenster offen und nennt den Grund
  - Prüfung: critical · Test mit Fake eines fremden Prozesses: Fenster bleibt, nichts gelöscht · manual

## Comments

- 2026-12-20: Übergabe an den Autopilot.
- 2026-12-22: Gebaut in Welle 5 (ff9eb33f8 bis e0a107719), Prüfung am Ende. Offen bis dahin: Löschen mit echter laufender Session und mit direktem Terminal, Ordner von einem anderen Programm gehalten.
