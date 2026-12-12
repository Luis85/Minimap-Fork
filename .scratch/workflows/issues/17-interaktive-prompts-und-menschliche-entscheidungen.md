---
stage: build
---

# 17: Interaktive Prompts und menschliche Entscheidungen

**What to build:** Promptaufgaben verwenden die bestehende Session-Reservierung. Neue, vorherige, benannte und gewählte Sessions erlauben nie zwei Schreiber.

**Type:** task

**Blocked by:** 12, 14

**Status:** ready-for-agent

[Entscheidungen](../spec.md) · Q08, Q10–12, Q26–27, Q30–33, Q40, Q73, Q76 · [Lieferplan](../specs/umsetzung.md) · [Freigegebener Entwurf](../prototype/workflows/clickdummy.html)

## Abnahmekriterien

- [ ] Promptaufgaben verwenden die bestehende Session-Reservierung. Neue, vorherige, benannte und gewählte Sessions erlauben nie zwei Schreiber.
- [ ] Die Anweisung wird einmal zugestellt. Eine Rückfrage gilt nicht als Erfolg. Bei unbekanntem Zustand bleibt der Lauf angehalten.
- [ ] Lokale Menschenaufgaben zeigen Artefakt, Grund, Folgen und mögliche Ziele. Die Auswahl ist ausdrücklich, korreliert und nur einmal wirksam.
- [ ] Automatisierte Tests belegen den Erfolgsfall und mindestens einen Fehler- oder Grenzfall der beschriebenen Funktion.

## Comments

12.12.2026 · ce21ee605, 9313dea57, 21e70737f · gebaut in Welle 6, Prüfung am Ende.
