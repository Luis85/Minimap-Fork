# 51: Reine Anzeigen ohne Eingriffsmöglichkeit anbinden

**What to build:** Die in 50 beschlossene Trennung an der geprüften Schnittstelle für Anzeigen und deklarative Pakete umsetzen.

**Type:** task

**Plan:** [Umsetzungsplan · R](../../architecture/specs/plugin-app-core.md#r-rechte) · [Review · Rechte](../../architecture/research/plugin-app-core/README.md)

**Blocked by:** 48, 50

**Status:** needs-triage

## Umfang

Die bestätigte Lösung aus 50 gemäß [ADR 0040](../../../docs/adr/0040-gefilterte-ereignissicht.md) umsetzen. Reine Anzeigen und deklarative Pakete bekommen ausschließlich eine gefilterte Leseprojektion. Eingriffe erfordern eine ausdrücklich freigegebene ausführbare Erweiterung. Keine zweite Ereignisleitung und keine Änderung der Regeln für technische Basisoperationen.

## Abnahmekriterien

- [x] Eine reine Anzeige erhält nur erlaubte Ereignisse. Versuchtes Registrieren eines Eingriffs ist vor der Ausführung ausgeschlossen.
  - Prüfung: critical · Die Prüfanzeige liest den vorgesehenen Stand. Eine simulierte Änderung wird ohne Außenwirkung abgewiesen. · manual
  - Beleg: test · event-view.test.ts prüft die eingefrorene Lesesicht, die Filterung der Verweise und Entzug während des Nachlesens. · f14ae56d1
- [ ] Die genehmigte aktive Rolle bleibt nach den beschlossenen Regeln nutzbar. Entzug greift vor der nächsten Wirkung.
  - Prüfung: critical · Ein Test entzieht die Freigabe während einer wartenden Aufgabe. Kein veralteter Aufruf setzt sie fort. · manual
- [ ] Kompatibilität, Migrationsweg und Verhalten für ältere Manifeste sind getestet und dokumentiert.
  - Prüfung: critical · Eine alte Definition kann weder still mehr Rechte erhalten noch eine nötige Prüfung verlieren. · manual

## Comments

22.12.2026 · [CI f14ae56d1](https://github.com/MichaelKayos/Minimap/actions/runs/50976425826) bestanden. Lokaler Gesamtcheck mit einem Timeout in EnvironmentView.drawer.test.ts:94 (`Test timed out in 5000ms`). Im Nachlauf 16 von 16 bestanden, betroffener Fall 1438 ms. Änderungsaudit mit zusammengeführter Abdeckung bestanden. [Frühere Fehler und Korrekturen](../../studio-ecs/research/integration-292.md#prüfprotokoll).

22.12.2026 · Die gefilterte Sicht eventView bietet nur on und since und prüft Berechtigung und Umgebung. Der Host verwirft veraltete Antworten. Es fehlen die ausdrückliche Laufberechtigung und die Migration älterer Manifeste. [Integrationsstand und Prüfprotokoll](../../studio-ecs/research/integration-292.md#prüfprotokoll).

21.12.2026 · Vor der Triage den Zielstand prüfen. Ist die Korrektur dort bereits enthalten, mit dem angegebenen Gegenfall belegen und keine zweite Implementation anlegen.
