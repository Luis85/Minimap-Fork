# 23: Lebensdauer und Rückfrage im Ansichts-Vertrag

**What to build:** Eine Ansicht erklärt, ob sie verdeckt montiert bleiben und ohne Neuaufbau umziehen will, beantwortet die Rückfrage beim Schließen und kann „braucht dich“ melden.

**Type:** task

**Blocked by:** 22

**Status:** ready-for-agent

Plan: [App-Rahmen als reine Hülle](../specs/app-rahmen-als-huelle.md) · Stufe 1 · Entscheidungen 12, 16, 17, 49

**Anforderungen:** A15, A16, A21

## Abnahmekriterien

- [ ] Die Erklärung „verdeckt montiert bleiben“ ist ein Wunsch innerhalb von ADR 0049: Gezeichnet sind höchstens der vordere Tab und der zuletzt gezeigte Workspace-Tab; was heute montiert bleibt, bleibt es.
  - Prüfung: standard · Unit-Test der Regel mit drei Tabs · test
- [ ] Einmalig ist der Inhalt, den der Typ benennt: Das Register lehnt ein zweites Zuhause für denselben Inhalt ab und führt zum ersten.
  - Prüfung: standard · Unit-Test mit zweimal demselben Inhalt · test
- [ ] Ein Wechsel des Tabs fragt nie; Schließen fragt über den Vertrag, und die Antwort der Ansicht entscheidet.
  - Prüfung: standard · Komponententest: Wechsel ohne Frage, Schließen mit Frage · test
- [ ] Meldet eine Ansicht „braucht dich“, zeigt der Rahmen es am Tab als Wort, in beiden Sprachen.
  - Prüfung: standard · Komponententest liest das Wort aus dem Katalog · test
- [ ] Gegenüber `main` ist keine `expect(`-Zeile in bestehenden Tests entfernt oder geändert, in Unit-Tests und E2E; erlaubt sind Importpfade und Mocks der Listen.
  - Prüfung: standard · `git diff main -- tests` zeigt keine entfernte oder geänderte `expect(`-Zeile · manual

## Comments

- 2026-12-24, geschnitten mit `slice-tickets` aus dem Plan „App-Rahmen als reine Hülle“.
- 2026-12-25, aus Ticket 13: Die Rückfrage heißt im Vertrag `leave`. Der Typ `LeaveDecision` aus `explorer/edit-guard` zieht in den Vertrag; damit fallen die Importe von `frame/view-transitions.ts` und `stores/leave-guards.ts` ([Importe ohne klare Stufe](../research/importe-ohne-stufe.md)).
