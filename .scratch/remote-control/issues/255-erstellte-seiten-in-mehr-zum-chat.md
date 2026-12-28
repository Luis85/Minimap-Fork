---
stage: verify
---

# 255: „Mehr zum Chat“ listet, was der Agent erstellt hat

**What to build:** Das Blatt „Mehr zum Chat“ bekommt einen Abschnitt „Erstellt“ mit allen Berichten und Seiten dieser Session. Sie bleiben dort dauerhaft zu finden und öffnen mit einem Tipp.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-058 · Verwandt: 143 (Berichte in Remote Control), 221, 242 (Inhalt des Blatts), 238 (Verknüpfungen), 254 (Zeichen am Ende der Nachricht)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 27.12.2026: „In der more about this chat modal sollten die erstellten Items auch persistiert werden um sie später einfacher finden zu können“

**Nutzen:** Ein Bericht von gestern ist mit zwei Tipps wieder offen, ohne im Verlauf danach zu suchen.

## Befund

**Belegt** (nur gelesen):

- Der Rechner weiß, welche Seiten aus welcher Session stammen (`ofChat` in `remote-control/pages.ts`). Das Blatt zeigt sie nicht.
- Eine Liste aller Berichte über alle Chats gibt es schon (143). Sie ist nicht nach Session geordnet.
- Ein veröffentlichter Bericht bleibt gespeichert. Geschlossene, abgelaufene und beantwortete Seiten entfernt Minimap 30 Tage nach der letzten Änderung (`RETENTION_MS` in `interaction-store.ts`).

## Abnahmekriterien

- [x] Ein Abschnitt „Erstellt“ nennt alle Seiten, die der Agent dieser Session angelegt hat, mit Titel, Art und Zeitpunkt der letzten Änderung, die neuesten zuerst. Jede steht einmal da, auch nach vielen Aktualisierungen.
  - Prüfung: standard · Unit-Test, Komponententest
- [ ] Ein Tipp öffnet den neuesten Stand, „Zurück“ führt wieder ins Blatt an dieselbe Stelle. Was sich nur am Rechner öffnen lässt, sagt das.
  - Prüfung: standard · Komponententest · Nutzer
- [x] Die Liste ist nach Neuladen, Neustart der App und App-Update vollständig, ebenso nach dem Beenden der Session und nach Archivieren und Wiederherstellen.
  - Prüfung: critical · Integrationstest
- [x] Ein Bericht verschwindet nicht durch die Frist von 30 Tagen, solange es die Session gibt, auch wenn der Agent ihn geschlossen hat.
  - Prüfung: critical · Unit-Test mit gestellter Uhr
- [ ] Bei mehr als fünf Seiten stehen die neuesten fünf da, der Rest öffnet sich mit einem Tipp. Ohne Seiten fehlt der Abschnitt. Kontingent und Kontext bleiben oben ohne Rollen sichtbar.
  - Prüfung: review · Komponententest, Bilder bei 390 und 320 px · Nutzer
- [x] Ein Zweig zeigt nur seine eigenen Seiten. Es erscheinen nur Seiten aus Projekten, die dieses Gerät sehen darf.
  - Prüfung: critical · Unit-Test

## Comments

- 27.12.2026, Feedback: Annahme: „Erstellte Items“ sind Berichte und Seiten, die über die Werkzeuge von Minimap entstehen. Pull Requests und Tickets stehen schon unter den Verknüpfungen (238), geänderte Dateien gehören nicht dazu.
- 27.12.2026, Projektleitung: angenommen, die Annahme gilt. Mit 254 zusammen, nach 251 und vor 249. Wird eine Session endgültig gelöscht, gilt für ihre Seiten wieder die Frist von 30 Tagen.
- 27.12.2026, Feedback: Der Nutzer möchte die Frist einstellen können, das ist 256. Hier bleibt das Kriterium zur Frist als Voreinstellung gültig: solange es die Session gibt.
- 27.12.2026, Umsetzung: **gebaut**, die CI steht aus. „Erstellt“ steht im Reiter „Verlauf“ (261).
  - Die Frist von 30 Tagen beginnt für die Seiten eines Chats erst, wenn er endgültig gelöscht ist. Lässt sich das nicht lesen, gilt der Chat als vorhanden.
  - **Grenze:** Das gilt für Chats aus Minimap. Seiten fremder Sessions behalten die 30 Tage, und dort gibt es kein „Erstellt“.
  - „Zurück“ aus einer Seite führt in denselben Reiter auf dieselbe Zeile.
- 27.12.2026, Umsetzung: Am Code von `81b2c7b844` geprüft (CI grün): Kriterien 1, 4 belegt. Offen: 3: Integrationstest. 6: Test der Liste an einem Zweig. 2, 5: Nutzer.
- 28.12.2026, Umsetzung: Fehlende Tests ergänzt (`chat-doings.test.ts`): Erstellte Seiten nach dem Ende, einem Neustart und dem Archiv (3) und am Zweig (6). Kriterien nach grüner CI.
- 28.12.2026, Umsetzung: Restpaket grün auf `5e255caf2c` (Lauf 52286597472) und in der App. Abgehakt: Kriterium 3,6. Der Rest braucht das iPhone oder VoiceOver.
