---
stage: build
---

# 07: Speicherplatz und Sicherungen vorab prüfen

**What to build:** Platzbedarf für Kopien, Zwischenstände und lokale Sicherungen ermitteln und alte Fassungen schützen.

**Type:** task

**Blocked by:** 02, 04

**Status:** ready-for-agent

[Ausbaustufe 1.0](../specs/import-plan.md) · [Spezifikation](../specs/import.md)

## Abnahmekriterien

- [ ] Vor dem ersten Schreiben werden Ziel- und Sicherungsvolume auch bei gemeinsamem Speicher geprüft. Platzmangel hält den Lauf an.
- [ ] Vor jedem Ersetzen oder Entfernen ist der alte Inhalt außerhalb des Projekts wiederherstellbar. Ein Fehler der Sicherung lässt das Original unverändert.
- [ ] Sieben Tage und ein konfigurierbares Budget mit Vorgabe 2 GB sind mit Testuhr geprüft. Vor vorzeitigem Verwerfen wird gewarnt. Unbeaufsichtigt wartet der Vorgang.

## Comments

21.12.2026 · Welle 3. Gebaut in 4668b98a9, 4673600e1. Gemeinsame Prüfung in [Ticket 12](12-importreise.md#comments).
