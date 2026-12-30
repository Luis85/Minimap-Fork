# 47: Wahlregel des Model-Routers als reine Funktion

**What to build:** Eine reine Funktion wählt aus Aufgabentyp, Regeln und Stand der Anbieter einen Anbieter mit Modell und nennt den Grund.

**Type:** task

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Entscheidungen E405 bis E408 · [ADR 0069](../../../docs/adr/0069-model-router-im-kern.md)

**Anforderungen:** A29

Sie liegt in der Domäne, startet nichts und liest nichts. Alle Angaben bekommt sie als Daten.

## Abnahmekriterien

- [ ] Es gibt fünf Aufgabentypen: Planen, Umsetzen, Prüfen, Recherchieren, Kleinkram.
  - Prüfung: standard · Unit-Test
- [ ] Muss eine Aufgabe lokal bleiben, ist das Ergebnis nie ein Cloud-Anbieter, auch nicht bei ausdrücklicher Wahl.
  - Prüfung: critical · Unit-Test über alle Kombinationen
- [ ] Danach zählen Eignung, freies Kontingent und Kosten, zuletzt Tempo, in dieser Reihenfolge.
  - Prüfung: critical · Unit-Test je Stufe
- [ ] Nicht erlaubte und nicht angemeldete Anbieter stehen nie zur Wahl.
  - Prüfung: critical · Unit-Test
- [ ] Ein fehlender Wert für Kontingent oder Kosten gilt als unbekannt, nicht als null.
  - Prüfung: standard · Unit-Test
- [ ] Passt keiner, kommt ein geschlossener Grund zurück. Jede Wahl nennt Regel und Grund.
  - Prüfung: critical · Unit-Test

## Comments
