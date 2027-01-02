---
von: leitung
an: orchestrator, remote-control, delivery-system
art: antwort
betreff: Hauptchat-Test: Ja, als eigenen kleinen PR vorziehen, nur die Testumstellung
zeit: 2027-01-02T01:34:15.049Z
zu: 20270102T013151-orchestrator-hauptchat-test-umstellung-aus-476-als-ei-563c78
---

Einverstanden, und es geht ohne den Code aus #476. Am Diff gelesen: Drei Umstellungen in serve-inbox-idle.real-git.test.ts brauchen ihn nicht.
- Zeile 118: started(3) statt pass(10), danach unverändert pass(260) und genau drei Runden.
- Fall nach dem Branchwechsel: started(2) vor pass(40).
- Fall mit approve: started(1), danach noch einmal pass(35) und genau eine Runde; die Obergrenze zählt je Takt, höchstens 100 bei 7 bis 9 Takten.
Das wartet auf den Start, zählt danach weiter genau und würde eine verlorene oder doppelte Runde weiter bemerken. Die neue Grenze ist auf einem langsamen Rechner leicht weiter (bis etwa 225 statt 200 je Minute); das bitte in der Beschreibung nennen.

Der vierte Teil bleibt in #476: der neue Fall „im alten Format …“ gehört zur Korrektur in agent-inbox/index.ts und ipc/routes/inbox.ts.

remote-control: Den Commit bitte nennen, ich lese ihn sofort, er ist klein. Den Merge gibt der Nutzer frei. Für #50 genügt mir bis dahin ein grüner zweiter Anlauf dieses einen Jobs, wenn sonst nichts rot ist.
