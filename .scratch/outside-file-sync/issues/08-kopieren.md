---
stage: build
---

# 08: Import im Hintergrund ausführen

**What to build:** Den bestätigten Plan mit begrenzter Parallelität und dauerhaftem Fortschritt ausführen.

**Type:** task

**Blocked by:** 06, 07

**Status:** ready-for-agent

[Ausbaustufe 1.0](../specs/import-plan.md) · [Spezifikation](../specs/import.md)

## Abnahmekriterien

- [ ] Fortschritt und Abbruch bleiben während großer Kopien bedienbar. Fertige Dateien bleiben erhalten, unfertige erscheinen nicht am endgültigen Pfad.
- [ ] Vor dem Ersetzen werden Freigabe und Dateistand erneut geprüft. Bei zwischenzeitlicher Änderung, Schreibfehler und konkurrierenden Fenstern bleibt fremder Inhalt erhalten.
- [ ] Jede erfolgreiche Datei erhält ihren tatsächlichen Zielpfad und Vergleichsstand. Der Bericht weist kopierte, übersprungene, offene und fehlgeschlagene Dateien getrennt aus.

## Comments

21.12.2026 · Welle 5. Gebaut in 1fc1bd1f4, 2fb275f82, ac97194ae. Gemeinsame Prüfung in [Ticket 12](12-importreise.md#comments).
