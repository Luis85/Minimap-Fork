---
stage: build
---

# 10: Zustand des Designsystems an Prototypzeilen

**What to build:** `StudioPrototypeRow` zeigt „Designsystem geändert“ und „Tokens warten“ als Wort in der Session-Zeile (D32).

**Type:** task

**Blocked by:** 08, 09

**Status:** ready-for-agent

Bezug: [Spec](../spec.md), [Clickdummy](../prototype/design-systems/README.md).

## Abnahmekriterien

- [ ] Wort an der Stelle von „n offen“, Status der Session bleibt sichtbar; bestehende Zeilen ohne Designsystem unverändert (D32).
  - Prüfung: standard · Bilder bei 252 px Seitenleiste · studio
- [ ] Tests der Zeile um die neuen Zustände ergänzt.
  - Prüfung: test · erfüllt wie beschrieben · manual
- [ ] `npm run check` grün, `npm run quality:change` ohne neuen Befund.
  - Prüfung: standard · beide grün · manual

## Comments
- 2026-12-18: Gebaut in Welle 6 (f0f97dcf8), Prüfung am Ende. Bild bei 252 px steht noch aus.
