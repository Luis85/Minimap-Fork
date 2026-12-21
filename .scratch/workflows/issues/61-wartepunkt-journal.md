---
stage: build
---

# 61: Live-Auswahl und Journal am Wartepunkt angleichen

**What to build:** Nach dem Wiederöffnen kann ein fremder Lauf die Wartebedingung erfüllen und ein gültiger Treffer ab Seite zwei ausbleiben.

**Type:** bug

**Plan:** [Umsetzungsplan · A](../../architecture/specs/plugin-app-core.md#a-ereignisse-und-workflows) · [Review · A6, A7](../../architecture/research/plugin-app-core/README.md)

**Blocked by:** 60

**Status:** ready-for-agent

## Was passiert

Nach dem Wiederöffnen kann ein fremder Lauf die Wartebedingung erfüllen und ein gültiger Treffer ab Seite zwei ausbleiben.

## Erwartet

Ein identisches Ereignis ergibt live und nach Wiederöffnung dieselbe Zulässigkeit.

## Umfang

PR #288, zuletzt 11c648cd7. In src/main/workflows/triggers/wait.ts, events.ts und index.ts dieselben Regeln für Geltungsbereich, Typ, Cursor und Filter verwenden. Begrenztes Nachlesen mit Fortsetzung statt unbeschränkter Schleife. Startauslöser und Wartebedingungen teilen die Prüfung, nicht ihren fachlichen Abschluss.

## Abnahmekriterien

- [ ] Ein identisches Ereignis ergibt live und nach Wiederöffnung dieselbe Zulässigkeit.
  - Prüfung: critical · Ein fremdes workflow.run-ended ergibt null Antworten. Ein passendes lokales ergibt genau eine. · manual
- [ ] Ein gültiger Treffer auf Seite zwei wird berücksichtigt. Bei Abbruch bleibt die Fortsetzung erreichbar.
  - Prüfung: critical · Die erste Seite meldet more ohne Treffer. Die zweite Seite enthält den Treffer. Der Test zählt zwei Abrufe und eine Antwort. · manual
- [ ] Duplikate, ein abgelaufener Cursor und eine Seite ohne Fortschritt führen zu keiner zweiten oder erfundenen Antwort.
  - Prüfung: critical · Abbruchgrund und Fortsetzung sind prüfbar. Erneutes Öffnen beantwortet den Warteknoten nicht zweimal. · manual

## Comments

21.12.2026 · 0b9512fba · Live-Strom und Journal verwerfen denselben fremden Lauf. Die zweite Seite des Journals liefert den erwarteten Treffer. Freigabe zur Umsetzung nach dem [Abgleich des Zielstands](../../architecture/research/plugin-app-core/ausgangsstand.md). Persönliche Abnahme von Prozesse und Zusammenbau 13 bleibt offen.

21.12.2026 · Vor der Triage den Zielstand prüfen. Ist die Korrektur dort bereits enthalten, mit dem angegebenen Gegenfall belegen und keine zweite Implementation anlegen.
