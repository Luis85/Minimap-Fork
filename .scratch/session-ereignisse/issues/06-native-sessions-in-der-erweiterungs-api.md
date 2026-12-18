# 06: Native Sessions in der Erweiterungs-API

**What to build:** Native Sessions (Claude über `claude -p --session-id`, Codex) in `sessions.list` und `sessions.status` der Erweiterungs-API aufnehmen, oder ausdrücklich entscheiden, dass sie dort fehlen. Heute meldet `session.*` sie mit `kind: 'native'` (02, 03), aber eine Erweiterung kann zu dieser Kennung nichts nachlesen: `routeExtensionApi.sessions` (`src/main/ipc/routes/extension-api.ts`) listet über `environmentList`, das Kennungen aus dem Register der nativen Sessions ausblendet; Codex-Sessions stehen dort gar nicht; `client.sessions.status` antwortet für sie `unknown`. Damit ist auch der Grund eines Fehlschlags (`lastRun.result.reason`), den `session.run-finished` nicht trägt, für Erweiterungen nicht lesbar.

**Type:** task

**Status:** needs-triage — Backlog (Review vom 18. Dezember 2026)

Plan: [spec.md](../spec.md), Q6, Q11. Stellen heute: `src/main/ipc/routes/extension-api.ts` (`sessions`), `src/main/sessions/sessions.ts` (`environmentList`, `hiddenSessionIds`), `src/main/sessions/native-overview.ts`, `docs/erweiterungs-api.md` (Bereich `sessions`).

## Abnahmekriterien

- [ ] Ein Grilling klärt, ob `sessions.list` und `sessions.status` native Sessions führen, mit welchem `status` (Wörter wie in `session.*`), ob ein Feld wie `kind` oder `provider` dazukommt und ob der Grund eines Fehlschlags lesbar wird (als Wort aus einer geschlossenen Menge, ADR 0027), und was das für die Rechte der Erweiterungen heißt.
  - Prüfung: review · Jede Entscheidung als Q-Nummer mit Grund in `spec.md` · manual
- [ ] Je Entscheidung ein Ticket in diesem Bereich mit Kriterien und Prüfung; die Doku (`docs/erweiterungs-api.md`, `docs/ereignisse.md`, `docs/breaking-changes.md`) nennt den Stand.
  - Prüfung: standard · Tickets im Format von `docs/agents/issue-tracker.md` · manual

## Comments
