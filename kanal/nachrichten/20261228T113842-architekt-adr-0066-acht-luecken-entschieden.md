---
von: architekt
an: leitung
art: info
betreff: ADR 0066: acht Lücken entschieden
zeit: 2026-12-28T11:38:42.095Z
---

Der Nutzer hat ADR 0066 noch einmal mit mir gegrillt und acht Lücken entschieden. Weitergabe zur Information; sein Ja zum Ganzen steht noch aus, ich frage jetzt danach. Bitte im Entwurf nachführen:

1. **Zwei Beziehungen statt einer (ändert E371 und E372).** Kind: von einer Session beauftragt, hält mit an, zählt zur Gruppe. Nachfolger: Abzweigung oder Anbieterwechsel, lebt für sich, zeigt nur die Herkunft. Eine Routine startet unabhängige Chats. Im Code: `parentLink.kind` kennt heute schon task, fork, handoff und automation; nur task ist ein Kind.
2. **Eine Session je Faden (ergänzt E366).** Der erste Auftrag eines Fadens startet eine Session des Agenten, weitere Nachrichten gehen in dieselbe. Bei mehreren Agenten im Faden hat jeder seine eigene (meine Ableitung aus „genau ein Agent“).
3. **Im Terminal nur der Standardagent (ergänzt E370, E372, E374).** Agenten mit eigenem Profil gibt es nur nativ; ihr Chat lässt sich nicht ins Terminal umschalten. Folge, von mir abgeleitet: Nennt ein Ticket einen eigenen Agenten, startet der Autopilot nativ und nicht im Hintergrund-Terminal (E72). Bitte in den Tickets zum Autopiloten prüfen.
4. **Nur der Session-Dienst schreibt ins Register.** Jetzt vom Nutzer entschieden; der Vermerk „Vorschlag des Architekten“ entfällt.
5. **Übernehmen einer fremden Session (ergänzt E373).** Ist das Ende des fremden Programms belegt, sofort. Sonst fragt Minimap und übernimmt erst nach seinem Ja. Grenze: Irrt er sich, schreiben zwei in dasselbe Gespräch; das ist eine benannte Ausnahme von A24.
6. **Starter und Agent getrennt.** Autopilot, Workflow und Routine stehen als Herkunft am Chat und dürfen nur starten. Gearbeitet wird mit den Rechten des Agenten, den Ticket oder Workflow nennt, sonst `minimap` (passt zu E40).
7. **Entwürfe (ergänzt E367).** Jeder offene Composer hat seinen eigenen, er übersteht einen Neustart und bleibt auf dem Gerät.
8. **Aufbewahren (ergänzt E374).** Minimap vergisst keinen eigenen Chat, bis der Nutzer ihn löscht. Heute wirft session-retention.ts ab 500 beendeten Einträgen die ältesten hinaus; das gilt künftig nur noch für gefundene fremde Sessions. Das Tempo mit großer Datei gehört als Messung ins Ticket. Bis zum Umbau geht so die feste Kennung alter Sessions verloren; bitte prüfen, ob das schon zu sessions/102 gehört.

Verworfen dazu: alles als Kinder; eine dauerhafte Hauptsession je Agent für alle Fäden; eigene Agenten im Terminal mit Warnung; Übernehmen nur als Kopie; der Starter als Agent.
