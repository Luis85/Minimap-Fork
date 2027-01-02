# 104: Der Autopilot sagt, wenn die Folge der Tickets nicht gilt

**What to build:** Wer Tickets geordnet hat, sieht beim Autopiloten, wenn die Folge gerade nicht gilt oder eine Zeile darin kein Ticket nennt.

**Type:** task

**Blocked by:** 101

**Status:** ready-for-agent

## Befund

Zwei offene Punkte aus der Prüfung von 101 (Fork #56), beide P3:

- Ist `.minimap/ticket-order.json` unlesbar oder aus einer neueren Fassung, startet der Autopilot nach der Ordnung von Epic, Feature und Nummer weiter. So ist es entschieden. Der Hinweis steht aber nur im Feature Backlog, nicht dort, wo man dem Autopiloten zusieht.
- Eine von Hand geschriebene Zeile, die kein Ticket nennt, etwa `a/02-titel`, wird ohne Meldung übersprungen und fällt beim nächsten Ordnen heraus.

## Abnahmekriterien

- [ ] Gilt die Folge nicht, steht der Grund in der Ansicht des Autopiloten, mit denselben Worten wie im Feature Backlog, auch am Handy. Gilt sie wieder, verschwindet er.
  - Prüfung: standard · Komponententest je Oberfläche
- [ ] `board.ticket-order` nennt die Zeilen, die kein Ticket nennen; der Hinweis zeigt sie.
  - Prüfung: standard · Vertragstest und Komponententest
- [ ] Beim Ordnen stehen herausgefallene Zeilen in der Antwort. Keine verschwindet ohne Meldung.
  - Prüfung: critical · Vertragstest je Aufrufer

## Comments

- 2027-01-02, angelegt von der Inbox der Factories.
