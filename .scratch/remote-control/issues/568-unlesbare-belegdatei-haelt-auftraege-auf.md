# 568: Eine unlesbare Belegdatei hält Aufträge mit Anhang dauerhaft auf

**What to build:** Ist die Belegdatei eines Chats beschädigt, gehen Aufträge mit Anhang wieder, und der Nutzer erfährt, was geschehen ist.

**Type:** bug

**Status:** ready-for-agent

## Befund

`chat-command-receipts.ts:126`: Ist die Datei unlesbar, scheitern in diesem Chat Aufträge mit Anhang dauerhaft und ohne Hinweis. Gefunden in der Prüfung des Hauptprojekts #472, Schwere P3. Vorschlag: beiseitelegen und neu beginnen, wie bei den anderen Dateien der App (`docs/breaking-changes.md`).

Die Belege verhindern, dass ein wiederholter Auftrag zweimal beginnt. Nach dem Beiseitelegen fehlt dieser Schutz für alte Aufträge; das muss der Weg berücksichtigen.

## Abnahmekriterien

- [ ] Eine beschädigte Datei wird unter einem anderen Namen aufgehoben, nie gelöscht, und danach gehen Aufträge mit Anhang wieder.
  - Prüfung: critical · Unit-Test
- [ ] Ein Auftrag aus der Zeit davor beginnt nicht ein zweites Mal ohne Rückfrage.
  - Prüfung: critical · Unit-Test: derselbe Auftrag kommt nach dem Beiseitelegen noch einmal
- [ ] Eine Datei aus einer neueren Fassung bleibt unverändert.
  - Prüfung: critical · Unit-Test
- [ ] Der Nutzer sieht einmal einen Hinweis, auch am Handy.
  - Prüfung: standard · Komponententest je Oberfläche

## Comments

- 2027-01-02, angelegt von der Inbox der Factories.
