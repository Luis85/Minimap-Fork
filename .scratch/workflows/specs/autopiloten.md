# Autopiloten

Stand 23.12.2026 · Stufe: Entwurf · [Clickdummy](../prototype/autopiloten/README.md) · Bereich [Workflows](../spec.md)

## Ziel

Ein Projekt setzt mehrere Autopiloten nebeneinander ein. Jeder startet bei einem Ereignis des Katalogs, arbeitet ohne Rückfrage je Schritt und ist mit wenigen Klicks eingerichtet.

Leitfall: Ein Mensch setzt `ready-for-dev` auf seinen Entwurf. Autopilot „Umsetzen“ beansprucht den Pull Request, baut ihn und nimmt den Entwurfsstatus weg. „Review“ prüft ihn und setzt `done`. Ein Mensch mergt. „Retro“ wertet die Umsetzung aus und öffnet einen Entwurf mit Verbesserungen.

## Ausgangslage

Vorhanden: Auslöser `kind: 'event'` mit Filter (`src/shared/workflows/triggers.ts`), Aktivierung einer veröffentlichten Fassung mit Rechten, Nachholen verpasster Ereignisse, Schutz vor Kreisläufen (`src/main/workflows/triggers/`).

| Lücke | Beleg | Ticket |
| --- | --- | --- |
| Keine Ereignisse von Pull Requests, GitHub wird nur auf Klick gelesen | `docs/ereignisse.md`, Abschnitt `pull-requests`; native-pull-requests/18 | [71](../issues/71-pull-request-ereignisse.md) |
| Der Lauf bekommt nichts vom Ereignis; Pflichteingaben verhindern die Aktivierung | `startOne` und `activate` in `triggers/index.ts` | [72](../issues/72-ereignisdaten-als-eingaben.md) |
| Ein Promptschritt endet nur durch Bestätigung | `confirmedPrompt`, `unsupportedCompletion` | [73](../issues/73-abschluss-durch-fakten.md) |
| Kein unbeaufsichtigter Agentenschritt im Worktree eines Pull Requests | `src/main/app/workflow-actors.ts` | [74](../issues/74-unbeaufsichtigter-agentenschritt.md) |
| Technische Ereignisnamen, Filter als freier Text | `TriggerEvent.vue` | [75](../issues/75-ereignis-auswaehlen.md) |
| Keine Übersicht und keine Vorlagen | – | [76](../issues/76-ansicht-autopiloten.md), [77](../issues/77-drei-vorlagen.md) |
| Agenten erreichen Workflows nicht | `src/shared/agent-api/catalog.ts` | [78](../issues/78-agent-schlaegt-autopilot-vor.md) |

## Entscheidungen

Vom Nutzer am 23.12.2026 bestätigt:

1. Ein Agent darf einen Autopiloten vollständig einrichten und vorschlagen. Einschalten tut ein Mensch.
2. „Bereit zum Merge“ ist das vorhandene Label `done`, kein neues.
3. Die Retro startet nach dem Merge.
4. Der Merge bleibt beim Menschen. Pull Requests aus Forks lösen nichts aus.

Vorschläge dieses Plans, mit dem Entwurf abzunehmen:

5. Ein Autopilot ist eine aktivierte, veröffentlichte Workflow-Fassung mit Auslöser. Es gibt kein zweites Modell daneben.
6. Minimap liest GitHub nur, solange ein eingeschalteter Autopilot auf Pull Requests hört. Das erste Lesen legt den Stand fest und meldet nichts. Verpasstes ergibt der Vergleich mit dem gespeicherten Stand. Das braucht einen ADR, weil Minimap bisher nur auf Klick liest.
7. Der Lauf bekommt Nummer, Branch und Worktree des Pull Requests als Eingaben. Titel und Beschreibung gelten als fremde Daten.
8. Ein Schritt endet, wenn Minimap seine Bedingung selbst geprüft hat, nie auf das Wort des Agenten. Ohne Erfolg bis zur Frist „braucht dich“ der Lauf.
9. Je Pull Request läuft höchstens ein schreibender Autopilot. Ein von anderen beanspruchter Pull Request startet nichts.
10. Findet das Review Fehler, wird der Pull Request wieder Entwurf mit Kommentar und „braucht dich“. Kein automatischer Kreis zwischen Umsetzen und Review.
11. Ein Pull Request der Retro löst keine weitere Retro aus.
12. Eine neue Fassung des Workflows oder mehr Rechte schalten den Autopiloten aus, bis ein Mensch zustimmt.

## Offen

1. Der bestehende Ticket-Autopilot heißt auch „Autopilot“. Empfehlung: Er steht als erste Zeile in derselben Liste und öffnet seine heutigen Einstellungen.
2. `pr-retro` führt ein Interview. Empfehlung: Die Vorlage lässt es aus und schreibt die Fragen in den neuen Pull Request.
3. Ort der Ansicht. Empfehlung: ein Reiter im Bereich „Workflows“ neben „Definitionen“ und „Vorlagen“.

## Reihenfolge

71 und 72 zuerst, daneben 75. Dann 73 und 74, darauf 76 und 77. 78 zuletzt, zusammen mit [54](../issues/54-agenten-api-bereich-workflows.md).
