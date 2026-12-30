---
stage: verify
---

# 16: Sichtprüfungen, die nur ein Mensch bestätigt

**What to build:** Neben Skripten gibt es Checks, die ein Mensch ausführt, meist Sichtprüfungen. Er bestätigt oder lehnt ab, am Rechner oder am Handy. Agenten können es nicht.

Plan: [Lokale Checks](../spec.md), E9

**Type:** task

**Blocked by:** 15

**Status:** ready-for-agent

## Hinweise

- In der YAML-Datei steht statt `run` oder `checks` das Feld `confirm` mit dem, was zu prüfen ist. Genau eines der drei steht in der Datei.
- Übersetzt wird es in den menschlichen Schritt, den die Workflow Runtime schon hat (`human`). `workflows.answer` ist schon heute nur für Menschen (`callers: 'human'`). Keine neue Schrittart (E4).
- Vor dem Bau jeden Weg prüfen, auf dem ein Agent sonst zu einem Ergebnis käme: ungewisse Schritte klären, Testläufe, Neustart ab einem Prüfpunkt, eigene Workflows, die einen Check aufrufen.
- Eine Sichtprüfung in einer Gruppe wartet, ohne andere Checks aufzuhalten. Wartezeit zählt nicht als Laufzeit.
- Vor dem Bau der Ansicht Bilder zeigen, wie bei 14.

## Abnahmekriterien

- [x] Ein Check mit `confirm` zeigt am Handy und am Rechner, was zu prüfen ist, und endet mit „Bestanden“ oder „Durchgefallen“ durch den Menschen. Eine Notiz ist möglich.
  - Prüfung: critical · E2E in der gebauten App · manual
  - Beleg: test · `tests/unit/renderer/src/phone/Checks.test.ts`, E2E `check-am-handy-einrichten.e2e.mjs`; am Rechner über die gewohnte Entscheidung im Lauf (dort heißt es „Bestätigen“ und „Ablehnen“)
- [x] Kein Agent kann eine Sichtprüfung bestätigen oder ablehnen, über keinen Weg der Agenten-API. Anlegen, starten und lesen darf er sie; ein Versuch steht im Protokoll.
  - Prüfung: critical · Unit-Test über jeden Weg · manual
  - Beleg: test · `tests/unit/main/ipc/plugins/checks/phone.test.ts` (answer, reconcile, retry, intercept, fork, restart, `remote.order-check`, Dienst selbst), E2E: `human-only`; Protokollzeile: `tests/unit/main/agent-api/human-only.test.ts`
- [x] Am Handy braucht es dafür das Recht „Freigaben und Terminaleingaben“.
  - Prüfung: critical · Unit-Test · manual
  - Beleg: test · `tests/unit/renderer/src/phone/Checks.test.ts`, `tests/unit/main/remote-control/checks.test.ts`
- [x] Die Bestätigung gilt für genau den Commit und die Fassung, die der Mensch sah. Ein neuer Commit beendet die offene Prüfung und verlangt eine neue.
  - Prüfung: critical · Unit-Test · manual
  - Beleg: test · `tests/unit/main/ipc/plugins/checks/phone.test.ts` (Lauf und Fassung), `tests/unit/main/app/pull-request-autopilot/commit-checks.test.ts` (neuer Commit beendet einen wartenden Lauf)
- [x] Am Ergebnis steht, dass ein Mensch es gab, wann und zu welchem Commit.
  - Prüfung: standard · Unit-Test · manual
  - Beleg: test · `tests/unit/renderer/src/phone/Pulls.test.ts`, `tests/unit/shared/checks/results.test.ts`

## Comments

- 2026-12-30 · Aus dem Wunsch des Nutzers geschnitten (Wortlaut in der Spec, E8 und E9).
- 2026-12-30 · Gebaut. Neu in der Runtime ist nur das Urteil an einem Schritt für einen Menschen (`verdict: true` an einem Ausgabefeld) und der schmale Weg `judge` für Fenster und Handy. Checks bringen nichts Eigenes mit.
- 2026-12-30 · Der Nutzer hat die Ansicht der Sichtprüfung am Handy angenommen.
