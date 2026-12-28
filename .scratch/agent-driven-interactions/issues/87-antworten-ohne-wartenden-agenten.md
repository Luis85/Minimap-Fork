# 87: Antworten auf Interaktionsseiten erreichen die Session auch ohne offenes Warten

**What to build:** Eine Antwort auf einer Interaktionsseite startet einen neuen Lauf der Session, wenn die Erlaubnis dafür vorliegt und kein anderer Lauf schreibt; ohne Erlaubnis bleibt sie wie bisher sichtbar ausstehend (Q28).

**Type:** task

**Status:** needs-info

Übernommen aus dem Entwurf in Pull Request #343, zu dem es nur eine Beschreibung gab. Grundlage: [08](08-zustellung.md) und [10](10-rechte.md).

Laut Entwurf erreicht eine Antwort den Agenten nur, solange er mit `wait_for_response` wartet oder sie später selbst abholt. Der Port `InteractionReach` für die aktive Zustellung ist vorgesehen, die App verdrahtet ihn mit `NO_REACH`. Voraussichtlich betroffen: `src/main/ports/interaction-reach.ts`, `src/main/ipc/plugins/interactions/parts.ts`, `src/main/interaction-mcp/delivery-resume.ts`. Vor dem Bau gegen den heutigen Code prüfen.

## Offene Fragen

- Wie wird die Erlaubnis für einen neuen Lauf erteilt, wie lange gilt sie, und wie wird sie widerrufen?
- Gilt das nur für native Sessions oder auch für Sessions im Terminal?
- Kann ein Anbieter eine Antwort in einen laufenden Auftrag geben (`push`)?

## Abnahmekriterien

- [ ] Die offenen Fragen sind mit dem Nutzer entschieden und stehen nummeriert im Plan des Bereichs; danach bekommt das Ticket prüfbare Kriterien für den Bau.
  - Prüfung: review · Plan lesen · manual

## Comments
