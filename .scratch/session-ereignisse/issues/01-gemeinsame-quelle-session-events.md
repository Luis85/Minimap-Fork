# 01: Gemeinsame Quelle `session-events.ts`, `kind` und neutrale Sätze

**What to build:** Alle `session.*` entstehen in `src/main/sessions/session-events.ts`; `activity.ts` gibt seine Änderungen dorthin, statt selbst zu veröffentlichen. Die Nutzlasten bekommen `kind`, `provider` und (für CLI-Sessions aus `cwd`) `environment`, die Sätze des Katalogs werden neutral, und Doku, ADR und Typenpaket ziehen nach.

**Type:** task

**Status:** ready-for-agent

Plan: [spec.md](../spec.md), Q1, Q2, Q3, Q8, Q9. [ADR 0027](../../../docs/adr/0027-ereignisse-als-typisierter-strom-mit-journal.md) mit Nachtrag vom 18. Dezember 2026.

## Abnahmekriterien

- [ ] `src/main/sessions/session-events.ts` ist die einzige Stelle, die `session.status-changed` und `session.ended` über `EventSink.publish` veröffentlicht. `activity.ts` ruft den Sink nicht mehr auf, sondern gibt jede Änderung aus `sessionChanges` an die Quelle; die Regeln von heute (nicht bei der ersten Abfrage, nicht nach einer Pause, nichts nach `dispose`) bleiben.
  - Prüfung: standard · Unit-Test der Quelle mit einem Fake des Sinks; bestehende Tests von `activity.ts` und `sessions-events.test.ts` bleiben grün · manual
- [ ] `ORIGINS` in `tests/lint/ereignisse-des-kerns.test.ts` nennt für beide `session.*` `src/main/sessions/session-events.ts`; dieselbe Zeile steht in der Tabelle „Woher jedes Ereignis kommt“ in `docs/ereignisse.md` und in `docs/architecture.md`, wo sie die Tabelle nennt.
  - Prüfung: standard · Lint-Test grün; Tabelle und `ORIGINS` stimmen überein · manual
- [ ] Im Katalog (`src/shared/contract/events/session.ts`) tragen beide Ereignisse das Pflichtfeld `kind: 'cli' | 'native'` und das optionale `provider` (eine Marke für die Kennung des Anbieters; die vorhandene `NativeProviderId` aus `native-values.ts` wiederverwenden, wenn ihr Schema in den Katalog passt). CLI-Sessions melden `kind: 'cli'` und `provider: 'claude'`.
  - Prüfung: standard · Unit-Test der Quelle: jede CLI-Meldung hat `kind: 'cli'` und `provider: 'claude'`; Lint-Regel der Nutzlast grün · manual
- [ ] `session.status-changed` trägt optional `environment` (Schema `environment` aus `src/shared/contract/events/define.ts`, wie `ticket.*` und `files.changed`) und optional `parent` (`SessionId`). Für CLI-Sessions folgt `environment` aus `cwd` nach derselben Regel wie die Liste der Sessions (`isSessionInside`/`worktreeRootsOf`): Die offene Umgebung, in deren Ordner oder Worktree `cwd` liegt; ohne `cwd` oder außerhalb jeder offenen Umgebung fehlt das Feld. `parent` bleibt bei CLI-Sessions leer.
  - Prüfung: review · Unit-Tests: `cwd` im Ordner, in einem Worktree, außerhalb, fehlend; dieselbe Hilfe wie die Liste der Sessions, keine zweite Regel · manual
- [ ] Die Sätze beider Ereignisse sind neutral und englisch und nennen Claude Code nicht (etwa „A session has a different status.“ und „A session no longer runs.“).
  - Prüfung: standard · Regel der Sprache in `ereignisse-des-kerns` grün; `event-catalog-doc.test.ts` grün · manual
- [ ] Alte Zeilen des Journals mit `session.*` ohne `kind` fallen beim Nachlesen nicht weg: `parseJournalLine` liest sie als `kind: 'cli'` (vorher gab es nur CLI-Sessions). Neue Zeilen ohne `kind` schreibt der Sink nicht.
  - Prüfung: critical · Unit-Test mit einer Zeile im Format vom 17. Dezember 2026 (als Fixture unter `fixtures/`), `events.since` liefert sie mit `kind: 'cli'`; Review: Ereignisse fallen nie still weg (ADR 0027) · manual
- [ ] Die Ereignisse kommen über den echten Router mit der neuen Nutzlast bei einem Abonnenten an.
  - Prüfung: standard · `tests/unit/main/ipc/events-round-trip.test.ts` um einen Fall mit `kind`, `provider` und `environment` ergänzt · manual
- [ ] `docs/ereignisse.md`: Katalog neu erzeugt (neue Sätze, Felder), Tabelle „Woher“ mit der neuen Stelle und dem Satz, dass die Quelle Meldungen der Abfrage (`activity.ts`) und der nativen Sessions zusammenführt.
  - Prüfung: standard · `event-catalog-doc.test.ts` grün · manual
- [ ] `docs/breaking-changes.md` hat einen Eintrag „Session-Ereignisse für jede Art von Session“ (session-ereignisse/01, Datum): neue Felder `kind`, `provider`, `environment`, `parent`, neue Sätze, Lesen alter Zeilen als `cli`, Weg für bestehende Erweiterungen und Leser des Journals (wer nur CLI-Sessions will, filtert nach `kind`).
  - Prüfung: review · Eintrag im Stil der anderen, mit Weg für bestehende Leser · manual
- [ ] Das Typenpaket `packages/extension-api/` ist neu geschrieben und kennt die neuen Felder.
  - Prüfung: standard · `tests/lint/typenpaket.test.ts` grün · manual
- [ ] `docs/adr/0027-…` hat den Nachtrag vom 18. Dezember 2026 (steht seit diesem Ticket; beim Bau prüfen, dass er zum Gebauten passt, sonst ergänzen, nicht umschreiben).
  - Prüfung: review · Nachtrag und Code widersprechen sich nicht · manual

E2E: keine neue Journey oder Eigenschaft. Ereignisse haben keinen Auslöser durch den Nutzer und kein sichtbares Ergebnis; der Weg über den echten Router ist im Round-Trip-Test belegt, die Regeln in den Lint-Tests (`docs/e2e-teststrategie.md`, „Was keine Journey ist“).

## Comments
