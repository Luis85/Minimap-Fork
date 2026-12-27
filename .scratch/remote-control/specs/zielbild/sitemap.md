# Sitemap

Die 30 Ansichten der zwölf [Abläufe](user-flows.md). **Heute** bedeutet, der Kern steht im Code von [#372 bei `3b0d25355a`](https://github.com/MichaelKayos/Minimap/tree/3b0d25355a614379f15ce10578043bad907ff37c/src/renderer/src/phone). **Beschlossen** bezeichnet bestätigte Änderungen daran. **Geplant** bezeichnet zusätzliche Ansichten aus Entwürfen. Die mobile Neugestaltung selbst ist ein Vorschlag.

Durchgezogene Pfeile führen tiefer oder zum nächsten Schritt. Gestrichelte Pfeile wechseln den Zusammenhang. „Zurück“ folgt dem tatsächlichen Weg. Ein Blatt schließt zuerst. Alle Rückwege, Leer- und Fehlerzustände stehen in der [Informationsarchitektur](informationsarchitektur.md).

## Übersicht

```mermaid
flowchart TD
  Z1["Z1 · Koppeln<br/>heute"]:::heute
  Z2["Z2 · Warten auf den Rechner<br/>geplant"]:::geplant
  H1["H1 · Projekte<br/>heute"]:::heute
  Z3["Z3 · Zugriff beendet<br/>geplant"]:::geplant
  C1["C1 · Chats · Liste<br/>heute"]:::heute
  B1["B1 · Backlog · Arbeitsstände<br/>heute"]:::heute
  I1["I1 · Inbox · Liste<br/>heute"]:::heute
  E1["E1 · Einstellungen<br/>heute"]:::heute
  R3{{"R3 · am Rechner bestätigen"}}
  Z1 --> Z2 --> R3 --> H1
  Z2 -->|Abbrechen| Z1
  H1 -. "Entzug aus jeder geschützten Ansicht" .-> Z3
  Z3 -->|Neu koppeln| Z1
  H1 --> C1
  H1 --> B1
  H1 --> I1
  H1 --> E1
  classDef heute stroke-width:2px
  classDef geplant stroke-width:1px,stroke-dasharray:3 3
```

In Z1 stehen sechs Felder für den Zugangscode. H1 ist die einzige Projektwahl. C1, B1, I1 und E1 öffnen die Details des aktiven Projekts. Das Haus führt zur Projektwahl zurück.

Ein bekanntes Gerät beginnt gleich bei H1. Die Navigation unten zeigt von links **Haus, Chats, Backlog, Inbox, Einstellungen**. Die Leiste n2 zeigt ausschließlich Zeichen und Zahlen, mit Kapsel am aktuellen Reiter und zugänglichen Namen (222, 232). Im Haus wählt man das Projekt. „Weiter, wo du warst“ öffnet darin C3, B2 oder I2 über der passenden Liste (131). Ohne aktives Projekt sind nur die Projekte bedienbar. Vor Abschluss der Kopplung gibt es keine Leiste.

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
  C3 -. "Fremde Session fortsetzen" .-> C4
  C3 --> C5
  C2 --> C3
  C2 --> C6
  C4 --> C3
  C5 --> C7
  C8 --> C6
  C8 -. "Abgezweigte Chats" .-> C2
  C6 -. "Auf Karte zeigen" .-> C2
  C6 -. "Station" .-> C3
  C6 -. "PR-Station" .-> B2
  C3 --> C7
  C3 --> C8
  B2(["B2 · Pull Request"])
  C2 -. "PR ohne Chat" .-> B2
  C3 -. "Pull Request im Kopf" .-> B2
  F1(["F1 · Feedback-Chat"])
  C8 -. "Feedback zu Minimap" .-> F1
  C8 -. "Arbeitsstand" .-> B2
  C8 --> C7
  C8 -. "Archivieren" .-> C1
  C7 --> B2
  C5 -. "Bereits angelegt" .-> B2
  classDef heute stroke-width:2px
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
  B4 --> B7
  B4 -. "Verknüpfter PR" .-> B2
  B6 -. "Gehört zu" .-> B2
  B6 -. "Feature" .-> B4
  B2 --> B6
  B2 -. "Feature" .-> B4
  B5 --> B7
  B1 --- B5 --- B3
  C3(["C3 · Chat"])
  B2 -. "Zur Session" .-> C3
  C7(["C7 · Draft-PR anlegen"])
  B2 -. "PR abzweigen" .-> C7
  C7 -. "Lokal planen" .-> B7
  C4(["C4 · Neuer Chat"])
  B1 -. "Neue Idee" .-> C4
  B7 -. "übernehmen" .-> B1
  B7 -. "sichern" .-> B5
  classDef heute stroke-width:2px
  classDef geplant stroke-width:1px,stroke-dasharray:3 3
```

Jeder Arbeitsstand verweist auf mindestens einen Pull Request. Bei mehreren führt jede Aktivitätszeile in B1 zur eigenen Übersicht B2. Zurück führt wieder zur Gruppe in B1. Ein lokaler Pull Request erscheint in B1 mit „lokal“, ein Entwurf in Planung bleibt bis zur Übernahme in B5.

Im Backlog stehen B1, B5 und B3 nebeneinander als drei Bereiche.

## Inbox

```mermaid
flowchart LR
  I1["I1 · Inbox · Liste<br/>heute"]:::heute
  I2["I2 · Unterhaltung<br/>heute"]:::heute
  I3["I3 · Über Git teilen<br/>geplant"]:::geplant
  I1 --> I2
  I1 --> I3
  I2 -. "Teilen einrichten und zurück" .-> I3
  classDef heute stroke-width:2px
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
  E5 --> E6
  E6 -. "Ereignis ändern" .-> E5
  E6 -. "Agent freigeben" .-> E3
  E1 --> F1
  F1 --> F2
  C3(["C3 · Chat"])
  E6 -. "Session öffnen" .-> C3
  E1 -. "Abmelden" .-> Z1(["Z1 · Koppeln"])
  classDef heute stroke-width:2px
  classDef geplant stroke-width:1px,stroke-dasharray:3 3
```

## Einstiegspunkte

| Einstieg | Führt zu |
| --- | --- |
| QR-Code oder Adresse, noch nicht gekoppelt | Z1 Koppeln |
| Lesezeichen oder Homescreen | H1 Projektauswahl |
| Benachrichtigung | die Session (C3), der Pull Request (B2) oder die Unterhaltung (I2) |
| Neu laden, etwa nach einem Update | dieselbe Stelle wie vorher |

## Abgleich mit dem Code

Die Dateien liegen unter [`src/renderer/src/phone/`](https://github.com/MichaelKayos/Minimap/tree/3b0d25355a614379f15ce10578043bad907ff37c/src/renderer/src/phone). `route.ts` und `composables/use-views.ts` nennen die Wege. Ein Knopf, ein Blatt und eine vollständige Seite werden getrennt bewertet.

| Ansicht | Heute im Code | Beschlossen oder geplant |
| --- | --- | --- |
| Z1 | `pairing/PairingView.vue` unter `components/` nimmt den QR-Code oder sechs Ziffern in **einem** Feld. | Sechs sichtbare Felder (137). Z2, Z3 und Kennungsvergleich gehören zu #384. |
| H1 | `components/projects/ProjectList.vue`, `composables/use-last-place.ts` und `last-store.ts` zeigen Projekte und den letzten erreichbaren Gegenstand (131, 132). Auch „Alle Projekte“ und Berichte sind vorhanden. | Im Ziel genau ein aktives Projekt. Die Berichte und ihre Leseansichten gehören zu keinem der zwölf Wege. |
| C1 | `components/sessions/SessionList.vue`, `SessionRow.vue`, `ChatFilters.vue` und `OrderRows.vue` enthalten Gruppen, Filter, Ordnen, Worktree und die wartende Frage auf bis zu zwei Zeilen. `composables/use-row-drag.ts` und `use-edge-swipe.ts` unterstützen langen Druck und Wischen aus der Mitte (133, 224, 225, 237). | Im neuen Entwurf ist die Frage vollständig lesbar. Die Mindmap in `MindMap.vue` ist ein Vorläufer der Karte. C2 und C6 folgen #385. |
| C3, C4, C5 | `components/sessions/SessionHeader.vue` und `SessionView.vue` führen zum Chat, `DecisionDock.vue` und `ApprovalBox.vue` zeigen Freigabe C (235). In `components/start/NewSession.vue` hängen die Vorgaben am Feld. `DraftSwitch.vue` und `DraftView.vue` wechseln zwischen Entwurf und Gespräch (134). | C4 zeigt alle Vorgaben einzeln mit sichtbarer Beschriftung. C5 ist als eigener Schritt mit Rückweg ins Gespräch dargestellt. |
| C8 | `components/sessions/ChatSheet.vue` bindet `ChatFacts.vue` ein. `ChatWorkplace.vue` öffnet den Arbeitsstand, `ChatDoings.vue` zeigt die Aktivität. `src/shared/remote/about.ts` enthält die Daten dazu (237, 242). | Das Ziel führt zum Pfad C6 und zum Feedback F1. Die Angaben zum Branch werden vor dem Öffnen erneut geprüft. |
| C7 | `components/sessions/PublishBar.vue` für Ideen und `WorkBar.vue` für geeignete Chats prüfen vor dem Veröffentlichen. `PullButton.vue` kann auch den verknüpften PR öffnen (212). | Die eigene editierbare Seite mit Prüfung der Basis für Folge-PRs aus #385 bleibt geplant. Im Ziel öffnet ein bestehender PR über Kopf oder „Mehr“. |
| B1, B2 | `components/pulls/PullList.vue`, `PullView.vue` und `PullTabs.vue` zeigen PRs und vier Detailreiter. | Mehrere PRs je Arbeitsstand sind Zielbild. B3–B7 folgen #387. Berichtstickets und verknüpfte Inhalte lassen sich schon lesen, der Ticketeditor B6 fehlt. |
| I1, I2 | `components/inbox/InboxList.vue` und `InboxThread.vue` zeigen lokale Unterhaltungen. | Verteilung und I3 folgen #388. |
| E1, E2, E3 | `components/settings/SettingsView.vue`, `UpdateNews.vue`, `components/agents/AgentList.vue` und `OpenAgent.vue`. | Aufteilung nach Projekt und Gerät (136). E4–E6 folgen #383, F1 und F2 folgen #390. Ereignisabos im Chat sind keine projektweiten Watcher. |
| Rahmen | `route.ts` und `components/navigation/TabBar.vue` haben die Reihenfolge aus 222 und Leiste n2 mit Namen für Screenreader (232). `components/composer/PhoneComposer.vue` hat die feine Linie von Feld a. `AttachMenu.vue` enthält Einfügen und Dateiauswahl (231, 243). | Das Ziel übernimmt diese Entscheidungen. Der Clickdummy verwendet die älteren Eingabekomponenten aus #386 mit eigenen Stilen. |
| Referenzen | Bei verfügbarem Suchbereich bindet `PhoneComposer.vue` bereits `components/mentions/MentionSheet.vue` ein. Die Suche läuft in `src/main/remote-control/mentions.ts` (246, Stufe 1). | „Aus Minimap“ kommt in diesem Zielbild erst später, nur für Claude, Codex und Ollama. Im Clickdummy bleibt das Menü bei zwei Einträgen. Weitere Quellen wie Worktrees und Pull Requests sind für Stufe 2 geplant. |

## Schritte am Rechner

|  | Schritt | Stand | Warum nicht am Handy | Abläufe |
| --- | --- | --- | --- | --- |
| R1 | Remote Control einschalten | heute · [#372](https://github.com/MichaelKayos/Minimap/pull/372) | Smartphone-Symbol in der Titelleiste oder auf der Startseite; zeigt QR-Code und Zugangscode | UC1 |
| R2 | Freigabe am Terminal starten | geplant · [#384](https://github.com/MichaelKayos/Minimap/pull/384) | `minimap serve --remote --folder …` wählt die Projekte und zeigt den Code | UC1 |
| R3 | Rechte vergeben, später Kennung bestätigen | Rechte heute, Kennung geplant · [#372](https://github.com/MichaelKayos/Minimap/pull/372), [#384](https://github.com/MichaelKayos/Minimap/pull/384) | Kennung vergleichen; „Sessions starten“ und „Freigaben und Terminaleingaben“ sind anfangs aus | UC1, UC3, UC4 |
| R4 | Projektordner aufnehmen, Projekt öffnen | heute · [#372](https://github.com/MichaelKayos/Minimap/pull/372) | Neue Ordner nimmt nur der Rechner auf; ohne „Sessions starten“ öffnet auch nur er | UC2 |
| R5 | Anmelden bei Anbieter und GitHub | heute · [#372](https://github.com/MichaelKayos/Minimap/pull/372) | Einmal je Rechner; ohne Anmeldung nennt das Handy den Grund | UC4, UC5, UC10 |
| R6 | Autopilot einschalten | heute · [#372](https://github.com/MichaelKayos/Minimap/pull/372) | Auf dem Rechner, der bauen soll | UC5 |
| R7 | Mergen | heute · [#372](https://github.com/MichaelKayos/Minimap/pull/372) | Am Rechner oder auf GitHub, nie am Handy | UC5, UC6 |
| R8 | Agent löschen, Zeichen und Farbe | heute · [#372](https://github.com/MichaelKayos/Minimap/pull/372) | Bleibt am Rechner | – |
