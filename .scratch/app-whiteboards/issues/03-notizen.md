---
stage: build
---

# 03: Notizen per Doppelklick

**What to build:** Ein Doppelklick auf das Whiteboard legt an dieser Stelle eine einfache Notiz an.

**Type:** task

**Blocked by:** 02

**Status:** ready-for-agent

Plan: [Präsentations-Whiteboard](../specs/praesentation.md) · Entscheidungen 9

**Anforderungen:** A3

## Abnahmekriterien

- [ ] Mit Stift oder Pfeil legt ein Doppelklick eine Notiz an und setzt den Fokus hinein, ohne einen Strich zu hinterlassen.
  - Prüfung: standard · Eine Notiz an der Stelle, kein Strich · manual
- [ ] Eine Notiz lässt sich ändern, verschieben und löschen, auch mit der Tastatur ändern und löschen.
  - Prüfung: standard · Enter ändert, Entf löscht · manual
- [ ] Eine Notiz ohne Text bleibt nicht stehen.
  - Prüfung: standard · Leere Notiz verschwindet · manual
- [ ] „Rückgängig“ nimmt auch Änderungen an Notizen zurück.
  - Prüfung: standard · Vorherige Stelle und voriger Text · manual

## Hinweise

- Vorlage: [Clickdummy](../prototype/praesentation/README.md)
- Teilt mit 04 die Zeichenfläche: nicht gleichzeitig bauen.

## Comments

- 2026-12-23: gebaut in Welle 1 (453e3c0c0), Prüfung am Ende.
