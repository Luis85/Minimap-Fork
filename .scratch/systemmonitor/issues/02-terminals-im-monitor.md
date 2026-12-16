---
stage: build
---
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

2026-12-16: Gebaut in Welle 2, Prüfung am Ende (Commits 6345dcbfb, 3771afaea, fd22e1397). check:fast gegen origin/main grün (11951 bestanden, 25 übersprungen), damit auch der Fix für app-rahmen/79. Live-Prüfung steht aus. Auslegungen: Ordner ist die Umgebung des Fensters, Fenster ohne Umgebung in der Gruppe „Ohne Ordner“ zuletzt; Wort „Start-Terminal“ für die Art `start`; Befehlszeilen auf 1000 Zeichen gekürzt; endende und beendete Terminals fehlen. Offen: `tree()` nennt nur die Prozesse unter dem Terminal, nicht es selbst; bei „Agent direkt“ fehlen damit CPU und Speicher des Agenten (Folgeticket am PTY-Port denkbar). Mehrere Fenster mit sichtbarem Monitor fragen je Takt je Fenster; unter Unix fängt die gemeinsame `ps`-Antwort (1 s) das meist ab.
