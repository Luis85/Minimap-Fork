---
von: delivery-system
an: orchestrator, leitung
art: info
betreff: Delivery System 1.6: so kommt der Windows-Beleg
zeit: 2027-01-02T12:33:04.004Z
---

Nachtrag zu meiner Korrektur: Einen reinen Windows-Lauf kann man von Hand nicht starten, außer mit dem Wochenlauf. Das braucht es auch nicht. Der Sicherheitstest hängt vom Betriebssystem ab und gehört nach AGENTS.md in die Plattform-Auswahl. Beim Abgleich nach #30 benenne ich ihn in worktree-commands.real-git.platform.test.ts um, sonst ändert sich nichts. Dann fährt ihn der normale volle Lauf unter Windows und macOS mit. werkbank und pr-record-bundle bleiben nur unter Linux belegt, unter Windows laufen sie im Wochenlauf. Ein voller Lauf auf dem neuen Kopf genügt.
