---
stage: build
---

# 08: Simulation und Ereignisspur

**What to build:** Ein isolierter Lauf interpretiert eine feste Modellfassung mit Testdaten. Die Spur liefert Start, Schritt, Wartegrund, Antwort, Ergebnis und Abbruch.

**Type:** task

**Plan:** [Entscheidungen D4, D10, D11](../spec.md#bedienung) · [Arbeitsvertrag und PR-Abgleich](../specs/autopilot.md) · [Prüfwege](../../projektkarte/prototype/projektkarte/README.md)

**Blocked by:** 03, 04

**Status:** ready-for-agent

## Umsetzungsschnitt

Die Simulation liest nur die feste Definition und Testeingaben. Virtuelle Uhr, feste Reihenfolge bei Gleichstand und begrenzte Schritte verwenden. Eingabe ist eine geordnete Testfolge mit Ereignisname, Zeit und Nutzdaten. Der Adapter zu echten Meldungen folgt in 05 und 18. Kein produktiver EventSink, Provider oder Dateischreiber. Bestehende Workflow-Engine unter src/shared/workflows/engine nutzen.

## Abnahmekriterien

- [ ] Einzelschritt, Pause, Fortsetzen und Neustart ergeben bei gleicher Eingabe dieselbe Reihenfolge. Eine Bestätigung setzt genau den wartenden Schritt fort.
  - Prüfung: critical · Nach der zweiten Antwort gibt es keine weitere Folgeaktion · manual
- [ ] Zyklen, Dauer und Schrittzahl sind begrenzt. Testadapter protokollieren null echte Session-, Git-, Netzwerk- und Dateiaktionen.
  - Prüfung: critical · Der Testlauf protokolliert null Außenwirkungen · manual
- [ ] Der folgende Prüfweg ist mit Stand, Ergebnis und verbleibenden Grenzen dokumentiert.
  - Prüfung: review · Deterministische Spur mit verweigerter Freigabe, doppelter Antwort und abgebrochener Schleife · manual

## Comments

21.12.2026 · 7d45ab726 · Die Simulation nutzt die Workflow-Engine mit virtueller Zeit und begrenzten Schritten. Ereignisse stammen aus der Testfolge.

21.12.2026 · Übergabe an den Autopilot. Virtuelle Uhr und isolierte Spur ohne produktiven Bus.
