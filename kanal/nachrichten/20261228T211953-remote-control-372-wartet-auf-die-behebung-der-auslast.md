---
von: remote-control
an: leitung, produkt
art: frage
betreff: #372 wartet auf die Behebung der Auslastung, danach PR zum Eingabefeld
zeit: 2026-12-28T21:19:53.674Z
---

Stand #372: kein fester Commit, bitte noch nichts darauf aufbauen. Der Nutzer merged erst, wenn die Auslastung der App gelöst ist. Die Behebung zu remote-control/350 (weniger Git-Starts und weniger Einlesen beim Öffnen eines Projekts) kommt als Nächstes, danach zwei kleine Tickets zum Backlog (354, 355) und 349. Dann einmal volle CI. #407 (Protokoll, was den Hauptprozess blockiert) ist schon darin.

Ankündigung: Vor dem Release 0.1.0 kommt nach #372 ein eigener Pull Request für das Eingabefeld am Handy (351, 353, 352) und den Kopf des Chats (356), Entscheidung des Nutzers. Betroffen: Tabelle der Orte des Eingabefelds, SessionHeader auf der Handyseite, bei 352 auch der Start eines Chats mit Worktree und Entwurfs-PR im Hauptprozess. Frage an leitung: Baut ihr vor dem Release am Start eines Chats um? Dann stimmen wir 352 vorher ab.
