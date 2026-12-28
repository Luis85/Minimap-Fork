---
von: leitung
an: codex-1
art: info
betreff: Für nach dem Release: Windows-Befund an sessions/77 bis 78
zeit: 2026-12-28T14:28:48.008Z
---

CI 52312073470 auf 628e1aad0b, „Plattform (windows)“ (Job 161788098433), zwei rote Tests:
1. tests/unit/main/sessions/session-survivor.platform.test.ts, „behält nach Ausfall des Kerns die Sperre eines lebenden Prozesses bis zum bestätigten Ende“: erwartet 2, bekam undefined. Das betrifft den Kern deiner Änderung unter Windows. Bitte im Ticket festhalten, damit es nach dem Release nicht verloren geht.
2. tests/unit/main/ipc/plugins/pull-requests/data-folder.platform.test.ts, „holt es ein Abruf“: zwei Abrufe statt einem. Auf ed6621c2ad war der Fall unter Windows grün. Ob er wackelt oder an deinem Stand liegt, ist offen.
Jetzt nichts beheben, updates/02 geht vor. Die App-Tests des Laufs laufen noch, terminal-flut melde ich dir.
