# 28: M10 · Aufgaben parallel an Codex und Claude Code vergeben

**What to build:** Eine Aufgabe in eigenständige Arbeitsaufträge teilen und Ergebnisse im Ausgangschat prüfen.

**Type:** task

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Für jeden Auftrag Anbieter, Ziel, Ordner und Rechte festlegen. Schreibkonflikte abweisen und unabhängige Aufträge parallel starten.
- [ ] Verknüpfte Sessions, Fortschritt, offene Freigaben, Fehler und Abbruch je Auftrag anzeigen. Keine Freigabe auf andere Sessions übertragen.
- [ ] Ausgewählte Ergebnisse und Änderungen in einen gemeinsamen Entwurf übernehmen und nach einem Neustart ohne doppelte Ausführung weiterarbeiten.

## Comments

Parallele Leseaufträge, Freigaben, Schreibkonflikte, Verknüpfung, erneutes Öffnen und Abbruch mit lokalen Anbietern geprüft. Für gleichzeitige Änderungen getrennte Arbeitskopien wählen. Die Übernahme fügt dem Entwurf die Auswahl hinzu und führt keinen automatischen Merge aus. Keine Live-Modellaufrufe und keine Paketprüfung.

Erster Lauf von `npm run check` im Schritt `npm test` mit vier fehlgeschlagenen Regeltests. Nach der Korrektur bestanden alle 28 gezielt erneut ausgeführten Tests.

```text
FAIL tests/lint/feste-texte.test.ts > kommt nur aus dem Katalog
NativePreview.vue:262: placeholder="http://localhost:3000"
NativePreviewServer.vue:30: npm run
FAIL tests/lint/gestaltung.test.ts > keine feste Farbe und keine feste Schrift außerhalb von styles/tokens.css
native-preview.css:77: font-family: monospace;
FAIL tests/lint/reichweite-der-shells.test.ts > nur die benannten Ansichten und Aktionen für Shells lesen ihren Store
+ "stores/native-handoff.ts"
FAIL tests/lint/ergebnisformen.test.ts > nennt die Abweichler vom Muster, die Liste schrumpft nur
+ "AutomationResult"
Tests  4 failed | 10552 passed | 40 skipped (10596)
```
