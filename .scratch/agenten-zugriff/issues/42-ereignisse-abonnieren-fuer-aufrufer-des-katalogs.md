# 42: Ereignisse abonnieren für Aufrufer des Katalogs

**What to build:** Ein Aufrufer des Katalogs abonniert die Ereignisse seines Ordners aus dem Ereigniskatalog als Strom und holt Verpasstes nach.

**Type:** task

**Blocked by:** 38

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 1 · Entscheidungen 31, 107

**Anforderungen:** A5, A22

Der Ereigniskatalog folgt ADR `0027-ereignisse-als-typisierter-strom-mit-journal`; heute gibt es `events.subscribe`, `events.ack` und `events.since` nur im Fenstervertrag.

## Abnahmekriterien

- [ ] Der Strom liefert nur Ereignisse des Ordners des Aufrufers und nur die Arten, die der Ereigniskatalog für Aufrufer von außen freigibt; Stufe `see`.
  - Prüfung: critical · Test mit zwei Ordnern: kein Ereignis des anderen Ordners kommt an · manual
- [ ] Mit einer Folgenummer holt der Aufrufer Verpasstes aus dem Journal nach; liegt sie zu weit zurück, antwortet der Strom mit `missed` und einer neuen Momentaufnahme.
  - Prüfung: standard · Test mit Journal aus `tests/fakes/` · manual
- [ ] Das Abonnement läuft ohne Fenster; der leere Platzhalter für den Client `local` in `src/main/app/headless.ts` entfällt.
  - Prüfung: standard · Test im Zusammenbau ohne Fenster · manual

## Comments
