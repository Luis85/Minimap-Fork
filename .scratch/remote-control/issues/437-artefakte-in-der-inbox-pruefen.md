# 437: Was ein Agent erstellt, steht als eigener Thread zur Prüfung in der Inbox

**What to build:** Legt ein Agent einen Bericht, ein Dokument oder einen Clickdummy an, steht dafür ein eigener Thread in einer eigenen Gruppe der Inbox. Dort sieht der Nutzer es an, nimmt es ab oder schreibt, was sich ändern soll.

**Type:** task

**Blocked by:** 436

**Status:** needs-triage

Meldung: FB-151 · Verwandt: 80 (Inbox am Handy), 206 (Daumen unter Antworten), 254 und 255 (erreichbar im Chat), 272 (Reiter der Inbox), 347 (Zahl am Reiter), 430 bis 432 (Fragen beantworten)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

„Wenn ein Agent ein solches Artefakt erstellt hat, möchte ich es als eigenen Thread in der Inbox in einer eigen Gruppe haben, um es reviewen zu können.“ (29.12.2026)

**Nutzen:** Was auf ein Urteil wartet, liegt an einem Ort, statt in vielen Chats gesucht zu werden. Die Rückmeldung landet bei dem Agenten, der es gebaut hat.

## Befund

**Belegt** (nur gelesen, 29.12.2026):

- Die Inbox am Handy hat die Gruppen „Braucht dich“, „Unterhaltungen“ und das Archiv (`inbox-list.ts`). Seiten der Agenten kommen darin nicht vor.
- Der Rechner kennt zu jeder Seite Chat, Anlage, letzte Änderung und Fassungen (`agent-pages.ts`). Einen Stand der Prüfung gibt es nicht.
- Offene Fragen eines Agenten bekommen mit 431 ihren Platz unter „Braucht dich“. Sie gehören nicht hierher.

## Abnahmekriterien

- [ ] Ein neues Artefakt erscheint von selbst als eigener Thread in der Gruppe „Zu prüfen“, mit Titel, Art, Projekt, Chat und Alter.
  - Prüfung: critical · Vertragstest, Komponententest · Nutzer
- [ ] Der Thread zeigt das Artefakt oben, öffnet es mit einem Tipp und führt zum Chat, aus dem es stammt.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Der Nutzer kann abnehmen oder Änderungen verlangen und dazu schreiben. Beides kommt als Nachricht in den Chat des Agenten, mit Verweis auf Artefakt und Fassung, auch wenn dieser gerade arbeitet oder ruht.
  - Prüfung: critical · Vertragstest je Zustand des Chats · Nutzer
- [ ] Gibt es den Chat nicht mehr oder ist er archiviert, sagt der Thread das vor dem Senden.
  - Prüfung: critical · Test
- [ ] Eine neue Fassung bleibt im selben Thread, macht ihn ungelesen und öffnet eine abgenommene Prüfung wieder. Mehrere Fassungen kurz nacheinander melden sich einmal.
  - Prüfung: critical · Test mit zehn Fassungen in einer Minute · standard
- [ ] Abgenommenes verlässt die Gruppe und bleibt im Archiv zu finden, solange die Aufbewahrungsfrist aus 256 läuft.
  - Prüfung: standard · Test
- [ ] Das Urteil gilt für die angesehene Fassung. Kam inzwischen eine neuere, sagt es die Seite vor dem Absenden.
  - Prüfung: critical · Test
- [ ] Eine Abnahme ist nur eine Nachricht: Sie erteilt keine Rechte, mergt nichts und schließt kein Ticket.
  - Prüfung: critical · Vertragstest
- [ ] Ein Gerät ohne Recht zum Schreiben sieht die Threads, kann aber nicht urteilen.
  - Prüfung: critical · Vertragstest
- [ ] Rechner und Handy, App und Server zeigen denselben Stand.
  - Prüfung: critical · Vertragstest
- [ ] Beim ersten Start mit dieser Fassung füllt der vorhandene Bestand die Gruppe nicht: Er gilt als geprüft.
  - Prüfung: standard · Test
- [ ] Vor dem Bau sieht der Nutzer einen Clickdummy von Gruppe und Thread und nimmt ihn an.
  - Prüfung: review · am Handy · Nutzer

## Offen

- Kommen auch Berichte in die Gruppe oder nur Dokumente und Clickdummys? Annahme bis zur Antwort des Nutzers: alle drei; Berichte stehen zusätzlich unter „Berichte“.

## Comments

- 29.12.2026, Feedback: angelegt aus FB-151. Annahmen: „Reviewen“ heißt abnehmen oder Änderungen verlangen. Der Name „Zu prüfen“ ist ein Vorschlag.
- 29.12.2026, Projektleitung: Vorschlag an den Nutzer: 0.1.1, zuerst ein Clickdummy. Es braucht den Antwortweg aus 431 und 432; einen zweiten bauen wir nicht. Bleibt bis zu seiner Antwort auf `needs-triage`.
- 29.12.2026, Projektleitung: **Vom Nutzer entschieden („accepted“): kommt in 0.1.1,** zuerst ein Clickdummy.
- 29.12.2026, Projektleitung: **Jetzt für 0.1.2 vorgesehen.** Laut Produkt hat der Nutzer dort mit „ja“ entschieden, dass 0.1.1 klein bleibt und die Wünsche fürs Handy direkt danach kommen.
