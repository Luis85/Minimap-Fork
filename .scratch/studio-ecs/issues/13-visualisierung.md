# 13: Visualisierungen und Animationen ableiten

**What to build:** Eine Darstellung bindet Knoten, Verbindungen und Interaktionen an stabile Kennungen. Zeitliche Übergänge lesen die Spur der gewählten Fassung.

**Type:** task

**Plan:** [Studio für interaktive Produktmodelle](../spec.md) · [Prüfwege](../../projektkarte/prototype/projektkarte/README.md)

**Blocked by:** 08, 09

**Status:** needs-triage

## Abnahmekriterien

- [ ] Graph, Liste und Wiedergabe zeigen beim gleichen Schritt dasselbe Objekt und Ergebnis. Die Geschwindigkeit beeinflusst nur die Darstellung.
  - Prüfung: standard · Der Wechsel zur Liste fokussiert dieselbe ID · studio
- [ ] Reduzierte Bewegung erhält Statuswort und Position. Ansichtswechsel und Zeitsprung führen keine Befehle erneut aus.
  - Prüfung: standard · Wiedergabe ergibt null neue Aktionen · studio
- [ ] Der folgende Prüfweg ist mit Stand, Ergebnis und verbleibenden Grenzen dokumentiert.
  - Prüfung: review · Studio-Test mit angehaltener Spur, reduziertem Bewegungsumfang und Rücksprung zum Ereignis · studio

## Comments
