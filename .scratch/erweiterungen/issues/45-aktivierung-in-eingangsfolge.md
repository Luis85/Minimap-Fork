# 45: Gepufferte Ereignisse geordnet an aktive Empfänger liefern

**What to build:** Beim verzögerten Start sortiert der Host Ereignisse nach Handler und liefert an abgemeldete Handler nach.

**Type:** bug

**Plan:** [Umsetzungsplan · B](../../architecture/specs/plugin-app-core.md#b-aktivierung-und-anbieter) · [Review · B1, B2](../../architecture/research/plugin-app-core/README.md)

**Blocked by:** 19

**Status:** needs-triage

## Was passiert

Beim verzögerten Start sortiert der Host Ereignisse nach Handler und liefert an abgemeldete Handler nach.

## Erwartet

Die Startfolge A1, B2, A3 wird nach der Aktivierung genau in dieser Reihenfolge ausgeliefert.

## Umfang

PR #289, zuletzt c7474ec88. Im Aktivierungsmodul aus #289 die Folge pro Instanz modellieren. Die Anmeldung und deren Widerruf betreffen Liveweg und Puffer. Testort tests/unit/extension-host/activation.test.ts. Die gemeinsame Übernahme der Filter aus #288 erfolgt in erweiterungen/48.

## Abnahmekriterien

- [ ] Die Startfolge A1, B2, A3 wird nach der Aktivierung genau in dieser Reihenfolge ausgeliefert.
  - Prüfung: review · Zwei unterschiedliche Ereignisnamen und verzögertes activate ergeben 1, 2, 3 statt 1, 3, 2. · manual
- [ ] Vor der Auslieferung abgemeldete Empfänger erhalten keine gepufferten oder späteren Ereignisse.
  - Prüfung: review · Eine von zwei identischen Anmeldungen abmelden. Nur die verbleibende erhält den erwarteten Treffer. · manual
- [ ] Aktivierungsfehler und Abschalten geben Puffer und Anmeldungen frei. Die nächste Aktivierung beginnt leer.
  - Prüfung: review · Wiederholtes Aktivieren und Abmelden vergrößert weder die Handlerzahl noch die Zahl der Aufrufe. · manual

## Comments

21.12.2026 · Vor der Triage den Zielstand prüfen. Ist die Korrektur dort bereits enthalten, mit dem angegebenen Gegenfall belegen und keine zweite Implementation anlegen.
