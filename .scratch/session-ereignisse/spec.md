---
title: "Session-Ereignisse"
description: "Native Sessions melden ihren Status, ihr Ende und das Ergebnis eines Laufs über dieselben Ereignisse des Kerns wie die Sessions von Claude Code."
epic: "feature-backlog"
---

# Session-Ereignisse

**Konzept nach dem Grilling vom 2026-12-18 · Grundlage für die Umsetzung**

- Entscheidungen: unten (Q1–Q11).
- Grundsatzentscheidung: [ADR 0027](../../docs/adr/0027-ereignisse-als-typisierter-strom-mit-journal.md) mit dem Nachtrag vom 18. Dezember 2026.
- Vorarbeit: [erweiterungen/20](../erweiterungen/issues/20-ereignisse-vollstaendig.md) (Ereignisse vollständig und auf Englisch).

## Problem und Ziel

Die Ereignisse `session.status-changed` und `session.ended` kennen nur Sessions, die `claude agents --json` listet. Sie entstehen in `src/main/sessions/activity.ts` (`report`), aus einer Abfrage alle 2 Sekunden; *frei* gilt dort nach 5 Sekunden ohne Ausgabe. Native Sessions (Claude über `claude -p --session-id`, Codex) haben dieselbe Art von Kennung (`SessionId`, bei Claude die Kennung der CLI) und einen eigenen Status (`nativeStatus` in `src/shared/sessions/native-session.ts`: `needs-you`, `free`, `running`, `ended`). Er ändert sich, wenn der Anbieter etwas meldet (`advance` in `src/main/sessions/native-conversation.ts`), nicht durch Abfragen. Eine native Session kann nach dem Ende fortgesetzt werden. Erweiterungen, die CLI und das Journal sehen von all dem nichts. Wer wissen will, ob eine native Session wartet, müsste den Zustand abfragen und vergleichen; das wollte ADR 0027 vermeiden.

Ziel: Jede Session, gleich welcher Art, meldet ihren Status und ihr Ende über dieselben zwei Ereignisse. Native Sessions melden zusätzlich, wie ein Lauf ausging (`session.run-finished`). Alle `session.*` entstehen an einer Stelle, `src/main/sessions/session-events.ts`.

## Ausgangslage

- **Katalog:** `src/shared/contract/events/session.ts`. `session.status-changed` hat `{ sessionId, status: needs-you | free | running }`, `session.ended` hat `{ sessionId }`. Der Satz von `session.ended` nennt Claude Code („Claude Code no longer lists it“).
- **Eine Stelle je Ereignis:** `ORIGINS` in `tests/lint/ereignisse-des-kerns.test.ts` erlaubt je Ereignis genau eine Datei. Heute ist das für beide `session.*` `src/main/sessions/activity.ts`. Die Tabelle „Woher jedes Ereignis kommt“ in `docs/ereignisse.md` sagt dasselbe.
- **Native Sessions:** Register in `src/main/sessions/native-sessions.ts`. `claudeIds()` nennt die Kennungen der nativen Claude-Sessions. `parentLink.sessionId` (`src/shared/sessions/native-team.ts`) nennt bei Subsessions die Session, aus der sie entstanden (`task`, `review`, `handoff`, `fork`, `automation`). Der Anbieter steht als `providerId` (Marke `NativeProviderId` in `src/shared/sessions/native-values.ts`, Werte `claude`, `codex`) im Stand, die Umgebung als `entry.environment`. `lastRun.result` kennt `completed`, `interrupted`, `failed` (mit Grund), `unknown`.
- **Status beim Wiederverbinden:** `reconnect` in `native-conversation.ts` setzt `control: 'reconnecting'` über `refresh`, nicht über `advance`. `nativeStatus` zählt `interrupting` und `reconnecting` als `running`.
- **Ort einer CLI-Session:** `ListedAgent.cwd` wird in `TrackedActivity` zu `AbsolutePath` geprüft (`src/shared/sessions/listed-activity.ts`). Zu welcher Umgebung eine Session gehört, entscheidet die Liste der Sessions mit `isSessionInside` und den Worktrees der Umgebung (`src/main/sessions/session-list.ts`, `worktreeRootsOf` in `src/main/sessions/sessions.ts`).
- **Umgebung in Ereignissen:** `ticket.*` und `files.changed` tragen `environment` aus `src/shared/contract/events/define.ts` (Marke `AbsolutePath`, nicht leer, höchstens 4096 Zeichen).
- **Erweiterungs-API:** `extension-api.start-session` antwortet mit `asked`; die Kennung der gestarteten Session kommt mit `session.status-changed` (`src/shared/contract/extension-api.ts`).
- **Journal:** `parseJournalLine` (`src/main/adapters/event-journal/read.ts`) prüft jede Zeile gegen das Schema des Katalogs. Eine Zeile, die nicht passt, fällt weg.
- **Offen:** Ob `claude agents` Prozesse von `claude -p` listet, ist nicht belegt (Ticket [05](issues/05-live-check-claude-agents-und-claude-p.md)).
- **Andere Wortschätze:** Councils und die Mail zwischen nativen Sessions (`native-mail.ts`, `mail-*.ts`) haben eigene Zustände. Sie bekommen jetzt keine Ereignisse (Q7).

## Entscheidungen (Grilling 2026-12-18)

- **Q1 Dieselben Ereignisse, mit `kind`:** Native Sessions melden über `session.status-changed` und `session.ended`, nicht über eigene Namen. Neu und Pflicht in beiden Nutzlasten ist `kind: 'cli' | 'native'`. Die Sätze im Katalog werden neutral und englisch und nennen Claude Code nicht mehr (statt „Claude Code no longer lists it“). Die Änderung steht in `docs/breaking-changes.md`. Warum: Ein Abonnent will wissen, ob eine Session wartet, gleich wie sie läuft; zwei Namen für dasselbe Geschehen müsste jeder zusammenführen.
- **Q2 Anbieter:** Optional `provider` (eine Marke für die Kennung des Anbieters). CLI-Sessions tragen immer `claude`, native den Anbieter ihres Stands (`claude`, `codex`). Warum: Wer nur Codex-Sessions verfolgen will, soll nicht nachfragen müssen; optional, damit ein späterer Ursprung ohne Anbieter das Schema nicht bricht.
- **Q3 Eine Quelle:** Alle `session.*` entstehen in `src/main/sessions/session-events.ts`. Die Regel „eine Datei je Ereignis“ (`ORIGINS`) bleibt. `activity.ts` gibt seine Änderungen an diese Quelle weiter, statt selbst zu veröffentlichen; die nativen Sessions ebenso. Warum: ADR 0027 will eine Stelle je Ereignis, damit dasselbe Geschehen nicht zweimal mit verschiedener Nutzlast kommt; mit zwei Ursprüngen braucht es eine Stelle, die beide zusammenführt.
- **Q4 Native: sofort, ohne Entprellen:** Bei jeder Änderung von `nativeStatus` kommt sofort ein Ereignis. Zwei gleiche Werte nacheinander werden nicht wiederholt. `interrupting` und `reconnecting` zählen als `running`, wie in `nativeStatus`. Warum: Der Status kommt vom Anbieter und ist schon ein Ereignis; Abfragen und Entprellen braucht nur die CLI-Seite.
- **Q5 Ende und Fortsetzen:** Schließen und Ende einer nativen Session, auch mit unklarem Ausgang (Verbindung verloren), melden `session.ended`. Wird sie fortgesetzt, meldet sie sich mit `session.status-changed` zurück. Warum: Für einen Abonnenten zählt, ob die Session noch läuft; der Grund des Endes ist Zustand der Session, kein Ereignis.
- **Q6 Ergebnis eines Laufs:** Neues Ereignis `session.run-finished` mit `{ sessionId, kind, provider?, environment?, result: completed | interrupted | failed | unknown }`, vorerst nur für native Sessions; die CLI kennt kein Ergebnis eines Laufs. Kein Text zum Grund, keine Zahlen. Warum: „Der Agent ist fertig“ ist der häufigste Wunsch von Integrationen; der Grund eines Fehlschlags ist Inhalt und bleibt im Stand der Session in der App. Korrektur nach dem Review vom 18. Dezember 2026: Über die Erweiterungs-API ist er nicht lesbar, native Sessions fehlen in `sessions.list` und `sessions.status` ([06](issues/06-native-sessions-in-der-erweiterungs-api.md)).
- **Q7 Elternsession:** Optional `parent` (die `SessionId` der Elternsession aus `parentLink.sessionId`) in `session.status-changed`. Councils und Mail bekommen jetzt keine Ereignisse; dafür gibt es ein Ticket im Backlog ([04](issues/04-ereignisse-fuer-councils-und-mail.md)). Warum: Eine Integration soll Subsessions ihrer Session zuordnen können, ohne nachzufragen; Councils und Mail haben einen eigenen Wortschatz, der erst geklärt werden muss.
- **Q8 Umgebung:** Optional `environment` in `session.status-changed` und `session.run-finished`, wo sie bekannt ist, mit dem Schema `environment` aus `define.ts` wie bei `ticket.*` und `files.changed`. Für CLI-Sessions folgt sie aus `cwd`, wie die Liste der Sessions es tut (`isSessionInside`, `worktreeRootsOf`): die offene Umgebung, zu der der Ordner oder einer ihrer Worktrees gehört. Liegt `cwd` in keiner offenen Umgebung oder fehlt er, fehlt das Feld. Warum: Abonnenten filtern meist nach der Umgebung; eine eigene Regel neben der Liste der Sessions würde eine Session anders zuordnen als die Oberfläche.
- **Q9 Nur Kennungen, an alle:** Die Nutzlasten tragen nur Kennungen und Werte aus geschlossenen Listen (ADR 0027). Alle drei Ereignisse gehen an alle Arten von Verbindungen (`window`, `extension-host`, `local`) und ins Journal. Warum: Die Regel des Katalogs gilt unverändert; die Lint-Regel prüft sie.
- **Q10 Ort und Bau:** Neuer Bereich `.scratch/session-ereignisse/` („Session-Ereignisse“). Gebaut mit `implement-feature` auf einem eigenen Branch mit Pull Request. Nutzerentscheidung: Epic „erweiterungen“. `.minimap/workflow.json` kennt kein Epic mit dieser ID; der Bereich `erweiterungen` steht im Epic `feature-backlog`. Darum trägt dieser Bereich `epic: "feature-backlog"` und steht so neben `erweiterungen`. Warum: Die Ereignisse gehören zur Fläche der Erweiterungen, ändern aber die Sessions; ein eigener Bereich hält Spec und Tickets beisammen.
- **Q11 Keine Doppelmeldung:** Die gemeinsame Quelle übergeht auf der CLI-Seite Kennungen, die zum Register der nativen Sessions gehören (`claudeIds()`). Für sie zählt nur die native Seite. Sessions der Erweiterungen meldet sie weiter: Die Erweiterungs-API verlässt sich darauf, dass die Kennung einer gestarteten Session mit `session.status-changed` kommt. Ein Unit-Test nimmt eine native Kennung, die in beiden Quellen steht. Warum: Listet `claude agents` auch `claude -p`, käme dieselbe Session sonst zweimal, mit `kind: 'cli'` und `'native'` und verschiedenem Status. Ob das so ist, klärt [05](issues/05-live-check-claude-agents-und-claude-p.md); die Regel gilt in beiden Fällen.

## Nutzlasten

| Ereignis | Feld | Wert | Pflicht |
| --- | --- | --- | --- |
| `session.status-changed` | `sessionId` | `SessionId` | ja |
| | `status` | `needs-you`, `free`, `running` | ja |
| | `kind` | `cli`, `native` | ja |
| | `provider` | Kennung des Anbieters (Marke); CLI immer `claude` | nein |
| | `environment` | `environment` aus `define.ts` (`AbsolutePath`) | nein, wo bekannt |
| | `parent` | `SessionId` der Elternsession | nein, nur Subsessions |
| `session.ended` | `sessionId` | `SessionId` | ja |
| | `kind` | `cli`, `native` | ja |
| | `provider` | wie oben | nein |
| `session.run-finished` | `sessionId` | `SessionId` | ja |
| | `kind` | `cli`, `native` (vorerst nur `native`) | ja |
| | `provider` | wie oben | nein |
| | `environment` | wie oben | nein, wo bekannt |
| | `result` | `completed`, `interrupted`, `failed`, `unknown` | ja |

Alte Zeilen im Journal (vor dieser Änderung) haben kein `kind`. Damit sie beim Nachlesen nicht wegfallen, liest das Journal sie als `kind: 'cli'`: Vorher gab es nur CLI-Sessions. Das legt Ticket [01](issues/01-gemeinsame-quelle-session-events.md) fest.

## Nicht im Umfang

- Ereignisse für Councils und die Mail zwischen nativen Sessions: Backlog, Ticket [04](issues/04-ereignisse-fuer-councils-und-mail.md).
- Gründe eines Fehlschlags, Zahlen (Dauer, Token, Kosten), Texte aus dem Lauf: nicht im Ereignis (Q6, Q9).
- `session.run-finished` für CLI-Sessions: Die CLI kennt kein Ergebnis eines Laufs.
- Ein Ereignis für den Grund eines Endes (geschlossen oder Verbindung verloren): nur Zustand, kein Ereignis (Q5).
- Änderungen an Claude Code, Hooks oder dessen Konfiguration: keine.
- Neue Oberfläche: keine. Die Ereignisse ändern nichts an Liste, Baum oder Statusleiste.

## Tickets

| Nr. | Ticket | Hängt an |
|---|---|---|
| 01 | [Gemeinsame Quelle `session-events.ts`, `kind` und neutrale Sätze](issues/01-gemeinsame-quelle-session-events.md) | |
| 02 | [Native Sessions melden Status und Ende](issues/02-native-sessions-melden-status-und-ende.md) | 01 |
| 03 | [`session.run-finished` für native Sessions](issues/03-session-run-finished.md) | 02 |
| 04 | [Ereignisse für Councils und Mail](issues/04-ereignisse-fuer-councils-und-mail.md) | |
| 05 | [Live-Check: Listet `claude agents` Prozesse von `claude -p`?](issues/05-live-check-claude-agents-und-claude-p.md) | |
| 06 | [Native Sessions in der Erweiterungs-API](issues/06-native-sessions-in-der-erweiterungs-api.md) | 02 |
