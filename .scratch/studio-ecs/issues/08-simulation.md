# 08: Simulation und Ereignisspur

**What to build:** Ein isolierter Lauf interpretiert eine feste Modellfassung mit Testdaten. Die Spur liefert Start, Schritt, Wartegrund, Antwort, Ergebnis und Abbruch.

**Type:** task

**Plan:** [Studio für interaktive Produktmodelle](../spec.md) · [Prüfwege](../../projektkarte/prototype/projektkarte/README.md)

**Blocked by:** 04, 05

**Status:** needs-triage

## Abnahmekriterien

- [ ] Einzelschritt, Pause, Fortsetzen und Neustart ergeben bei gleicher Eingabe dieselbe Reihenfolge. Eine Bestätigung setzt genau den wartenden Schritt fort.
  - Prüfung: critical · Nach der zweiten Antwort gibt es keine weitere Folgeaktion · manual
- [ ] Zyklen, Dauer und Schrittzahl sind begrenzt. Testadapter protokollieren null echte Session-, Git-, Netzwerk- und Dateiaktionen.
  - Prüfung: critical · Der Testlauf protokolliert null Außenwirkungen · manual
- [ ] Der folgende Prüfweg ist mit Stand, Ergebnis und verbleibenden Grenzen dokumentiert.
  - Prüfung: review · Deterministische Spur mit verweigerter Freigabe, doppelter Antwort und abgebrochener Schleife · manual

## Comments
