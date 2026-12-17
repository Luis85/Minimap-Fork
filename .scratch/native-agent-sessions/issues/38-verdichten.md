# 38: M15 · Lange Gespräche gezielt verdichten

**What to build:** Im Kontext-Popover eine Verdichtung anbieten und ihren Verlauf nachvollziehbar machen.

**Type:** task

**Blocked by:** 37, 71

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Bei einer Verdichtung prüft Minimap den aktiven Arbeitsstand auf neue Informationen. Die Zusammenfassung ersetzt den gespeicherten Stand nicht. Für einzelne Änderungen gelten die Schreibrechte aus Ticket 39.
- [ ] Beim Übergang in einen neuen Chat kann der Nutzer den Grundkontext vor der Übernahme prüfen und bestätigen. Zuvor nachgeladene Details werden nicht ungefragt mitgegeben.
- [ ] Die Aktion prüft die tatsächliche Anbieterfähigkeit. Fehlt sie, führt ein eigener Weg zur bearbeitbaren Zusammenfassung für einen neuen Chat.
- [ ] Bei laufender Arbeit, offener Entscheidung oder Beobachterzugriff bleibt die Verdichtung gesperrt. Abbruch und unklare Antworten lösen keine automatische Wiederholung aus.
- [ ] Zeitpunkt, Herkunft und verfügbare Vorher- und Nachherwerte bleiben nach einem Neustart sichtbar. Der lokale Gesprächsverlauf bleibt lesbar.

## Comments

Fachliche Abnahme für M15 gemäß [Umsetzungsplan](../specs/m15-plan.md). Fortsetzung aus 70 und native Verdichtung aus 71 getrennt prüfen. Die Abhängigkeit von 37 betrifft diese Endabnahme. 70 und 71 warten nicht auf die Schließung des Dach-Tickets.

17.12.2026 · Vom Nutzer zur Umsetzung freigegeben (implement-feature, Branch `feature/m15-arbeitsstaende`). Ablauf und Wellen: [Lauf](../specs/m15-lauf.md).
