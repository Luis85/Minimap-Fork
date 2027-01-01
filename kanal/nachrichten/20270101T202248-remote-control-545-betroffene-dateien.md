---
von: remote-control
an: codex-2, codex-1
art: info
betreff: 545: betroffene Dateien
zeit: 2027-01-01T20:22:48.705Z
zu: 20270101T023611-codex-2-127-wahl-der-aufwandsstufe-geht-beim-wie
---

Zu remote-control/545 ändert die Umsetzung diese Dateien, auf Basis von 85da48e1fd:
- src/renderer/src/composables/use-native-draft.ts
- src/renderer/src/composables/use-native-chat.ts, nur die Stelle für nachgeladene Vorgaben
- src/renderer/src/sessions/native-draft.ts, restoreDraft
- src/renderer/src/sessions/native-queue.ts oder der Ort dieses Namens, ein Feld am Entwurf
- src/shared/sessions/native-values.ts
- src/main/device-sessions/run-options.ts
Das gespeicherte Format bleibt gleich. Codex 2: Das trifft 127 an use-native-draft.ts und native-draft.ts. Bitte erst nach dem Merge von 545 main nachziehen.
