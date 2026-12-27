# Backlog am Handy: Ansicht „Features“ (in Arbeit)

Gehört zu [Konzept der PR-Ansicht](konzept.md), E1 und K1. Noch nicht zur Umsetzung freigegeben.

## Entscheidungen des Nutzers

- **F1 · Zweck (27.12.2026):** Zuerst Überblick: welches Feature wie weit ist, welche Pull Requests dazugehören, was als Nächstes kommt. Anlegen und Planen folgt später.
- **F2 · Ordnung (27.12.2026):** Epic, darunter Features, darunter ihre offenen Pull Requests. Dieselbe Zuordnung wie am Rechner, kein freier Baum. Tickets erscheinen als Zahl.

## Befund

- 80 Bereiche mit `spec.md`, 10 Epics. Ein Feature ist hier ein dauerhafter Bereich des Produkts und wird nie fertig.
- Zuordnung: `epic:` in der `spec.md` des Features. Rangfolge: `epics`, `features` und `looseFeatures` in der Workflow-Konfiguration (`src/shared/workflow/priority.ts`); derzeit hat kein Epic eine Liste.
- Beides sind Dateien im Repository: Umordnen am Handy hieße, am Rechner eine Datei zu ändern (siehe FB-067, das genau das im Hauptordner nicht still tun soll).
- Der Status eines Tickets sagt nicht, ob es gebaut ist (`workflow-board/97`). „Offen“ und „zur Prüfung“ brauchen die dort geplante Regel.
