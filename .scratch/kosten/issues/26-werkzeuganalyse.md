---
stage: verify
---

# 26: Werkzeugaufrufe und Laufzeiten im Zeitverlauf auswerten

**What to build:** In Kosten und Analyse die Aufrufe von Minimap, anderen MCP-Servern und weiteren Werkzeugen aus vorhandenen lokalen Sessiondaten vergleichen.

**Type:** task

**Blocked by:** 12

**Status:** ready-for-agent

Plan: [Werkzeuganalyse](../specs/werkzeuganalyse.md)

**Anforderungen:** A1, A2, A3, A4, A5, A6

## Abnahmekriterien

- [x] Transkript und nativer Verlauf liefern Tageswerte je Session und Werkzeug. Wiederholte Ereignisse und dieselbe Claude-Session zählen einmal.
  - Prüfung: critical · Transkript, native Ereignisse und Kostenansicht mit überlappenden Quellen · manual
  - Beleg: test · usage-metrics.test.ts, native-tool-stats.test.ts und routes/costs.test.ts bestanden · 8fec3bc7c6
- [x] Die Ansicht unterscheidet Minimap, sonstige MCP-Werkzeuge und weitere Werkzeuge. Zeitraum und Session grenzen die Auswertung ein.
  - Prüfung: standard · Dashboard mit mehreren Tagen, Sessions und Werkzeugen · manual
  - Beleg: test · CostsPage.test.ts und kosten-ueberblicken.e2e.mjs bestanden · 8fec3bc7c6
- [x] Fehlerquote und mittlere Dauer verwenden nur bekannte Ergebnisse beziehungsweise gemessene Zeiten. Fehlende Daten bleiben sichtbar.
  - Prüfung: critical · Teilsummen mit unterschiedlichen Fallzahlen und unbekannten Ergebnissen · manual
  - Beleg: test · tool-analysis.node.test.ts bestanden · 8fec3bc7c6
- [x] Die neuen Messwerte enthalten keine Inhalte und gelangen nicht in die Teamdatei.
  - Prüfung: critical · Fixture mit Eingabe und Ausgabe, Vertrag und Team-Momentaufnahme · manual
  - Beleg: test · team-snapshot.test.ts, usage-metrics.test.ts und native-tool-stats.test.ts bestanden · 8fec3bc7c6
- [x] Die in der Umgebung ausgeschaltete Detailaufzeichnung beginnt erst nach Freigabe. Sie maskiert Eingaben und Ergebnisse, zeigt sie je Aufruf und löscht sie nach sieben Tagen oder beim Ausschalten.
  - Prüfung: critical · Freigabe, Maskierung, Ablauf, erneutes Einschalten während des Lesens und Anzeige in Electron · manual
  - Beleg: test · tool-recording.test.ts, CostsPage.test.ts, native-codex.test.ts und kosten-ueberblicken.e2e.mjs bestanden · 8fec3bc7c6
- [x] JSON und analytics.read verwenden denselben reproduzierbaren Datensatz. Nur freigegebene Vorschauen enthalten Suchbegriff, Treffer und Einzelaufrufe. Der Zugriff bleibt an die Umgebung gebunden.
  - Prüfung: critical · Stabilität der Auswahl, echte Katalogantwort, MCP, Freigabe und Widerruf auf Folgeseiten · manual
  - Beleg: test · tool-dataset.test.ts, analytics.test.ts, catalog-result.test.ts und kosten-ueberblicken.e2e.mjs bestanden · 8fec3bc7c6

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

[Entwurfsprüfung](https://github.com/Luis85/Minimap-Fork/actions/runs/53298225293) für 8fec3bc7c6 bestanden.

Die Kostenübersicht lief lokal in Electron mit Beispieldaten. Die lokale Schnellprüfung fand zunächst TS2307 für `electron-updater`. Die Typprüfung der Quellen bestand nach Korrektur des lokalen Abhängigkeitsverzeichnisses. Die vollständige Linux-Prüfung erfolgte in der CI. Anbieter wurden nicht mit echten Konten geprüft. Hinweise zu Aufbewahrung, Teamdateien und älteren App-Versionen stehen im [Entwurf](../specs/werkzeuganalyse.md).

Im vorigen Lauf 53293756816 wurde die erste Unit-Testgruppe mit `The operation was canceled` abgebrochen. Die Wiederholung bestand vollständig. Die siebentägige Frist wurde mit einer Testuhr geprüft. `serve-core.analytics.test.ts` vergleicht CLI und MCP mit zwei getrennten Umgebungen. Die Auswertung garantiert keine vollständigen Verläufe bei fehlenden Quellen und keine lückenlose Erkennung vertraulicher Inhalte.
