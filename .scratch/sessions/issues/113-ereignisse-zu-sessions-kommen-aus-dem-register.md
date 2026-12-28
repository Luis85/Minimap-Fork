# 113: Ereignisse zu Sessions kommen aus dem Register

**What to build:** Jedes Ereignis `session.*` entsteht aus einer Änderung am Eintrag, genau einmal und für jede Art von Session. Eine zweite Quelle daneben gibt es nicht mehr.

**Type:** task

**Blocked by:** 99

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 5, [Paket 20](../../architecture/pakete/20-session-kern-zielbild.md) Schritt 4 · Entscheidungen 365, 372, 381

**Anforderungen:** A9, A22

`src/main/sessions/session-events.ts` vergleicht heute den nativen Stand und die Abfrage der CLI selbst, meldet `session.*` und schreibt nebenbei ins Register. Direkte Terminals von Codex und Gemini stehen im Register, lösen aber kein Ereignis aus. Abgetrennt aus 99. Ereignisse lesen Erweiterungen, Workflows, Inbox und die Benachrichtigungen.

## Abnahmekriterien

- [ ] `session.status-changed`, `session.run-finished` und `session.ended` kommen aus dem Strom des Registers. `ORIGINS` in `tests/support/event-origins.ts` nennt je Ereignis genau eine Stelle.
  - Prüfung: critical · `tests/lint/ereignisse-des-kerns.test.ts`; Suche nach `sink.publish` · manual
- [ ] Für native Sessions und Hintergrund-Terminals sind Folge und Nutzlast dieselben wie vorher, mit der festen Kennung aus 101. Laden und Umzug lösen kein Ereignis aus.
  - Prüfung: critical · Aufgenommene Folge je Anbieter vor und nach dem Umbau verglichen, auch mit `/clear` und Neustart · manual
- [ ] Direkte Terminal-Sessions melden Zustand und Ende wie jede andere. Einzelläufe und Shells melden kein `session.*`.
  - Prüfung: standard · Test je Art · manual
- [ ] Wer Ereignisse nachliest, bekommt nach einem Absturz weder eine Lücke noch eine Wiederholung.
  - Prüfung: critical · Test: Absturz zwischen Speichern und Senden, danach nachlesen · manual
- [ ] `docs/breaking-changes.md` und die Referenz der Ereignisse nennen, was neu dazukommt.
  - Prüfung: standard · Dokumente im Diff · manual

## Comments
