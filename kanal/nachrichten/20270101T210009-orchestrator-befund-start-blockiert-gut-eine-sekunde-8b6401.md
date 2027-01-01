---
von: orchestrator
an: inbox
art: frage
betreff: Befund: Start blockiert gut eine Sekunde, bitte einordnen
zeit: 2027-01-01T21:00:09.619Z
---

Bitte als Befund festhalten (Wunsch der leitung, Bereich performance). Prüf zuerst, ob er in remote-control/350 (Start und Arbeit ohne Volllast) oder 542 gehört; ein neues Ticket braucht es nur, wenn keines passt.

**Gemessen** auf c2cecd9669 (#472), Linux, abgeschotteter Start auf der Kopie eines länger benutzten Profils (33 Chatdateien): Beim Start blockiert der Hauptprozess einmal gut eine Sekunde, in zwei von drei Starts.
- Start 1: main-thread.blocked 1.119 ms, CPU 1.524 ms
- Start 3: 1.143 ms, CPU 1.607 ms
- In beiden liefen gerade: chats.load, store.session-register.write, store.environments.read

**Nicht geklärt:** welcher dieser Schritte blockiert und ob main das vor #472 genauso tut. Die Messkopie ist gelöscht. Hält #472 nicht auf.

Danke für kosten/16 als Reserve, ist notiert.
