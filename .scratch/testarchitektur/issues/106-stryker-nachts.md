# 106: Stryker nachts

**What to build:** Stryker prüft jede Nacht einen begrenzten Teil von `src/shared` und `src/main/ports`, merkt sich das Ergebnis und zeigt den Verlauf.

**Type:** task

**Blocked by:** 105

**Status:** needs-triage

Plan: [Teststufen](../specs/teststufen.md)

**Anforderungen:** A5

Ausgangslage: Ein Lauf über eine Datei brauchte am 10.12.2026 6 min 34 s (testing/103). Ein Probelauf am 23.12.2026 endete an der Vorgabe von fünf Minuten für den ersten Testlauf (`dryRunTimeoutMinutes`), unter Last auf einem Entwicklungsrechner. Ob Stryker mit höherer Grenze durchläuft, prüft ein zweiter Probelauf; das Ergebnis kommt unter Comments.

Ablösung: testing/103 legte fest, dass Stryker nicht in der CI läuft. Nachts und ohne Schwelle gilt das nicht mehr; im PR bleibt es so.

## Abnahmekriterien

- [ ] `npm run test:mutation -- --mutate <datei>` läuft auf dem aktuellen `main` durch
  - Prüfung: standard · Ausgabe unter Comments · manual
- [ ] Der Lauf endet spätestens an seiner Zeitgrenze und behält bis dahin geprüfte Dateien
  - Prüfung: standard · zwei Nächte hintereinander, die zweite prüft weiter · manual
- [ ] Zuletzt geänderte Dateien kommen zuerst
  - Prüfung: standard · Test der Auswahl · manual
- [ ] Ein niedriger Wert macht den Nachtlauf nie rot; ein Absturz von Stryker schon
  - Prüfung: standard · Test des Workflows · manual
- [ ] Die Zusammenfassung nennt Wert, überlebende Mutanten je Datei und die Änderung zur Vornacht
  - Prüfung: review · Zusammenfassung eines Laufs · manual

## Comments

- 2026-12-23, zweiter Probelauf auf `4cab527bf` unter Windows, unter Last (mehrere Sessions auf dem Rechner): `npx stryker run --mutate src/shared/terminal/shell-quote.ts --dryRunTimeoutMinutes 20 --concurrency 2`. Nach gut 40 Minuten ohne Ergebnis von Hand abgebrochen; die zwei Testprozesse hatten zusammen rund 85 Minuten CPU-Zeit verbraucht und 2,7 und 1,1 GB belegt, für eine Datei mit 64 Zeilen. In welchem Abschnitt der Lauf hing, zeigt die Ausgabe nicht (nur `clear-text`). Offen ist, ob `related: true` zu viele Tests wählt. Das erste Kriterium ist nicht erfüllt.
