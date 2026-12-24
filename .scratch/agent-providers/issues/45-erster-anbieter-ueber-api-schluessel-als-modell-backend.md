# 45: Erster Anbieter über API-Schlüssel als Modell-Backend

**What to build:** Ein Adapter von `ModelApi` für den Anbieter, den der Nutzer wählt, mit dem Schlüssel aus dem Schlüsselbund.

**Type:** task

**Blocked by:** 43, 44, app-rahmen/123

**Status:** needs-info — wartet auf die Wahl des Anbieters

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 8 · Entscheidungen 4, 25

**Anforderungen:** A7

## Abnahmekriterien

- [ ] Eine native Session läuft mit dem Schlüssel aus dem Schlüsselbund; ohne Schlüssel antwortet der Start mit einem geschlossenen Grund.
  - Prüfung: standard · Test gegen eine aufgezeichnete Antwort unter `fixtures/` · manual
- [ ] Der Schlüssel erscheint in keinem Log, Journal oder Ereignis und nie im Fenster.
  - Prüfung: critical · Test sucht den Wert · manual
- [ ] Der Adapter besteht den Konformitätstest des Ports; Verbrauch und Kosten stehen in der Auswertung des Laufs.
  - Prüfung: standard · Konformitätstest · manual
- [ ] Die Einstellungsseite bietet den Schlüssel als `secret` an; Status als Wort.
  - Prüfung: review · Live-Prüfung · manual

## Comments
