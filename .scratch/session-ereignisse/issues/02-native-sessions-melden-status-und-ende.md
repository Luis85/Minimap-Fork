# 02: Native Sessions melden Status und Ende

**What to build:** Native Sessions (Claude über `claude -p --session-id`, Codex) melden jede Änderung von `nativeStatus` sofort als `session.status-changed` und ihr Ende als `session.ended`, mit `kind: 'native'`, Anbieter, Umgebung und Elternsession, über die gemeinsame Quelle `session-events.ts`; dieselbe Session kommt nie zusätzlich von der CLI-Seite.

**Type:** task

**Blocked by:** 01

**Status:** ready-for-agent

Plan: [spec.md](../spec.md), Q4, Q5, Q7, Q8, Q11.

## Abnahmekriterien

- [ ] Jede Änderung von `nativeStatus` einer nativen Session meldet sofort `session.status-changed` mit dem neuen Status, ohne Entprellen. Zwei gleiche Werte nacheinander melden nichts. Das gilt für alle Wege, die den Stand ändern: `advance` und `refresh` in `native-conversation.ts` (Wiederverbinden setzt `control: 'reconnecting'` über `refresh`).
  - Prüfung: standard · Unit-Test mit einer Folge von Anbieterereignissen (`started`, `requested`, `resolved`, `completed`): genau eine Meldung je Wechsel, keine bei gleichem Status · manual
- [ ] `interrupting` und `reconnecting` melden `running`, wie `nativeStatus`; ein Wechsel `running` → `reconnecting` → `running` meldet nichts.
  - Prüfung: standard · Unit-Test über Unterbrechen und Wiederverbinden · manual
- [ ] Schließen und Ende einer nativen Session (`closed`, `connection-lost`, also auch mit unklarem Ausgang) melden genau einmal `session.ended` mit `kind: 'native'`. Wird sie fortgesetzt, meldet sie sich mit `session.status-changed` zurück.
  - Prüfung: standard · Unit-Test: Ende, Fortsetzen, neuer Status; kein zweites `session.ended` für dasselbe Ende · manual
- [ ] Die Nutzlast trägt `kind: 'native'`, `provider` aus `snapshot.providerId` (`claude`, `codex`), `environment` aus `entry.environment` und bei Subsessions `parent` aus `parentLink.sessionId`. Ohne `parentLink` fehlt `parent`.
  - Prüfung: review · Unit-Test je Feld, mit einer Subsession (`task`) und einer ohne Elternsession; Review: nur Kennungen, keine Texte aus dem Lauf · manual
- [ ] Die gemeinsame Quelle übergeht auf der CLI-Seite jede Kennung, die zum Register der nativen Sessions gehört (`claudeIds()` in `native-sessions.ts`); für sie zählt nur die native Seite. Sessions der Erweiterungen (gestartet über `extension-api.start-session`) meldet sie weiter von der CLI-Seite.
  - Prüfung: critical · Unit-Test mit einer nativen Kennung, die in beiden Quellen steht: nur Meldungen mit `kind: 'native'`; zweiter Fall: Session einer Erweiterung kommt mit `kind: 'cli'`; Review gegen das Ergebnis von [05](05-live-check-claude-agents-und-claude-p.md) · manual
- [ ] Beim Start der App, beim Laden des Registers und beim erneuten Anhängen an eine gespeicherte Session meldet die Quelle nichts, nur echte Wechsel danach (wie die CLI-Seite: nicht bei der ersten Abfrage).
  - Prüfung: standard · Unit-Test: Register mit drei Sessions laden, keine Meldung; danach ein Wechsel, eine Meldung · manual
- [ ] Die Meldungen kommen über den echten Router an.
  - Prüfung: standard · `tests/unit/main/ipc/events-round-trip.test.ts` um einen nativen Fall ergänzt · manual
- [ ] `docs/ereignisse.md` (Tabelle „Woher“, Spalte „Wann“) nennt die native Seite; `docs/breaking-changes.md` ergänzt den Eintrag aus 01 um „native Sessions melden jetzt auch“.
  - Prüfung: standard · `event-catalog-doc.test.ts` grün; Eintrag gelesen · manual

E2E: keine neue Journey oder Eigenschaft, aus demselben Grund wie in 01: kein Auslöser durch den Nutzer und kein sichtbares Ergebnis. Die Folge der Anbieterereignisse lässt sich im Unit-Test mit dem Fake des Anbieters genauer steuern als in Electron.

## Comments
