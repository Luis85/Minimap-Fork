# 26: Werkzeugaufrufe und Laufzeiten im Zeitverlauf auswerten

**What to build:** In Kosten und Analyse die Aufrufe von Minimap, anderen MCP-Servern und weiteren Werkzeugen aus vorhandenen lokalen Sessiondaten vergleichen.

**Type:** task

**Blocked by:** 12

**Status:** ready-for-agent

Plan: [Werkzeuganalyse](../specs/werkzeuganalyse.md)

**Anforderungen:** A1, A2, A3, A4

## Abnahmekriterien

- [ ] Transkript und nativer Verlauf liefern Tageswerte je Session und Werkzeug. Wiederholte Ereignisse und dieselbe Claude-Session zählen einmal.
  - Prüfung: critical · Transkript, native Ereignisse und Kostenansicht mit überlappenden Quellen · manual
- [ ] Die Ansicht unterscheidet Minimap, sonstige MCP-Werkzeuge und weitere Werkzeuge. Zeitraum und Session grenzen die Auswertung ein.
  - Prüfung: standard · Dashboard mit mehreren Tagen, Sessions und Werkzeugen · manual
- [ ] Fehlerquote und mittlere Dauer verwenden nur bekannte Ergebnisse beziehungsweise gemessene Zeiten. Fehlende Daten bleiben sichtbar.
  - Prüfung: critical · Teilsummen mit unterschiedlichen Fallzahlen und unbekannten Ergebnissen · manual
- [ ] Die neuen Messwerte enthalten keine Inhalte und gelangen nicht in die Teamdatei.
  - Prüfung: critical · Fixture mit Eingabe und Ausgabe, Vertrag und Team-Momentaufnahme · manual

## Comments

Ergänzt kosten/12. Die Auswertung nutzt den Kostenstand aus kosten/06 und bleibt beim späteren Umzug von kosten/24 Bestandteil des lokalen Datenmodells.

### Vorschau mit Beispieldaten

Die Kostenübersicht zeigt hier 84 synthetische Aufrufe über acht Tage. Das Bild stammt aus der laufenden Electron-App.

![Werkzeuganalyse mit drei Werkzeugen und dem Verlauf von Fehlerquote und Dauer](assets/26-werkzeuganalyse-1.png)
