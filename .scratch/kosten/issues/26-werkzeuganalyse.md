# 26: Werkzeugaufrufe und Laufzeiten im Zeitverlauf auswerten

**What to build:** In Kosten und Analyse die Aufrufe von Minimap, anderen MCP-Servern und weiteren Werkzeugen aus vorhandenen lokalen Sessiondaten vergleichen.

**Type:** task

**Blocked by:** 12

**Status:** ready-for-agent

Plan: [Werkzeuganalyse](../specs/werkzeuganalyse.md)

**Anforderungen:** A1, A2, A3, A4, A5, A6

## Abnahmekriterien

- [ ] Transkript und nativer Verlauf liefern Tageswerte je Session und Werkzeug. Wiederholte Ereignisse und dieselbe Claude-Session zählen einmal.
  - Prüfung: critical · Transkript, native Ereignisse und Kostenansicht mit überlappenden Quellen · manual
- [ ] Die Ansicht unterscheidet Minimap, sonstige MCP-Werkzeuge und weitere Werkzeuge. Zeitraum und Session grenzen die Auswertung ein.
  - Prüfung: standard · Dashboard mit mehreren Tagen, Sessions und Werkzeugen · manual
- [ ] Fehlerquote und mittlere Dauer verwenden nur bekannte Ergebnisse beziehungsweise gemessene Zeiten. Fehlende Daten bleiben sichtbar.
  - Prüfung: critical · Teilsummen mit unterschiedlichen Fallzahlen und unbekannten Ergebnissen · manual
- [ ] Die neuen Messwerte enthalten keine Inhalte und gelangen nicht in die Teamdatei.
  - Prüfung: critical · Fixture mit Eingabe und Ausgabe, Vertrag und Team-Momentaufnahme · manual
- [ ] Die in der Umgebung ausgeschaltete Detailaufzeichnung beginnt erst nach Freigabe. Sie maskiert Eingaben und Ergebnisse, zeigt sie je Aufruf und löscht sie nach sieben Tagen oder beim Ausschalten.
  - Prüfung: critical · Freigabe, Maskierung, Ablauf, erneutes Einschalten während des Lesens und Anzeige in Electron · manual
- [ ] JSON und analytics.read verwenden denselben reproduzierbaren Datensatz. Nur freigegebene Vorschauen enthalten Suchbegriff, Treffer und Einzelaufrufe. Der Zugriff bleibt an die Umgebung gebunden.
  - Prüfung: critical · Stabilität der Auswahl, echte Katalogantwort, MCP, Freigabe und Widerruf auf Folgeseiten · manual

## Comments

Ergänzt kosten/12. Die Auswertung nutzt den Kostenstand aus kosten/06 und bleibt beim späteren Umzug von kosten/24 Bestandteil des lokalen Datenmodells.

### Vorschau mit Beispieldaten

Die Kostenübersicht zeigt hier 84 synthetische Aufrufe über acht Tage. Das Bild stammt aus der laufenden Electron-App.

![Werkzeuganalyse mit drei Werkzeugen und dem Verlauf von Fehlerquote und Dauer](assets/26-werkzeuganalyse-1.png)

Der Nutzer hat zusätzlich zur Statistik eine getrennte, ausdrücklich einzuschaltende lokale Aufzeichnung von Eingaben und Ergebnissen mit Maskierung und sieben Tagen Aufbewahrung gewählt. Die Grenze von 500 Aufrufen und 2.048 Zeichen pro Feld begrenzt den Platz und die Datenmenge im Fenster.

Die [erste Entwurfsprüfung mit Dashboard](https://github.com/Luis85/Minimap-Fork/actions/runs/53284151885) scheiterte in „Betroffene Unit-Tests (Linux, 1/2)“ in `ollama-loop.test.ts:65`. Erwartet war `target: "validate_manifest"`, erhalten hatte der Test `target: "mcp__minimap__validate_manifest"`. Der vollständige Werkzeugname steht jetzt getrennt vom Anzeigeziel. Der Test bestand lokal. Den alten lokalen Gesamtlauf habe ich nach Zeitfehlern und während der Erweiterung der Detailansicht abgebrochen.

![Maskierte Eingabe und Ergebnis, getrennte Freigabe für Agenten und JSON-Export in Electron](assets/26-werkzeuganalyse-2.png)

Die Freigabe für Agenten ist je Umgebung unabhängig von der Aufzeichnung. Der Nutzer möchte die Fakten für eigene Fragen auswerten. Automatische Erklärungen und Bewertungen sind nicht Teil des Datensatzes.

[Entwurfsprüfung mit Analytics](https://github.com/Luis85/Minimap-Fork/actions/runs/53293756816), betroffene Unit-Tests (Linux, 2/2). In `owner-refusals.test.ts` fehlte `analytics.read` in den Beispieleingaben (`expected [ 'access.grant', …(263) ] to deeply equal [ 'access.grant', …(264) ]`). In `folder-data.test.ts` fehlte ein Fall für die neue Profildatei (`expected [ 'tool-details.json' ] to deeply equal []`). Beide Beispiele sind ergänzt. Alle acht Tests der beiden Dateien bestanden anschließend lokal. Der erste lokale Electron-Lauf für Eingaben und Ergebnisse lief beim Öffnen der Vorlage in eine Zeitgrenze. Die Wiederholungen einschließlich Maskierung, JSON-Export, Freigabe und Widerruf bestanden.
