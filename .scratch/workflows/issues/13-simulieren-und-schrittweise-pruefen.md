---
stage: build
---

# 13: Simulieren und schrittweise prüfen

**What to build:** Die Simulation verwendet die Ablaufsteuerung mit Testdaten. Kein Test startet echte Sessions, Befehle oder Projektänderungen.

**Type:** task

**Blocked by:** 09, 10, 11

**Status:** ready-for-agent

[Entscheidungen](../spec.md) · Q6, Q14, Q23, Q36, Q52, Q83, Q87, Q89 · [Lieferplan](../specs/umsetzung.md) · [Freigegebener Entwurf](../prototype/workflows/clickdummy.html)

## Abnahmekriterien

- [ ] Die Simulation verwendet die Ablaufsteuerung mit Testdaten. Kein Test startet echte Sessions, Befehle oder Projektänderungen.
- [ ] Die neun freigegebenen Szenarien einschließlich Überarbeitung, Parallelität und Wiederherstellung sind reproduzierbar. Tempo, Haltepunkte, Einzelschritte, Teilprozesse und Variablen funktionieren.
- [ ] Die Referenzstrecke vom leeren Modell bis zur simulierten Revision läuft als E2E-Test. Auswahl und Ausschnitt bleiben beim Moduswechsel erhalten.
- [ ] Automatisierte Tests belegen den Erfolgsfall und mindestens einen Fehler- oder Grenzfall der beschriebenen Funktion.

## Comments

12.12.2026 · 813f03cb7 · gebaut in Welle 5, Prüfung am Ende.
