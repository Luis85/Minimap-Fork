---
stage: build
---

# 42: Fokusmodus mit sicherer Rückkehr

**What to build:** Eine Taste oder die Leiste blendet andere Felder vorübergehend aus.

**Type:** task

**Blocked by:** 38

**Status:** ready-for-agent

M1 · Reader · [Spezifikation, Q11, Q63, Q70, Q75](../specs/markdown-experience.md) · [Umsetzungsplan](../specs/markdown-experience-plan.md) · [Referenz B · Workspace](../prototype/markdown-experience/index.html)

## Abnahmekriterien

- [ ] Esc schließt zuerst das oberste Overlay, dann den Fokusmodus. Anordnung und Tastaturfokus kehren zurück.
- [ ] Mit laufender Session und ungespeichertem Entwurf prüfen, dass kein Prozess neu startet und kein Text verloren geht.

## Comments

- 7a37633a1 gebaut in Welle 5, Prüfung am Ende.
- 7a37633a1. EnvironmentView.drawer.test.ts prüft drei neue Fokusfälle. Der bestehende Umschalter-Test wartet auf dynamische Importe. Der Nachtest mit --testTimeout=30000 bestand 16/16, die normale Frist bleibt zu prüfen.
