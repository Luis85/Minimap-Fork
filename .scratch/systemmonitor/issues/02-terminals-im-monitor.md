# 02: Terminals im Monitor

**What to build:** Zeigt je Ordner und Terminal die Prozesse aus `tree()` (Shells, `claude attach`, direkte Terminals und ihre Kinder) mit CPU, Speicher und Art, und „Zeigen“, das zum Terminal oder Fenster springt.

**Type:** task

**Blocked by:** 01, terminal/74

**Status:** ready-for-agent

Plan: [spec.md](../spec.md).

## Abnahmekriterien

- [ ] Eine Abfrage von `tree()` für alle Terminals je Takt (Leistungsvertrag).
- [ ] „Zeigen“ öffnet das Fenster (auch aus dem Tray) und das Feld des Terminals über `navigate`; keine Aktion beendet einen Prozess.
- [ ] Unter Windows ohne terminal/75: Terminals mit Prozessen, Werte als „nicht verfügbar“ (Wort).

## Comments
