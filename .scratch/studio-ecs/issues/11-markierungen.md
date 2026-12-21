---
stage: build
---

# 11: Eingebaute Entscheidung über Markierungen ausführen

**What to build:** Die Entscheidung über Kandidaten aus src/shared/studio/reanchor.ts wird als erste eingebaute Definition über das Register ausgeführt. Diagramm und Lauf lesen dieselbe Regel.

**Type:** task

**Plan:** [Entscheidungen D6, D10](../spec.md#bedienung) · [Arbeitsvertrag und PR-Abgleich](../specs/autopilot.md) · [Prüfwege](../../projektkarte/prototype/projektkarte/README.md)

**Blocked by:** 08, 10

**Status:** ready-for-agent

## Umsetzungsschnitt

Nur decide in src/shared/studio/reanchor.ts auf die registrierte Standardregel umstellen. Die Prüfung bestätigter Ziele, Kollisionsbehandlung und markerBoxes bleiben an ihrem bisherigen Ort. Die bisherige Entscheidung dient ausschließlich als Testorakel.

## Abnahmekriterien

- [ ] Alle bisherigen Fälle einschließlich fehlendem Schlüssel, Mehrdeutigkeit, Bestätigung und Gruppenkollision behalten ihr Ergebnis. Die Anzeige verborgener Ziele bleibt korrekt.
  - Prüfung: critical · Alt- und Neuregel liefern in allen Referenzfällen denselben Zustand · manual
- [ ] 95 und 65 mit Schlüssel ergibt Zuordnung, 95 und 66 ergibt Mehrdeutigkeit. Änderungen am aktiven Graphen erreichen die echte Studio-Ansicht.
  - Prüfung: critical · Der Grenzfall 65 gegenüber 66 wechselt sichtbar das Ergebnis · manual
- [ ] Der folgende Prüfweg ist mit Stand, Ergebnis und verbleibenden Grenzen dokumentiert.
  - Prüfung: review · Bestehende Tests reanchor.test.ts und anchoring.node.test.ts plus Integrationsfall mit geänderter Fassung · manual

## Comments

21.12.2026 · 0b90690d5 · Das Register liefert die Schwellen für Vorschau und echte Zielentscheidung. Bestätigungen, Gruppenbehandlung und verborgene Ziele verwenden weiter die bisherigen Pfade.

21.12.2026 · Übergabe an den Autopilot. Grenzfälle der bestehenden Produktregel liegen vor.
