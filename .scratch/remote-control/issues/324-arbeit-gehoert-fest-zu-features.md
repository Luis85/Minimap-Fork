---
stage: verify
---

# 324: Eine Arbeit gehört fest zu ihren Features

**What to build:** Für jeden Pull Request steht eindeutig fest, zu welchen Features er gehört.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-118 · Verwandt: 325, 238 (Verknüpfungen einer Session), native-pull-requests

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Ansicht „Features“ (`prototype/backlog-konzept/features.md`), vom Nutzer am 27.12.2026 nach dem Clickdummy bestätigt.

**Nutzen:** Die Ansicht „Features“ zeigt Arbeit am richtigen Ort, statt zu raten.

## Befund

- Der Datensatz unter `.minimap/pull-requests/` hat kein Feld für Features. Heute steht die Zuordnung laut Konzept nur in Beschreibung und Tickets.
- Am 27.12.2026 nannten von 19 offenen Pull Requests 11 einen Bereich, 2 zwei, #357 zehn, #369 siebzehn und 4 keinen.
- **Vorschlag:** ein Feld im Datensatz, das beim Anlegen aus den Tickets vorbelegt wird. Ohne Feld gelten die Bereiche der verknüpften Tickets. Fließtext wird nicht gedeutet.

## Abnahmekriterien

- [x] Vor dem Bau legt die Projektleitung die Regel fest; sie steht hier und in der Dokumentation des Datensatzes.
  - Prüfung: critical · review
- [x] Dieselbe Eingabe ergibt überall dieselben Features. Unbekannte oder umbenannte Features führen zu keinem Fehler und keiner falschen Zuordnung.
  - Prüfung: critical · Unit-Test
- [x] Bestehende Datensätze ohne das Neue bleiben lesbar und werden nicht still umgeschrieben.
  - Prüfung: critical · Unit-Test mit alten Datensätzen
- [x] Mensch und Agent können die Zuordnung ändern, ohne den Text der Beschreibung anzufassen.
  - Prüfung: standard · Test am Hauptprozess

## Comments

- 27.12.2026, Feedback: Entscheidung der Projektleitung nötig. Der Vorschlag ist von mir, nicht vom Nutzer.
- 27.12.2026, Projektleitung: Freigegeben, nach 321. **Regel:** Der Datensatz bekommt ein optionales Feld `features` mit den Namen der Bereichsordner. Beim Anlegen wird es aus den Tickets vorbelegt, danach gilt nur noch, was dort steht. Fehlt das Feld, gelten die Bereiche der verknüpften Tickets. Eine leere Liste heißt „bewusst keinem Feature zugeordnet“. Unbekannte Namen bleiben im Datensatz stehen, zählen aber nicht. Fließtext wird nie gedeutet. Bestehende Datensätze werden nicht umgeschrieben.
- 28.12.2026, Umsetzung: Gebaut auf `halt/372-324`, noch nicht gepusht. Die Regel steht einmal im Code (`src/shared/pull-request-features.ts`) und in `docs/projekt-kit.md`; auch die Fastlane der Autopiloten liest sie, die bisher eine eigene Ableitung hatte. Ändern: am Rechner im Formular „Bearbeiten“ (Feld „Features“), für Agenten `pr-record.mjs --set --id <id> --features a,b`. **Klarstellung zur Regel:** Hat ein Pull Request beim Anlegen noch keine Tickets, bleibt das Feld weg; eine leere Liste hieße sonst „bewusst keinem“. **Offen für 325:** Bei Pull Requests, deren Akte nur auf GitHub liegt, liest die Liste das Feld noch nicht mit. Belegt örtlich: 1069 Tests im Hauptprozess, 118 am Skript, 3 am Formular, Typen, Lint und Struktur; der Lauf der CI folgt nach dem Push.
- 28.12.2026, Umsetzung: CI grün auf `31c0bd137e` ([Lauf 52254442607](https://github.com/MichaelKayos/Minimap/actions/runs/52254442607)), läuft in der App. 1: Regel oben und in `docs/projekt-kit.md`. 2: `pull-request-features.test.ts`, `record-features.test.ts`. 3: `records.test.ts`, `pr-record-felder.test.ts`. 4: `actions.test.ts`, `PrDescription.test.ts`. Der erste Lauf war rot: Ohne lesbare Konfiguration des Backlogs fielen alle Zuordnungen weg. Behoben, mit Test.
