---
stage: verify
---

# 149: Fensterzustand und Arbeitsbereiche entkoppeln

**What to build:** Fenstergeometrie, Layouts, Bibliothek und Browser-Tabs über getrennte Sichtweisen auf den Profilspeicher laden und sichern.

**Type:** task

**Blocked by:** 147

**Status:** ready-for-agent

[Plan und gemeinsame Abnahme](../specs/persistenz.md) · [Zugriffe und Sonderfälle](../specs/persistenz-inventar.md)

## Abnahmekriterien

- [x] Schließen, erneut öffnen und ein verzögerter letzter Schreibvorgang sind für zwei Fenster geprüft.
- [x] Unbekannte oder neuere Layouts bleiben geschützt. Die bisherige Zuordnung zu Umgebungen bleibt stabil.
- [x] Browser-Gäste behalten flüchtige Partitionen. Die Migration liest weiterhin kompatible Layouts.

## Comments

[Prüfmatrix](../specs/persistenz-pruefung.md) und [Ausgabe der gemeinsamen Prüfungen](165-abschluss.md#comments).

21.12.2026 · Die Fenster- und Browser-Suiten prüfen alte Stände, Schreibreihenfolge und getrennte Gastpartitionen. Die Journey anordnung-behalten bestätigte die Wiederherstellung nach Neustart.
