# Sitemap

Die 32 Handyansichten decken den [Erststart](user-flows.md#start--vom-ersten-chat-zum-ergebnis), die zwölf [Abläufe](user-flows.md) und die [Arbeit am PR im Studio](studio-am-pr.md) ab. **Heute** bedeutet, der Kern steht im Code von [#372 bei `a915f23496`](https://github.com/MichaelKayos/Minimap/tree/a915f23496efa0f7bc1b271bafccaa0d177f6f3e/src/renderer/src/phone). **Beschlossen** bezeichnet bestätigte Änderungen daran. **Geplant** bezeichnet zusätzliche Ansichten aus Entwürfen. Die mobile Neugestaltung selbst ist ein Vorschlag.

Durchgezogene Pfeile führen tiefer oder zum nächsten Schritt. Gestrichelte Pfeile wechseln den Zusammenhang. „Zurück“ folgt dem tatsächlichen Weg. Ein Blatt schließt zuerst. Alle Rückwege, Leer- und Fehlerzustände stehen in der [Informationsarchitektur](informationsarchitektur.md).

Die Anleitung des [Clickdummys](../../prototype/zielbild/README.md#schritt-für-schritt-prüfen) liegt außerhalb der Sitemap. Sie begleitet **20 Schritte im Erststart** und **75 Aufgaben in UC1 bis UC12**. R0 und R7 sind Schritte am Rechner. Sie bekommen keinen eigenen Reiter auf dem Handy. Ein Wechsel des Prüfschritts verändert weder den Weg im Handy noch seine Rücksprünge.

## Beim ersten Projekt

Am Rechner führt **R0** durch Installation, Projektname und Vorschau. Die Einrichtung öffnet C3 mit „Was wollen wir als Erstes bauen?“. Auf einem neuen Handy kommt die Kopplung davor. Der erste Beitrag beginnt die [Projektkarte](projektkarte.md). Die erste Antwort des Agenten klärt, wie sich das Ergebnis prüfen lässt.

| Ausgangspunkt | Nächster Schritt | Rückweg |
| --- | --- | --- |
| R0 · am Rechner | C3 · erster Chat | C1 enthält vor der ersten Nachricht den Einstieg ins Gespräch |
| C3 · Idee mit Prüfziel | C5 · Übergabe prüfen | Erster Chat |
| C5 · bestätigte Angaben | C3 · Prüfchat mit Studio | C5 mit allen bisherigen Ständen |
| C3 · bestätigter Prüfstand | C7 und B2 | Prüfchat |
| B2 · zur Prüfung bereit | R7 · Ausgang am Rechner | B2 zeigt das gemeldete Ergebnis, auch ohne Merge |
| B2 · Pfad zur Idee | C6, C2 und zurück zu C6 | Derselbe PR bzw. dieselbe Auswahl |
| C6 · bestätigter Stand | C4 · Angaben wählen, dann C3 | Der neue Chat hat den PR als Ursprung. Über C6 ist der erste Chat erreichbar. |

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

In Z1 stehen sechs Felder für den Zugangscode. H1 ist die einzige Projektwahl. C1, B1 und I1 öffnen die Listen des aktuellen Projekts. E1 führt zu den Geräteeinstellungen und bei gewähltem Projekt auch zu dessen Agenten und Watchern. Das Haus führt zur Projektwahl zurück.

Ein bekanntes Gerät beginnt bei H1. Einzige Ausnahme ist die Übergabe aus R0 in den ersten Chat. Die Navigation unten zeigt von links **Haus, Chats, Backlog, Inbox, Einstellungen**. Die Leiste n2 zeigt ausschließlich Zeichen und Zahlen, mit Kapsel am aktuellen Reiter und zugänglichen Namen (222, 232). Im Haus wählt man das Projekt. „Weiter, wo du warst“ öffnet darin C3, B2 oder I2 über der passenden Liste (131). Chats, Backlog und Inbox nutzen das zuletzt gewählte Projekt. Ist es geschlossen, nicht zugänglich oder gab es noch keines, führt ein Tipp ins Haus mit „Wähle zuerst ein Projekt.“ E1 bleibt ohne Wahl erreichbar (150). Vor Abschluss der Kopplung gibt es keine Leiste.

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
  C8["C8 · Angaben und „Mehr“<br/>heute"]:::heute
  C1 --> C2
  C3 -. "Karte ab zwei Chats (274)" .-> C2
  B2 -. "Karte zum PR" .-> C2
  B6 -. "Karte zum Ticket" .-> C2
  C1 --> C3
  C1 --> C4
  C3 -. "Fremde Session fortsetzen" .-> C4
  C3 --> C5
  C2 -- "Chat öffnen oder Verlauf lesen" --> C3
  C2 --> C6
  C4 --> C3
  C5 --> C7
  C8 --> C6
  C8 -. "Auf Karte zeigen oder abgezweigte Chats" .-> C2
  C6 -. "Auf Karte zeigen" .-> C2
  C6 -. "Station" .-> C3
  C6 -. "PR-Station" .-> B2
  C3 --> C7
  C3 -- "Kontextkreis oder Mehr" --> C8
  C3 -. "Bestätigte Quelle nachlesen" .-> C3
  B2(["B2 · Pull Request"])
  C2 -. "PR ohne Chat" .-> B2
  C3 -. "Herkunft aus PR" .-> B2
  F1(["F1 · Feedback-Chat"])
  C8 -. "Feedback zu Minimap" .-> F1
  C8 -. "Arbeitsstand in Stand oder Mehr" .-> B2
  C8 -- "PR erstellen unter Stand" --> C7
  C8 -. "Archivieren" .-> C1
  C7 --> B2
  C5 -. "Bereits angelegt" .-> B2
  classDef heute stroke-width:2px
  classDef geplant stroke-width:1px,stroke-dasharray:3 3
```

**Archiv · beschlossen am 27.12.2026 (248).** C8 nennt vorab die Zahl der Zweige. C1 blendet den archivierten Teilbaum aus. Auf der Karte C2 bleibt die Herkunft des geöffneten Chats lesbar. „Verlauf lesen“ führt in C3 zur ursprünglichen Session. Erst „Wiederherstellen“ holt das gewählte Gespräch zurück in die Liste. C6 zeigt auch eine archivierte Station im Pfad. Ohne Zugriff fehlt der Knoten samt Inhalt.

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
  B8["B8 · Studio am PR<br/>geplant"]:::geplant
  B9["B9 · Clickdummy<br/>geplant"]:::geplant
  B1 -->|"Letzte Aktivität am Pull Request"| B2
  B2 --> B8
  B2 -- "Direkt öffnen" --> B9
  B8 -- "Seite oder Ablauf" --> B9
  B9 -- "Änderung beauftragen" --> C3
  C3 -- "Entwurf prüfen" --> B8
  B8 -- "Abnehmen und planen" --> C3
  C3 -- "Umsetzungsticket" --> B6
  B6 -- "Referenz, App-Beispiel oder Rückmeldung" --> B9
  B9 -- "Am Ticket festhalten" --> B6
  B6 -. "Studio" .-> B8
  B6 -- "Umsetzung starten" --> C3
  B8 -. "Zum PR" .-> B2
  B2 -- "Neue Session" --> C4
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
  C3 -. "Vom Watcher" .-> E6
  F2 -. "Zurück oder Ergebnis" .-> F1
  E1 -. "Abmelden" .-> Z1(["Z1 · Koppeln"])
  classDef heute stroke-width:2px
  classDef geplant stroke-width:1px,stroke-dasharray:3 3
```

## Einstiegspunkte

| Einstieg | Führt zu |
| --- | --- |
| Neues Projekt am Rechner · R0 | C3 mit erster Frage, auf einem neuen Handy zuvor UC1 |
| QR-Code oder Adresse, noch nicht gekoppelt | Z1 Koppeln |
| Lesezeichen oder Homescreen | H1 Projektauswahl |
| Benachrichtigung | die Session (C3), der Pull Request (B2) oder die Unterhaltung (I2) |
| Neu laden, etwa nach einem Update | dieselbe Stelle wie vorher |

## Abgleich mit dem Code

Die Dateien liegen unter [`src/renderer/src/phone/`](https://github.com/MichaelKayos/Minimap/tree/a915f23496efa0f7bc1b271bafccaa0d177f6f3e/src/renderer/src/phone). `route.ts` und `composables/use-views.ts` nennen die Wege. Ein Knopf, ein Blatt und eine vollständige Seite werden getrennt bewertet.

| Ansicht | Heute im Code | Beschlossen oder geplant |
| --- | --- | --- |
| Z1 | `components/pairing/PairingView.vue` nimmt den QR-Code oder sechs Ziffern über `UPinInput` mit sechs Feldern. Bei manueller Eingabe löst die letzte Ziffer den Versuch aus (137). Nach einem Scan auf iPhone oder iPad geht die Browserwahl vor (`pairing/invitation.ts`). | Z2, Z3 und Kennungsvergleich gehören zu #384. |
| H1 | `components/projects/ProjectList.vue`, `composables/use-last-place.ts` und `last-store.ts` zeigen Projekte und den letzten erreichbaren Gegenstand (131, 132). `composables/use-project-gate.ts`, `use-chosen-project.ts` und `defaults-store.ts` beschränken die drei Listen auf das letzte verfügbare Projekt. „Alle Projekte“ ist dort entfallen (150). | Im Code zeigen die Berichte im Haus und die Agenten ohne Auswahl weiterhin Inhalte mehrerer Projekte. Im Entwurf gehört die Agentenliste zu genau einem Projekt. Die gesonderte Berichtsliste liegt außerhalb der zwölf Wege. |
| C1 | `components/sessions/SessionList.vue`, `SessionRow.vue`, `ChatFilters.vue` und `OrderRows.vue` enthalten Gruppen, Filter, Ordnen, Worktree und die wartende Frage auf bis zu zwei Zeilen. `composables/use-row-drag.ts` und `use-edge-swipe.ts` unterstützen langen Druck und Wischen aus der Mitte (133, 224, 225, 237). | Im neuen Entwurf ist die Frage vollständig lesbar. Die Mindmap in `MindMap.vue` nutzt die Sessionzeilen. [`visible`](https://github.com/MichaelKayos/Minimap/blob/a915f23496efa0f7bc1b271bafccaa0d177f6f3e/src/shared/remote/rows.ts#L25-L28) filtert beendete und archivierte Sessions sowie entfernte Arbeitsordner. Der bleibende Baum ist beschlossen (248). C2 und C6 folgen #385. |
| C3, C4, C5 | `components/sessions/SessionHeader.vue` und `SessionView.vue` führen zum Chat, `DecisionDock.vue` und `ApprovalBox.vue` zeigen Freigabe C (235). In `components/start/NewSession.vue` hängen die Vorgaben am Feld. `DraftSwitch.vue` und `DraftView.vue` wechseln zwischen Entwurf und Gespräch (134). | C4 zeigt alle Vorgaben einzeln mit sichtbarer Beschriftung. C5 ist als eigener Schritt mit Rückweg ins Gespräch dargestellt. |
| C3 im laufenden Chat | `components/sessions/SessionDock.vue`, `HaltDock.vue` und `composables/use-halt.ts` warnen beim Unterbrechen, wenn die nächste Nachricht ansteht (251). `src/main/remote-control/waiting-messages.ts` verwaltet wartende Nachrichten. | Für den Clickdummy genügt die Bestätigung mit Beispieltext. Eine echte Zustellung lässt sich damit nicht prüfen. |
| C8 | `components/sessions/SessionHeader.vue` trennt das Menü `ChatMenu.vue` von den Angaben `ChatSheet.vue` mit drei Reitern in `ChatFacts.vue` (260, 261). `ChatWorkplace.vue` öffnet den Arbeitsstand, `ChatDoings.vue` zeigt die Aktivität. `src/shared/remote/about.ts` enthält die Daten dazu (237, 242). Bei einem Lesefehler oder einem unerwartet als geschlossen gemeldeten Projekt fragt `composables/use-about.ts` nach 2,5 Sekunden erneut nach (238). | Das Ziel führt zum Pfad C6 und zum Feedback F1. Die Angaben zum Branch werden vor dem Öffnen erneut geprüft. |
| C3 und C8 | `components/chat/PageMark.vue` und `components/sessions/ChatPages.vue` verweisen auf erstellte Seiten. `sessions/facts.ts` zählt den Zwischenspeicher mit. `composables/use-chat-scroll.ts` rollt nach dem Senden ans Ende (254, 255, 257, 263). | Der Dummy zeigt einen Beispielbericht und Beispielzahlen. Er speichert keine echten Seiten. |
| C7 | `components/sessions/PublishBar.vue` für Ideen und `WorkBar.vue` für geeignete Chats prüfen vor dem Veröffentlichen. `PullButton.vue` bietet allein „PR erstellen“ mit Dateizahl an. `composables/use-work.ts` behält die letzte Zahl im Lauf (212, 270, 277). | Die eigene editierbare Seite mit Prüfung der Basis für Folge-PRs aus #385 bleibt geplant. Ein bestehender PR ist im Menü „Mehr“ und unter „Stand“ erreichbar. |
| B1, B2 | `components/pulls/PullList.vue`, `PullView.vue` und `PullTabs.vue` zeigen die PRs des gewählten Projekts und vier Detailreiter (135, 150). | Mehrere PRs je Arbeitsstand sind Zielbild. B3–B7 folgen #387. B8 und B9 sind der Vorschlag zum Studio am PR aus #386 und #394. Berichtstickets und verknüpfte Inhalte lassen sich schon lesen, der Ticketeditor B6 fehlt. |
| I1, I2 | `components/inbox/InboxList.vue` und `InboxThread.vue` zeigen lokale Unterhaltungen. `InboxLetter.vue` bietet die Wahl in der Nachricht an (136). | Reichweite pro Nachricht, Verteilung und I3 folgen #388. Das Eventlog in der Inbox (272) ist geplant und liegt außerhalb der zwölf Wege. |
| E1, E2, E3 | `components/settings/SettingsView.vue` trennt Projekt und Gerät. `UpdateNews.vue`, `components/agents/AgentList.vue` und `OpenAgent.vue` zeigen Stand, Agenten und Fehler am betroffenen Feld (136). | E4–E6 folgen #383, F1 und F2 folgen #390. Ereignisabos gelten für einen Chat. |
| Rahmen | `route.ts` und `components/navigation/TabBar.vue` setzen Backlog vor Chats (271). Leiste n2 behält Namen für Screenreader (232). `components/composer/PhoneComposer.vue` hat die feine Linie von Feld a. `AttachMenu.vue` enthält Einfügen und Dateiauswahl (231, 243). `components/navigation/DisconnectedBanner.vue` und `NewVersion.vue` verwenden `TopAlert` für schließbare Hinweise (137). | Für diesen Entwurf gilt weiterhin 222 mit Chats vor Backlog. Der Clickdummy verwendet die älteren Eingabekomponenten aus #386 mit eigenen Stilen. |
| Kopf und Feld | `components/frame/ScreenTop.vue` hat keine untere Linie (266). `components/composer/composer-buttons.css` zentriert die Zeichen (267). `components/sessions/SessionDock.vue` und `ComposeDock.vue` blenden „PR erstellen“ bei einem offenen PR aus (270). `ContextMeter.vue` zeigt den Kreis ohne Zahl (273). `components/ui/RowButton.vue` und `ApprovalBox.vue` verzichten auf Hervorhebung bei Berührung (259). | Ein vorhandener PR öffnet unter „Stand“ oder „Mehr“. Die Agentenwahl (268) wartet auf #395. |
| Session als Ziel | `composables/use-target.ts`, `target-store.ts` und `components/target/TargetDock.vue` halten eine Session geräteweit fest. `sessions/target-line.ts` nennt die wartende Frage oder Nachricht (269). | Im Dummy gilt das Ziel im Durchgang und beim simulierten Neuladen. Das separate Feedback bleibt getrennt. |
| Karte | `components/sessions/MapButton.vue`, `SessionHeader.vue`, `components/pulls/PullView.vue` und `components/pages/DocumentView.vue` führen zur Mindmap ab zwei Chats (274). | C2 zeigt zusätzlich die PR-Knoten und den geöffneten archivierten Baum. |
| Referenzen | Bei verfügbarem Suchbereich bindet `PhoneComposer.vue` bereits `components/mentions/MentionSheet.vue` ein. Die Suche läuft in `src/main/remote-control/mentions.ts` (246, Stufe 1). | „Aus Minimap“ kommt in diesem Zielbild erst später, nur für Claude, Codex und Ollama. Im Clickdummy bleibt das Menü bei zwei Einträgen. Weitere Quellen wie Worktrees und Pull Requests sind für Stufe 2 geplant. |

## Schritte am Rechner

|  | Schritt | Stand | Warum nicht am Handy | Abläufe |
| --- | --- | --- | --- | --- |
| R0 | Installation und erstes Projekt | geplant · zusammenhängender Erststart | Beispielordner, Vorschau, erster Chat. Der bestehende Einrichtungsdialog ist eine Grundlage. | Start |
| R1 | Remote Control einschalten | heute · [#372](https://github.com/MichaelKayos/Minimap/pull/372) | Smartphone-Symbol in der Titelleiste oder auf der Startseite; zeigt QR-Code und Zugangscode | UC1 |
| R2 | Freigabe am Terminal starten | geplant · [#384](https://github.com/MichaelKayos/Minimap/pull/384) | `minimap serve --remote --folder …` wählt die Projekte und zeigt den Code | UC1 |
| R3 | Rechte vergeben, später Kennung bestätigen | Rechte heute, Kennung geplant · [#372](https://github.com/MichaelKayos/Minimap/pull/372), [#384](https://github.com/MichaelKayos/Minimap/pull/384) | Kennung vergleichen. „Sessions starten“ und „Freigaben und Terminaleingaben“ sind anfangs aus. | UC1, UC3, UC4 |
| R4 | Projektordner aufnehmen, Projekt öffnen | heute · [#372](https://github.com/MichaelKayos/Minimap/pull/372) | Neue Ordner nimmt der Rechner auf. Ohne „Sessions starten“ öffnet man Projekte nur am Rechner. | Start, UC2 |
| R5 | Anmelden bei Anbieter und GitHub | heute · [#372](https://github.com/MichaelKayos/Minimap/pull/372) | Einmal je Rechner. Fehlt die Anmeldung, erklärt das Handy den Grund. | Start, UC4, UC5, UC10 |
| R6 | Autopilot einschalten | heute · [#372](https://github.com/MichaelKayos/Minimap/pull/372) | Auf dem Rechner, der bauen soll | Start, UC5 |
| R7 | Über einen PR entscheiden | Merge am Rechner heute · [#372](https://github.com/MichaelKayos/Minimap/pull/372) | Am Rechner oder auf GitHub. Rückmeldung „gemergt“ oder „ohne Merge geschlossen“ im Erststart geplant. Das Handy liest das Ergebnis. | Start, UC5, UC6 |
| R8 | Agent löschen, Zeichen und Farbe | heute · [#372](https://github.com/MichaelKayos/Minimap/pull/372) | Bleibt am Rechner | – |
