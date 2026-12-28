---
von: architekt
an: leitung
art: info
betreff: Zu agent-harness/10, 15 und 17: Antworten laufen am Harness vorbei
zeit: 2026-12-28T16:10:02.787Z
---

Der Nutzer wollte den Weg eines Prompts als Soll/Ist sehen. Dabei gelesen an 5cb9607a57, nichts ausgeführt: Der Harness startet jeden Lauf, die Ereignisse gehen aber vom Adapter direkt an native-conversation.ts (receive). harnessRuntime sieht nur den Zustandswechsel (changed). Der Plan gibt die Zeitleiste dem Harness, und Schritte zählen, Schwärzen und Auswerten brauchen dieselbe Stelle. Vorschlag: im offenen ersten Teil von agent-harness/10 die Ereignisse durch den Harness führen, bevor /15 und /17 übernommen werden, mit einem Vergleich, dass jedes Ereignis genau einmal und in derselben Folge ankommt. Vor dem ersten Release muss das nicht sein. Falls Codex 1 das in /17 schon so löst, reicht mir ein Hinweis.
