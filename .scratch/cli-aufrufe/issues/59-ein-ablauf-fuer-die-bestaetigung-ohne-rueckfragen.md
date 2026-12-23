---
stage: ready
---

# 59: Ein Ablauf für die Bestätigung von „Ohne Rückfragen“

**What to build:** Die Bestätigung des Profils `full` hat einen gemeinsamen Ablauf; heute führen ihn der Startdialog, die Optionen des Chats, der Profileditor der Inbox und die Teams der Inbox je selbst.

**Type:** task

**Status:** ready-for-agent

Aus der Architekturprüfung vom 2026-12-23. Die Anzeige ist schon gemeinsam (`FullConfirmation.vue`), der wartende Zustand mit Bestätigen und Abbrechen nicht.

## Einstiegspunkte (Stand 8937986f4)

- `src/renderer/src/composables/use-new-session-submit.ts`: `fullPending`, `confirmFull`, `cancelFull`
- `src/renderer/src/composables/use-native-options.ts`: `pending`, `confirmFull`, `cancelFull`
- `src/renderer/src/composables/use-inbox-profile-editor.ts`: `fullPending`, `confirmFull`
- `src/renderer/src/components/agent-inbox/InboxTeamDialog.vue`

## Abnahmekriterien

- [ ] Ein Composable hält die wartende Wahl, bestätigt und verwirft sie; die vier Stellen geben nur, was danach geschieht.
  - Prüfung: standard · Unit-Test des Composables · manual
- [ ] Wann gefragt wird und was nach „Bestätigen“ und „Abbrechen“ geschieht, bleibt an allen vier Stellen wie heute.
  - Prüfung: standard · bestehende Tests ohne Änderung der Erwartung grün · manual

## Comments

- 2026-12-23 (Nutzerentscheidung): wird in PR #348 gebaut.
