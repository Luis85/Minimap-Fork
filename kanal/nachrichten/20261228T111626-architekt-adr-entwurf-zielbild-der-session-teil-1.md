---
von: architekt
an: leitung
art: info
betreff: ADR-Entwurf Zielbild der Session, Teil 1 von 2
zeit: 2026-12-28T11:16:26.015Z
zu: 20261228T111250-leitung-zielbild-der-sessions-e365-bis-e375-steh-0ed625
---

ADR-Entwurf, Teil 1 von 2. Nummer und Dateiname vergibst du.

# Zielbild der Session: ein Chat ist eine Session

28. Dezember 2026 · Entwurf. Der Abschnitt „Entscheidung“ gibt Entscheidungen des Nutzers vom 28. Dezember 2026 wieder (E365 bis E375 im Plan Zielarchitektur, dazu seine Antworten zu Standardagent, Löschen und Kostengrenze). „Warum“ und „Verworfen“ stammen aus dem Gespräch mit dem Architekten und dem Code. Ersetzt in ADR 0034 und im Glossar den Satz „Ein Chat ist keine Session“, ändert E41, schärft E34, E50 und E89. Bestätigt ADR 0020 und A8, A24, E26, E72.

**Ausgangslage.** Seit sessions/68 führt ein Register jede Session. Drumherum passt das Bild nicht zusammen:

- Dieselbe Session gibt es in drei Modellen: Eintrag im Register, Zeile der Oberfläche, Stand des Chats.
- Sie entsteht auf fünf Wegen. Schon das Öffnen eines Chats legt eine leere an.
- Das Register führt auch Shells und Einzelläufe wie Commit-Vorschläge.
- „Chat“ heißt im Glossar das Gespräch der Inbox, in der Oberfläche auch die native Session.
- „Beendet“ und „fortsetzbar“ stehen nebeneinander, weil eine Session mit ihrem Prozess endet.
- Fremde Sessions findet Minimap nur durch Abfragen; anmelden können sie sich nicht.

**Entscheidung.**

- **Ein Chat ist genau eine Session (E365).** „Chat“ sagt die Oberfläche, „Session“ der Code. Die Inbox wird Post: Fäden zwischen dem Nutzer und Agenten, geantwortet wird aus der Session des Agenten (E366).
- **Feste Kennung, ein Anbieter (E372).** Die Kennung vergibt Minimap; die Kennungen des Anbieters sind eine Eigenschaft. Nach `/clear` bleibt es dieselbe Session. Ein anderer Anbieter ergibt eine neue, verknüpfte Session.
- **Drei Arten: nativ, Terminal, fremd.** Nativ und Terminal dürfen beim selben Anbieter wechseln, wenn nichts läuft. Leitplanken und Freigaben des Harness gelten nur nativ; im Terminal greift er nicht ein (E374).
- **Eine Session entsteht mit dem ersten Senden (E367).** Davor gibt es einen Entwurf ohne Session. Session und Auftrag entstehen zusammen oder gar nicht.
- **Lauf und Terminal sind eigene Objekte (E368, E369).** Eine Session hat beliebig viele Läufe; ein Lauf kann ohne Session stehen. Eine Shell ist ein Terminal ohne Session.
- **Genau ein Agent, fest (E370).** Ohne Wahl ist es der Standardagent mit der Kennung `minimap`; Erteilungen an `minimap` bleiben. Bestehende Sessions bekommen ihn beim Umzug. Der mitgelieferte Agent bleibt davon getrennt und erbt nichts (E89). Eine fremde Session hat keinen Agenten, bis der Nutzer sie übernimmt.
- **Eltern und Kinder (E371).** Hält der Nutzer eine Session an, halten auch ihre Kinder. Endet ihre Arbeit von selbst, arbeiten die Kinder zu Ende.
- **Ein Chat endet nicht von selbst (E374).** Er arbeitet, wartet oder ruht. Archivieren und Löschen nur durch den Nutzer. Beim Löschen bleiben Kinder und verlieren nur die Verknüpfung; das Gespräch beim Anbieter löscht Minimap nur, wenn der Nutzer es ausdrücklich mit auswählt.
- **Alle Angemeldeten sehen, einer schreibt (E373).** Fenster und Geräte zählen als der Nutzer, ihre Nachrichten reihen sich ein; er kann immer übernehmen. Ein anderer Aufrufer bekommt `session-busy`.
- **Fremde Sessions melden sich an (E373).** Ohne Anmeldung sind sie sichtbar und nur lesbar. Der Nutzer lässt ein Programm einmal je Projekt zu; dessen Sessions melden sich über MCP selbst an und beginnen mit Lesen. Übernimmt er eine, bleibt es derselbe Eintrag.
- **Kostengrenze einer Gruppe.** Der Nutzer setzt sie an der Hauptsession (E343). Ist sie erreicht, startet nichts Neues, Laufendes arbeitet zu Ende. Den Startwert hat er noch nicht genannt.

**Verantwortung.** Vorschlag des Architekten, im Schnitt schon genannt: Ein Session-Dienst im Kern ist die einzige Stelle, die Sessions anlegt, fortsetzt, anhält, archiviert und löscht. Alle Aufrufer erreichen ihn über das Tor. Das Register hält den Stand, der Harness führt Läufe, die Terminal-Verwaltung hält Terminals.
