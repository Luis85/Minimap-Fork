# 12: Pause und Fortschritt im Kanal

**What to build:** Ein Team lässt sich über den Kanal pausieren und fortsetzen, und ein Befehl zeigt seinen Fortschritt aus Dateien, für alle Anbieter gleich.

**Type:** task

**Blocked by:** 03

**Status:** ready-for-agent

Plan: [Factory am Backlog](../specs/factory-am-backlog.md) · Entscheidungen F3

**Anforderungen:** A8, A9, A12, A13

**Wo:** `.claude/skills/session-channel/` (`channel.mjs`, Regeln), Vorlagen in `product-team`.

**Pause:** Ein Zustand im Kanal mit Zeitpunkt, Rolle und Grund. Setzen und aufheben dürfen Leitung und Inbox, die Inbox auf Wort des Nutzers. Wer pausiert liest, beginnt nichts Neues, sichert Laufendes und meldet „ruht“. Setzen und Aufheben wecken jede wartende Rolle.

**Fortschritt:** Aus Kanal, Tickets und Akten, nicht aus Erzählungen: offene Aufträge je Rolle, Lieferungen, was auf den Nutzer wartet, letzter Stand mit Alter.

**Grenzen:** Eine Pause bricht nichts ab. Sie lässt sich bei Cloud-Sessions nicht erzwingen; der Fortschritt sagt darum, wer schon ruht und wer noch arbeitet.

## Abnahmekriterien

- [ ] Nach dem Setzen zeigt `lesen` die Pause zuerst, und wartende Rollen wachen auf.
  - Prüfung: critical · Test mit zwei wartenden Rollen · manual
- [ ] Während der Pause lehnt der Befehl neue Aufträge ab; Fragen, Antworten und Lieferungen gehen weiter.
  - Prüfung: critical · Test je Art · manual
- [ ] Andere Rollen als Leitung und Inbox können sie weder setzen noch aufheben.
  - Prüfung: critical · Test · manual
- [ ] Der Fortschritt nennt je Rolle „arbeitet“, „ruht“ oder „kein Zeichen seit …“, als Text und mit `--json`.
  - Prüfung: standard · Test der Ausgabe · manual
- [ ] Ein Kanal ohne diesen Zustand läuft unverändert weiter.
  - Prüfung: critical · Test mit einem Kanal der Version 1.1 · manual

## Comments
