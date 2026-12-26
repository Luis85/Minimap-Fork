# 84: Projektgrenzen als ausführbare Vertragsfälle festlegen

**What to build:** Eine gemeinsame Testmatrix beschreibt, welche Kombinationen aus Betriebsart, Projekt, Gerät und Aktion erlaubt sind. Sie dient später dem Tor und den Adaptertests als dieselbe Erwartung.

**Type:** task

**Blocked by:** –

**Status:** ready-for-agent

Plan: [Remote Control per CLI](../specs/cli-server.md) · Entscheidungen 1, 2, 3, 4

**Anforderungen:** A1, A2, A3, A4

Mit projektneutralen Beispieldaten unter `fixtures/remote-control/` und einem Test unter `tests/unit/` beginnen. Vorhandene Zuordnung aus agenten-zugriff/49 referenzieren. Keine zweite produktive Rechteprüfung und keinen Listener bauen.

## Abnahmekriterien

- [ ] Ohne expliziten Modus bleiben lokale Kopplung und fensterloses Schreiben ausgeschlossen. Im Modus braucht jede Aktion eine passende Projektbindung.
  - Prüfung: critical · Gegenprobe mit identischem Gerät in beiden Modi verweigert ohne Erteilung. · manual
- [ ] Zwei Geräte, zwei ausgewählte Projekte und ein drittes Projekt aus einem Client-Token decken Liste, Einzelabruf, Strom, Auftrag, Start, Antwort und Entzug ab.
  - Prüfung: review · Jede Zeile enthält einen erwarteten Entscheid und eine Begründung aus E3 oder E4. · manual
- [ ] Jeder vom Server angebotene Weg aus #372 ist einem Katalogaufruf, einer Ausnahme vor Anmeldung oder einer ausdrücklichen Ablehnung zugeordnet.
  - Prüfung: review · Ein neuer unklassifizierter Weg lässt den Vertragstest scheitern. · manual

## Comments
