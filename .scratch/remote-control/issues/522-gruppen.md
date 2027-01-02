# 522: Im gemeinsamen Verlauf gezielt antworten lassen

**What to build:** Die in 333 vorgesehene Gruppenfunktion um eine eindeutige Koordination und die gemeinsame Ansicht aus Stand 09 ergänzen.

**Type:** task

**Blocked by:** 519

**Status:** needs-triage

Plan: [Agentenzentrierte Chats](../specs/zielbild/system-design/stand-09/implementierungsplan.md)

[Stand 09](../specs/zielbild/system-design/stand-09/README.md) · [Prüfwege](../specs/zielbild/system-design/stand-09/abnahme.md)

**Anforderungen:** A2, A4, A7

## Umsetzung

Die in der Architekturprüfung bestätigte Fadenlogik verwenden. Mit 333 dieselbe Implementierung für Teilnehmer, Autorennachweis, Kosten und Rechte verwenden.

## Abnahmekriterien

- [ ] Offline einkaufen öffnet über Mia und Noah denselben Verlauf mit Absender und Bild. Titel und Details zeigen den Koordinator, Beteiligte und Projektkontext.
  - Prüfung: critical · Integrationstest für beide Einstiege und gleichzeitige Updates · studio
- [ ] Ohne Erwähnung antwortet nur Noah. Bei @Mia wird nur Mia tätig. Die Koordination bleibt bei Noah. Eine Datei als Bezug löst keinen weiteren Agentenlauf aus.
  - Prüfung: critical · Zustellungstest mit gezählten Aufrufen und erneut übertragenem Beitrag · studio
- [ ] Beim Hinzufügen eines Agenten zeigt der Composer vor dem Senden Empfänger und neue Teilnahme. Die Änderung gilt nur mit Berechtigung und ab dem bestätigten Beitritt. Ein ausgefallener Koordinator führt zu keinem stillen Ersatz.
  - Prüfung: critical · Test mit verweigerter Einladung, fehlendem Agenten und Verlauf vor dem Beitritt · studio

## Comments
