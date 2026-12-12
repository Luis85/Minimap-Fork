# 20: Auslöser, Zeitpläne und Wartezustände

**What to build:** Manuelle, Ticket-, Feature-, Datei-, Git-, Zeit- und Abschlussereignisse sind getrennt konfigurierbar. Nur lokal aktivierte veröffentlichte Fassungen starten automatisch.

**Type:** task

**Blocked by:** 14, 16

**Status:** ready-for-agent

[Entscheidungen](../spec.md) · Q43–45, Q70–72, Q79 · [Lieferplan](../specs/umsetzung.md) · [Freigegebener Entwurf](../prototype/workflows/clickdummy.html)

## Abnahmekriterien

- [ ] Manuelle, Ticket-, Feature-, Datei-, Git-, Zeit- und Abschlussereignisse sind getrennt konfigurierbar. Nur lokal aktivierte veröffentlichte Fassungen starten automatisch.
- [ ] Persönliche und zugewiesene Ausführung prüfen Zuständigkeit. Verpasste Termine bieten vier Strategien und zeigen vor dem Nachholen die betroffenen Termine.
- [ ] Duplikate und rekursive Ereignisse werden abgefangen. Dauerhaftes Warten belegt keine Session. Relevante externe Änderungen pausieren die Aktivierung.
- [ ] Automatisierte Tests belegen den Erfolgsfall und mindestens einen Fehler- oder Grenzfall der beschriebenen Funktion.

## Comments
