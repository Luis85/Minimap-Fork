---
stage: verify
---

# 153: Nativen JSON-Verlauf vom Sessionmodell trennen

**What to build:** nativeStore und saveNative in einen typisierten Port für den heutigen Gesamtbestand und einen JSON-Adapter überführen.

**Type:** task

**Blocked by:** 147

**Status:** ready-for-agent

[Plan und gemeinsame Abnahme](../specs/persistenz.md) · [Zugriffe und Sonderfälle](../specs/persistenz-inventar.md)

## Abnahmekriterien

- [x] Dateiformat, Version und Valibot-Dekodierung liegen hinter dem Port. Konsistenzregeln und restored bleiben fachlich testbar.
- [x] Tests prüfen fehlende, defekte und neuere Dateien, doppelte IDs, falsche Ereignisfolge und einen unterbrochenen Turn.
- [x] Speicherfehler und verzögerte Abschlüsse verlieren keinen bestätigten Stand. Die App startet weiter mit JSON.

## Comments

[Prüfmatrix](../specs/persistenz-pruefung.md) und [Ausgabe der gemeinsamen Prüfungen](165-abschluss.md#comments).

21.12.2026 · native-store, native-lifecycle und native-checkpoints prüfen Format, Reihenfolge und Wiederanlauf. Die ergänzende Probe weist doppelte Session-IDs zurück. Die produktive Speicherung bleibt synchron.
