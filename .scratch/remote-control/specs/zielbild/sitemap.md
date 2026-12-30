# Sitemap

Alle Ansichten von Remote Control am Handy. **heute** ist in [#372](https://github.com/MichaelKayos/Minimap/pull/372) gebaut, **beschlossen** steht in einem angenommenen Ticket, **geplant** in einem Entwurf. Eine durchgezogene Linie heißt „liegt darunter“, „Zurück“ geht sie nach oben. Was in den Ansichten steht, sagt die [Informationsarchitektur](informationsarchitektur.md).

## Übersicht

```mermaid
flowchart TD
  Z1["Z1 · Koppeln<br/>heute"]:::heute
  Z2["Z2 · Warten auf den Rechner<br/>geplant"]:::geplant
  H1["H1 · Projektauswahl<br/>beschlossen"]:::beschlossen
  C1["C1 · Chats · Liste<br/>heute"]:::heute
  I1["I1 · Inbox · Liste<br/>heute"]:::heute
  B1["B1 · Backlog · Arbeitsstände<br/>heute"]:::heute
  E1["E1 · Einstellungen<br/>heute"]:::heute
  R3{{"R3 · am Rechner bestätigen"}}
  Z1 --> Z2 --> R3 --> H1
  H1 --> C1
  H1 --> I1
  H1 --> B1
  H1 --> E1
  classDef heute stroke-width:2px
  classDef beschlossen stroke-width:2px,stroke-dasharray:8 3
  classDef geplant stroke-width:1px,stroke-dasharray:3 3
```

In Z1 stehen sechs Felder für den Zugangscode. H1 ist die einzige Projektwahl. C1, I1, B1 und E1 öffnen die Details des aktiven Projekts. Das Haus führt zur Projektwahl zurück.

Ein bekanntes Gerät beginnt gleich bei H1. Die Navigation unten zeigt von links **Haus, Chats, Inbox, Backlog, Einstellungen**. Das Haus steht über den vier anderen: Dort wählt man, für welches Projekt sie gelten.

## Chats

```mermaid
flowchart LR
  C1["C1 · Chats · Liste<br/>heute"]:::heute
  C2["C2 · Chats · Karte<br/>geplant"]:::geplant
  C3["C3 · Chat<br/>heute"]:::heute
  C4["C4 · Neuer Chat<br/>heute"]:::heute
  C5["C5 · Entwurf einer Idee<br/>heute"]:::heute
  C6["C6 · Pfad<br/>geplant"]:::geplant
  C7["C7 · Draft-PR anlegen<br/>geplant"]:::geplant
  C8["C8 · Mehr zum Chat<br/>heute"]:::heute
  C1 --> C2
  C1 --> C3
  C1 --> C4
  C3 --> C5
  C3 --> C6
  C3 --> C7
  C3 --> C8
  B2(["B2 · Pull Request"])
  C3 -. "Pull Request im Kopf" .-> B2
  F1(["F1 · Feedback-Chat"])
  C3 -. "Mehr" .-> F1
  classDef heute stroke-width:2px
  classDef beschlossen stroke-width:2px,stroke-dasharray:8 3
  classDef geplant stroke-width:1px,stroke-dasharray:3 3
```

## Inbox

```mermaid
flowchart LR
  I1["I1 · Inbox · Liste<br/>heute"]:::heute
  I2["I2 · Unterhaltung<br/>heute"]:::heute
  I3["I3 · Über Git teilen<br/>geplant"]:::geplant
  I1 --> I2
  I1 --> I3
  classDef heute stroke-width:2px
  classDef beschlossen stroke-width:2px,stroke-dasharray:8 3
  classDef geplant stroke-width:1px,stroke-dasharray:3 3
```

## Backlog

```mermaid
flowchart LR
  B1["B1 · Backlog · Arbeitsstände<br/>heute"]:::heute
  B2["B2 · Pull Request<br/>heute"]:::heute
  B3["B3 · Backlog · Feature-Backlog<br/>geplant"]:::geplant
  B4["B4 · Epic oder Feature<br/>geplant"]:::geplant
  B5["B5 · Backlog · Planung<br/>geplant"]:::geplant
  B6["B6 · Ticket<br/>geplant"]:::geplant
  B7["B7 · PR planen<br/>geplant"]:::geplant
  B1 -->|"Letzte Aktivität am Pull Request"| B2
  B3 --> B4
  B4 --> B6
  B5 --> B7
  B1 --- B5 --- B3
  C3(["C3 · Chat"])
  B2 -. "Zur Session" .-> C3
  C7(["C7 · Draft-PR anlegen"])
  B2 -. "PR abzweigen" .-> C7
  C4(["C4 · Neuer Chat"])
  B1 -. "Neue Idee" .-> C4
  B7 -. "übernehmen" .-> B1
  classDef heute stroke-width:2px
  classDef beschlossen stroke-width:2px,stroke-dasharray:8 3
  classDef geplant stroke-width:1px,stroke-dasharray:3 3
```

## Einstellungen

```mermaid
flowchart LR
  E1["E1 · Einstellungen<br/>heute"]:::heute
  E2["E2 · Agenten<br/>heute"]:::heute
  E3["E3 · Agent<br/>heute"]:::heute
  E4["E4 · Watcher<br/>geplant"]:::geplant
  E5["E5 · Ereignis wählen<br/>geplant"]:::geplant
  E6["E6 · Watcher einrichten<br/>geplant"]:::geplant
  F1["F1 · Feedback-Chat<br/>geplant"]:::geplant
  F2["F2 · Issue prüfen<br/>geplant"]:::geplant
  E1 --> E2
  E2 --> E3
  E1 --> E4
  E4 --> E5
  E4 --> E6
  E1 --> F1
  F1 --> F2
  C3(["C3 · Chat"])
  E6 -. "Session öffnen" .-> C3
  E1 -. "Feedback" .-> F1
  classDef heute stroke-width:2px
  classDef beschlossen stroke-width:2px,stroke-dasharray:8 3
  classDef geplant stroke-width:1px,stroke-dasharray:3 3
```

Jeder Arbeitsstand verweist auf mindestens einen Pull Request. Bei mehreren führt jede Aktivitätszeile in B1 zur eigenen Übersicht B2. Zurück führt wieder zur Gruppe in B1. Ein lokaler Pull Request erscheint in B1 mit „lokal“, ein Entwurf in Planung bleibt bis zur Übernahme in B5.

Im Backlog stehen B1, B5 und B3 nebeneinander als drei Bereiche.

## Einstiegspunkte

| Einstieg | Führt zu |
| --- | --- |
| QR-Code oder Adresse, noch nicht gekoppelt | Z1 Koppeln |
| Lesezeichen oder Homescreen | H1 Projektauswahl |
| Benachrichtigung | die Session (C3), der Pull Request (B2) oder die Unterhaltung (I2) |
| Neu laden, etwa nach einem Update | dieselbe Stelle wie vorher |

## Schritte am Rechner

|  | Schritt | Stand | Warum nicht am Handy | Abläufe |
| --- | --- | --- | --- | --- |
| R1 | Remote Control einschalten | heute · [#372](https://github.com/MichaelKayos/Minimap/pull/372) | Smartphone-Symbol in der Titelleiste oder auf der Startseite; zeigt QR-Code und Zugangscode | UC1 |
| R2 | Freigabe am Terminal starten | geplant · [#384](https://github.com/MichaelKayos/Minimap/pull/384) | `minimap serve --remote --folder …` wählt die Projekte und zeigt den Code | UC1 |
| R3 | Gerät bestätigen, Rechte vergeben | heute · [#372](https://github.com/MichaelKayos/Minimap/pull/372), [#384](https://github.com/MichaelKayos/Minimap/pull/384) | Kennung vergleichen; „Sessions starten“ und „Freigaben und Terminaleingaben“ sind anfangs aus | UC1, UC3, UC4 |
| R4 | Projektordner aufnehmen, Projekt öffnen | heute · [#372](https://github.com/MichaelKayos/Minimap/pull/372) | Neue Ordner nimmt nur der Rechner auf; ohne „Sessions starten“ öffnet auch nur er | UC2 |
| R5 | Anmelden bei Anbieter und GitHub | heute · [#372](https://github.com/MichaelKayos/Minimap/pull/372) | Einmal je Rechner; ohne Anmeldung nennt das Handy den Grund | UC4, UC5, UC10 |
| R6 | Autopilot einschalten | heute · [#372](https://github.com/MichaelKayos/Minimap/pull/372) | Auf dem Rechner, der bauen soll | UC5 |
| R7 | Mergen | heute · [#372](https://github.com/MichaelKayos/Minimap/pull/372) | Am Rechner oder auf GitHub, nie am Handy | UC5, UC6 |
| R8 | Agent löschen, Zeichen und Farbe | heute · [#372](https://github.com/MichaelKayos/Minimap/pull/372) | Bleibt am Rechner | – |
