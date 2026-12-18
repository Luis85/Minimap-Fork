# 03: `session.run-finished` für native Sessions

**What to build:** Ein neues Ereignis `session.run-finished` meldet, wie ein Lauf einer nativen Session ausging (`completed`, `interrupted`, `failed`, `unknown`), mit Kennung, Art, Anbieter und Umgebung, ohne Grund und ohne Zahlen.

**Type:** task

**Blocked by:** 02

**Status:** ready-for-agent

Plan: [spec.md](../spec.md), Q6, Q8, Q9.

## Abnahmekriterien

- [ ] Der Katalog hat `session.run-finished` mit `{ sessionId, kind, provider?, environment?, result }`, `result` aus `completed`, `interrupted`, `failed`, `unknown`, und einem neutralen englischen Satz (etwa „A run of a session finished.“). Es geht an `window`, `extension-host`, `local` und ins Journal.
  - Prüfung: standard · Lint-Tests `ereignisse-des-kerns` (Name, Satz, Nutzlast ohne Text und Zahl) grün · manual
- [ ] Es entsteht nur in `src/main/sessions/session-events.ts`; `ORIGINS` und die Tabelle „Woher“ in `docs/ereignisse.md` nennen die Stelle.
  - Prüfung: standard · Lint-Test grün · manual
- [ ] Jeder abgeschlossene Lauf einer nativen Session meldet genau einmal `session.run-finished` mit dem `result` aus `lastRun.result.kind`. Bei `failed` fehlt der Grund (`reason`); er bleibt über die API lesbar.
  - Prüfung: review · Unit-Test je Ergebnis; Review: kein Grund, keine Dauer, keine Token in der Nutzlast · manual
- [ ] Die Reihenfolge ist fest: zuerst `session.run-finished`, dann das `session.status-changed` des neuen Status (etwa `free`). Ein Lauf, der mit dem Ende der Session endet, meldet `session.run-finished` vor `session.ended`.
  - Prüfung: standard · Unit-Test der Reihenfolge, auch mit `connection-lost` während eines Laufs (`result: 'unknown'`, wenn der Anbieter nichts meldet) · manual
- [ ] Beim Laden des Registers und beim erneuten Anhängen meldet ein schon gespeicherter `lastRun` nichts.
  - Prüfung: standard · Unit-Test · manual
- [ ] CLI-Sessions melden kein `session.run-finished`.
  - Prüfung: standard · Unit-Test der Quelle: Meldungen von `activity.ts` erzeugen keins · manual
- [ ] Das Ereignis kommt über den echten Router an.
  - Prüfung: standard · `tests/unit/main/ipc/events-round-trip.test.ts` ergänzt · manual
- [ ] Doku: Katalog in `docs/ereignisse.md` neu erzeugt; `docs/breaking-changes.md` nennt das neue Ereignis (Weg: keiner nötig, es kommt nur etwas hinzu); Typenpaket neu geschrieben.
  - Prüfung: standard · `event-catalog-doc.test.ts` und `typenpaket.test.ts` grün · manual

E2E: keine, wie in 01 und 02.

## Comments
