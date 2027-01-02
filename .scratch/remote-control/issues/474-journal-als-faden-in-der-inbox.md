# 474: Jedes Journal ist von selbst ein Faden in der Inbox

**What to build:** Richtet der Nutzer an einer Session ein Journal ein, erscheint es ohne weiteres Zutun als Faden in der Inbox. Jeder Eintrag steht dort wie eine Nachricht der Session, und der Nutzer kann darauf antworten.

**Type:** task

**Blocked by:** 471

**Status:** needs-triage

Meldung: FB-171 · Verwandt: 471 (Journal führen), 472 (Journale ansehen), 473 (eigenes Schema), 272 (Eventlog in der Inbox), agent-inbox (Fäden in `.minimap/chats/`)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 30.12.2026: „Ein Journal soll ausserdem automatisch ein thread in der inbox werden“

**Nutzen:** Neues aus allen Journalen an der Stelle, die der Nutzer ohnehin liest, mit der Möglichkeit, direkt zu reagieren.

## Befund

**Belegt** (nur gelesen, 30.12.2026):

- Ein Faden der Inbox ist ein Ordner in `.minimap/chats/` mit `thread.md` und einer Datei je Nachricht. Nachrichten sind unveränderlich, eine Korrektur ist eine neue Nachricht (`docs/agents/agent-inbox.md`). Einträge eines Journals ändern sich dagegen, etwa ihr Stand.
- Eine Nachricht an einen Agenten kann in der Inbox einen Auftrag auslösen. Ein Eintrag im Journal darf das nicht.
- Für die Inbox ist entschieden, was den Nutzer ruft: Fragen, Entscheidungen, Freigaben und kritische Fehler zählen einzeln, Routine bleibt ruhig (`agent-inbox/specs/agent-inbox-v2.md`, Q47).

## Vorschlag

Der Faden wird aus dem Journal abgeleitet, nicht als zweite Kopie nach `.minimap/chats/` geschrieben. So gibt es nur einen Stand, und eine Änderung am Eintrag ist sofort auch im Faden zu sehen.

## Annahmen

- Eine Antwort im Faden geht als Nachricht des Nutzers an die Session, die das Journal führt, mit Bezug auf den Eintrag. Sie ändert den Eintrag nicht selbst; das tut der Agent.
- Neue Einträge machen den Faden ungelesen. Zur Zahl an der Inbox zählen nur offene Fragen an den Nutzer.
- Der Faden lässt sich stummschalten und archivieren. Das Journal bleibt davon unberührt.

## Abnahmekriterien

- [ ] Mit dem Einrichten eines Journals steht sein Faden in der Inbox, am Rechner und am Handy, mit Titel des Journals, führender Session und einem Zeichen, das ihn von anderen Fäden unterscheidet. Bestehende Journale bekommen ihn auch.
  - Prüfung: standard · Integrationstest · Nutzer
- [ ] Jeder Eintrag erscheint einmal, der Zeit nach, mit Kennung, Titel und Stand. Änderungen aktualisieren ihn an seiner Stelle; dass er geändert wurde, ist zu sehen.
  - Prüfung: critical · Integrationstest · Nutzer
- [ ] Einträge und Änderungen im Journal starten keinen Agenten und stellen nichts zu.
  - Prüfung: critical · Integrationstest · manual
- [ ] Eine Antwort des Nutzers kommt genau einmal bei der führenden Session an und nennt die Kennung des Eintrags. Arbeitet die Session gerade, wartet die Antwort wie jede andere Nachricht.
  - Prüfung: critical · Integrationstest · Nutzer
- [ ] Im Faden antwortet nur der Mensch. Andere Agenten können das Journal lesen, der führenden Session aber nicht auf diesem Weg schreiben, auch nicht über MCP, CLI oder eine Datei in `.minimap/chats/`.
  - Prüfung: critical · Integrationstest je Weg · manual
- [ ] Ist die Session beendet oder gelöscht, bleibt der Faden lesbar und sagt statt des Eingabefelds, warum keine Antwort möglich ist.
  - Prüfung: standard · Komponententest · manual
- [ ] Viele Einträge kurz nacheinander ergeben höchstens eine Benachrichtigung. Zur Zahl an der Inbox zählen nur Einträge der Art „Frage“ an den Nutzer mit Stand „offen“. Das liest Minimap aus den Feldern, nie aus dem Text; ohne solche Felder zählt nichts.
  - Prüfung: review · Unit-Test · Nutzer
- [ ] Der Faden verschwindet nur mit dem Journal. Archivieren oder Stummschalten löscht keinen Eintrag.
  - Prüfung: critical · Integrationstest · manual
- [ ] Ist die Inbox abgeschaltet, funktioniert das Journal unverändert weiter.
  - Prüfung: standard · Integrationstest · manual

## Comments

- 30.12.2026, Feedback: Angelegt.
- 30.12.2026, Feedback: Nach den Vorgaben der Projektleitung ergänzt: Nur der Mensch antwortet, und Fragen zählen nach festen Feldern. Nach 0.1.2, nach 471, Clickdummy mit 472.
