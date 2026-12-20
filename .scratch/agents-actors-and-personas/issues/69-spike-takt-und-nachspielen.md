# 69: Spike: reiner Takt und Nachspielen ohne Wirkungen

**What to build:** Eine Wegwerfprobe von `tick` mit dem Knotensatz aus dem [Entwurf](../specs/minimap-agenten.md#knotensatz-des-mini-brains-geschlossen-als-daten), die die zehn Fälle aus #115 und die drei neuen Fälle durchspielt und ein Journal nachspielt, ohne eine Wirkung auszuführen.

**Type:** research

**Blocked by:** 68

**Status:** needs-triage

## Abnahmekriterien

- [ ] Alle 13 Fälle als Folge von Ereignissen mit erwarteten Beschlüssen, Wirkungen und `trace`; Ergebnis je Fall im Ticket.
  - Prüfung: review · Kein Fall greift in einen Turn ein, Freigaben nie im Aktionsraum · manual
- [ ] Nachspielen eines Journals mit Gedanken ergibt dasselbe Weltbild und ruft weder Modell noch Operation.
  - Prüfung: standard · Zähler der Wirkungen bleibt 0 · manual
- [ ] Ein Baum mit unbekanntem Knoten ergibt den Status „Verhalten fehlerhaft“, keine stille Untätigkeit.
  - Prüfung: standard · Fall in der Probe · manual
- [ ] Empfehlung: Knotensatz reicht, fehlt oder ist zu groß; Vergleich mit dem Autopiloten als fest verdrahtetem Mini-Brain.
  - Prüfung: review · Empfehlung folgt aus den Fällen · manual

## Comments
