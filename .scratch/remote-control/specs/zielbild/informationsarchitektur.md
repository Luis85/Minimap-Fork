# Informationsarchitektur

Wie Remote Control ordnet, benennt und verbindet, was man am Handy sieht. Die Kennungen (C1, B2 …) sind dieselben wie in der [Sitemap](sitemap.md) und den [User Flows](user-flows.md).

## Drei Ebenen

| Ebene | Was gilt hier | Ansichten |
| --- | --- | --- |
| **Rechner** | Ein gekoppelter Rechner mit seinen Projekten. Gerät, Rechte und Feedback gehören hierher | Zugang, Haus, „Dieses Gerät“, Feedback |
| **Projekt** | Im Haus gewählt. Es gilt für Chats, Inbox, Backlog, Agenten, Watcher und jeden neuen Chat | die vier Reiter |
| **Gegenstand** | Ein Chat, eine Unterhaltung, ein Pull Request, ein Feature oder ein Ticket | was über einem Reiter aufgeht |

**Projekt wechseln** geht nur im Haus ([Ticket 208](https://github.com/MichaelKayos/Minimap/blob/feature/idee-bis-backlog/.scratch/remote-control/issues/208-projektauswahl-als-startseite.md)). Alle weiteren Ansichten gehören zum aktiven Projekt. „Weiter, wo du warst“ aktiviert das Projekt des letzten Chats und öffnet ihn direkt.

Chats, Inbox und Backlog zeigen im Kopf zuerst das aktive Projekt, darunter den Bereich. Die Zahlen an den Reitern gelten für dieses Projekt. Neue Nachrichten und die Freigabe zum Teilen gehören dazu. Beim Wechsel bleiben Texte für neue Chats und Inbox-Nachrichten im jeweiligen Projekt erhalten.

## Wie die Dinge zusammenhängen

```mermaid
flowchart LR
  E[Epic] -->|enthält| F[Feature] -->|enthält| T[Ticket]
  P[Pull Request] -->|setzt um| T
  C[Chat] -->|arbeitet an| P
  C -->|Zweig von| C
  P -->|baut auf| P
  A[Watcher] -->|beginnt| C
```

- **Epic, Feature, Ticket** sagen, *was* entstehen soll. Sie stehen im Backlog unter „Feature-Backlog“. Features ohne Epic und Tickets ohne Pull Request bleiben auffindbar.
- **Pull Request** sagt, *woran* gerade gearbeitet wird. Als Entwurf steht er in „Planung“, danach unter „Arbeitsstände“. Es bleibt derselbe Eintrag. Jeder Arbeitsstand hat mindestens einen Pull Request. Die Liste zeigt je Pull Request eine Zeile mit Nummer oder „lokal“. Innerhalb jeder Gruppe steht die jüngste Aktivität zuerst. Ein Branch allein ist kein Arbeitsstand.
Ein gemeinsamer Arbeitsstand erscheint einmal. Seine Pull Requests bleiben zusammen, auch wenn sie in verschiedenen Phasen sind. Der dringendste Stand bestimmt die Gruppe in dieser Reihenfolge: „Braucht dich“, „Autopilot arbeitet“, „Zur Prüfung“, „Offen“, „Abgeschlossen“. Der Reiter zählt einen Arbeitsstand nur einmal, auch wenn mehrere seiner Pull Requests warten. Erst wenn alle abgeschlossen sind, wechselt er zu „Abgeschlossene“. Die Zuordnung ist unabhängig von der Git-Basis.

- **Chat** ist das Gespräch *dazu*. Er kann ohne Pull Request beginnen; ein Pull Request kann mehrere Chats haben.
- **Herkunft und Basis sind zweierlei.** Der Pfad im Chatbaum zeigt, wo ein Gedanke entstand; er ändert sich nie. „Baut auf“ nennt die aktuelle Git-Basis; sie kann sich ändern.

**Ein Gegenstand, eine Ansicht.** Ein Pull Request erscheint in der Karte (C2) und in den Arbeitsständen (B1). Aus der Karte öffnet sich sein Chat (C3), aus dem Backlog seine Übersicht (B2). Beide verweisen mit einem Tipp aufeinander: der Pull Request im Kopf des Chats, „Zur Session“ in der Übersicht. „Zurück“ führt immer dorthin, woher man kam.

## Wo man was sucht

| Frage | Ansicht |
| --- | --- |
| Wo braucht mich jemand? | Zahl am Projekt (H1), an den Reitern, „Braucht dich“ in I1 und B1; Chats bleiben an ihrem Platz und nennen den Status in der Zeile |
| Was macht der Agent gerade? | C3 |
| Wie kam es zu dieser Änderung? | C6 Pfad |
| Wie weit ist das Feature? | B4 |
| Was ist fertig zum Prüfen? | B1 |
| Was darf dieses Handy? | E1, „Dieses Gerät“ |

## Benennung

| Wort | Bedeutet am Handy | Nicht verwechseln mit |
| --- | --- | --- |
| **Chat** | Eine Session, wie man sie liest und führt | *Unterhaltung*: Austausch mit Agenten in der Inbox |
| **Zweig** | Ein Chat, der aus einem anderen entstand | *Branch*: der Git-Branch, heißt am Handy immer „Branch“ |
| **Zettel** | Ein Chat oder Pull Request auf der Karte | – |
| **Arbeitsstände** | Der Bereich im Backlog mit meinen Pull Requests ([#387](https://github.com/MichaelKayos/Minimap/pull/387)) | *Arbeitsstand* im Glossar: der Kontext einer Session. Am Handy kommt dieses Wort sonst nicht vor |
| **Planung** | Entwürfe für Pull Requests, noch nicht übernommen | *Entwurf* einer Idee (C5) und *Draft-PR* auf GitHub |
| **Backlog** | Der Reiter mit drei Bereichen | *Feature-Backlog*: nur einer davon |

Ein Status steht immer als Wort da, nie nur als Farbe. Aktionen beginnen mit dem Gegenstand oder dem Verb, das geschieht: „PR erstellen“, „In Arbeitsstände übernehmen“, „An Autopilot geben“.

## Regeln der Navigation

1. **Zurück geht eine Ebene hoch:** Gegenstand, Liste, Haus. Erst vom Haus verlässt man die Seite. Kam man über einen Querverweis, führt Zurück dorthin.
2. **Ein Reiter öffnet immer seine Liste,** nie das zuletzt Geöffnete.
3. **Nichts springt.** Chats behalten ihren Platz, du sortierst sie per Ziehen ([Ticket 210](https://github.com/MichaelKayos/Minimap/blob/feature/idee-bis-backlog/.scratch/remote-control/issues/210-chats-bleiben-an-ihrem-platz.md)). Suche, Filter und Position bleiben beim Zurückkehren.
4. **Was nach außen geht, zeigt vorher eine Prüfansicht** mit Ziel und Leserkreis: Draft-PR (C7), öffentliche Nachricht (I2), Issue (F2).
5. **Fehlt ein Recht, fehlt der Knopf nicht wortlos:** Der leere Zustand oder die Stelle nennt das Recht und den Schritt am Rechner.
6. **Hinweise liegen über allem und lassen sich schließen:** getrennt, neue Fassung, Zugang beendet.

## Was je nach Rechner und Rechten fehlt

| Lage | Am Handy |
| --- | --- |
| Nur gekoppelt | Lesen und Aufträge an offene Sessions; keine neuen Chats, keine Freigaben |
| Dazu „Sessions starten“ | Neue Chats, Ideen, Inbox beantworten, geschlossene Projekte öffnen |
| Dazu „Freigaben und Terminaleingaben“ | Freigeben, Terminal bedienen, archivieren, Favoriten und Reihenfolge; mit beiden Rechten Agenten ändern |
| Rechner ohne Fenster ([#384](https://github.com/MichaelKayos/Minimap/pull/384)) | Nur die freigegebenen Projekte. Inbox und Agenten fehlen, bis es dafür einen freigegebenen Weg gibt; die Navigation hat dann vier Einträge |
| Erweiterung Inbox oder Pull Requests aus | Der Reiter fehlt |
| Ohne Git und GitHub | Chats, Inbox und das lokale Backlog funktionieren; CI, Reviews und Draft-PR fehlen mit Grund |

## Jede Ansicht

### Zugang

Gilt für: vor der Anmeldung, ohne Navigation.

| Ansicht | Stand | Was dort steht | Was man dort tut | Führt zu |
| --- | --- | --- | --- | --- |
| **Z1 Koppeln** | heute · [#372](https://github.com/MichaelKayos/Minimap/pull/372) | Sechs Ziffernfelder für den Zugangscode; auf dem iPhone zuerst „In Safari öffnen“ oder „Hier verbinden“; bei falschem oder abgelaufenem Code der Grund | Code eingeben, verbinden | Z2, H1 |
| **Z2 Warten auf den Rechner** | geplant · [#384](https://github.com/MichaelKayos/Minimap/pull/384) | Die Kennung dieses Handys, groß genug zum Vergleichen; kein Projektname | Warten, abbrechen | H1, Z1 |
| **Z3 Zugriff beendet** | geplant · [#384](https://github.com/MichaelKayos/Minimap/pull/384) | Dass der Zugang entzogen oder abgelaufen ist und wie man neu koppelt; keine alten Inhalte | Neu koppeln | Z1 |

### Haus

Gilt für: Rechner: alle Projekte.

| Ansicht | Stand | Was dort steht | Was man dort tut | Führt zu |
| --- | --- | --- | --- | --- |
| **H1 Projektauswahl** | beschlossen · 208 | Offene Projekte mit der Zahl der Chats, die dich brauchen; darunter „Nicht geöffnet“ und oben „Weiter, wo du warst“ | Projekt wählen, geschlossenes Projekt vom Rechner öffnen lassen | C1, C3 |

### Chats

Gilt für: das gewählte Projekt.

| Ansicht | Stand | Was dort steht | Was man dort tut | Führt zu |
| --- | --- | --- | --- | --- |
| **C1 Chats · Liste** | heute · [#372](https://github.com/MichaelKayos/Minimap/pull/372), 210, [#385](https://github.com/MichaelKayos/Minimap/pull/385) | Gespräche mit ihren Zweigen an festem Platz, Favoriten oben, eigene Gruppen; je Zeile Status als Wort, offene Frage, Pull Request | Öffnen, neuen Chat beginnen, per Ziehen sortieren, gruppieren, Favorit setzen | C3, C4, C2 |
| **C2 Chats · Karte** | geplant · [#385](https://github.com/MichaelKayos/Minimap/pull/385), heute Mindmap | Derselbe Baum wie die Liste, mit Chats und Pull Requests als Zetteln; die Linie vom ersten Chat zur Auswahl | Verschieben, zoomen, „Nur Pfad“, Zettel öffnen, Zweige zu einem Konzept zusammenführen | C3, C6, C4 |
| **C3 Chat** | heute · [#372](https://github.com/MichaelKayos/Minimap/pull/372) | Verlauf, offene Frage oder Freigabe, wartende Nachrichten; im Kopf Titel, Status, Pull Request. Zwei Sonderformen: „Nur lesen“ für fremde Sessions und der Bildschirm eines Terminals | Schreiben, antworten, freigeben, unterbrechen, an einer Antwort abzweigen, kopieren | C5, C6, C7, C8, B2, C1, F1 |
| **C4 Neuer Chat** | heute · [#372](https://github.com/MichaelKayos/Minimap/pull/372) | Eingabefeld mit Projekt, Arbeitsordner, Berechtigung, Modell und Aufwand; bei fremder Session die Auswahl, was übernommen wird | Ersten Auftrag senden, „Idee mit Draft-PR“ wählen | C3 |
| **C5 Entwurf einer Idee** | heute · [#372](https://github.com/MichaelKayos/Minimap/pull/372) | Ergebnis, Entscheidungen, offene Fragen und Tickets der Idee | Draft-PR anlegen, zum Gespräch zurück | C3, C7, B2 |
| **C6 Pfad** | geplant · [#385](https://github.com/MichaelKayos/Minimap/pull/385) | Alle Stationen vom ersten Chat bis hierher, nummeriert, mit Kerngedanken und Querverweisen | Station öffnen, zum zuletzt gezeigten Zettel zurück | C3, B2 |
| **C7 Draft-PR anlegen** | geplant · [#385](https://github.com/MichaelKayos/Minimap/pull/385), 212, für Ideen heute | Titel, Beschreibung, Repository, öffentlich oder privat, Basis, neuer Branch, geänderte Dateien | Prüfen, ändern, anlegen, abbrechen | B2, C3 |
| **C8 Mehr zum Chat** | heute · [#372](https://github.com/MichaelKayos/Minimap/pull/372) | Belegter Kontext, „Bei Änderung wecken“, Name | Umbenennen, wecken, archivieren mit Rückfrage | C3, C1 |

### Inbox

Gilt für: das gewählte Projekt.

| Ansicht | Stand | Was dort steht | Was man dort tut | Führt zu |
| --- | --- | --- | --- | --- |
| **I1 Inbox · Liste** | heute · [#372](https://github.com/MichaelKayos/Minimap/pull/372) | Unterhaltungen mit Agenten, zuerst „Braucht dich“; bei eingeschalteter Verteilung auch Nachrichten „Aus Git“ | Öffnen, neue Unterhaltung beginnen | I2, I3 |
| **I2 Unterhaltung** | heute · [#372](https://github.com/MichaelKayos/Minimap/pull/372), [#388](https://github.com/MichaelKayos/Minimap/pull/388) | Nachrichten, offene Fragen und Entscheidungen, Aufträge; je Nachricht „Lokal“, „Ausstehend“ oder „Veröffentlicht“ (#388) | Antworten, entscheiden, Auftrag starten, stoppen oder verwerfen, eine Nachricht öffentlich teilen | I1 |
| **I3 Über Git teilen** | geplant · [#388](https://github.com/MichaelKayos/Minimap/pull/388) | Repository, Remote, Branch „messages“, wer mitlesen kann, letzter Abgleich | Einschalten, ausschalten, jetzt abgleichen | I1 |

### Backlog

Gilt für: das gewählte Projekt.

| Ansicht | Stand | Was dort steht | Was man dort tut | Führt zu |
| --- | --- | --- | --- | --- |
| **B1 Backlog · Arbeitsstände** | heute · [#372](https://github.com/MichaelKayos/Minimap/pull/372), [#387](https://github.com/MichaelKayos/Minimap/pull/387) | Arbeitsstände mit einem oder mehreren Pull Requests, gruppiert nach dem, was gerade geschieht, zuerst „Braucht dich“; Fortschritt, CI, nächster Blocker; letzte Aktivität mit Zeitpunkt | Filtern, sortieren, abgleichen, öffnen, neue Idee | B2, C4 |
| **B2 Pull Request** | heute · [#372](https://github.com/MichaelKayos/Minimap/pull/372), [#385](https://github.com/MichaelKayos/Minimap/pull/385), [#387](https://github.com/MichaelKayos/Minimap/pull/387) | Vier Reiter: Übersicht mit dem, was zu tun ist, Änderungen, Prüfungen, Diskussion. Übersicht nennt Tickets, Feature, Sessions und die aktuelle Basis | Zur Session, Session starten, an Autopilot geben, Frage beantworten, PR abzweigen, Stufe und Blocker ändern (#387) | C3, C7, B6, B4, B1 |
| **B3 Backlog · Feature-Backlog** | geplant · [#387](https://github.com/MichaelKayos/Minimap/pull/387) | Epics mit ihren Features, Features ohne Epic, Tickets ohne Pull Request | Suchen, anlegen, priorisieren, verschieben, archivieren, mehrere Tickets für „PR planen“ wählen | B4, B6, B7 |
| **B4 Epic oder Feature** | geplant · [#387](https://github.com/MichaelKayos/Minimap/pull/387) | Ziel, Beschreibung, enthaltene Features oder Tickets, verknüpfte Pull Requests | Bearbeiten, zuordnen, Ticket anlegen, PR planen | B6, B7, B2 |
| **B5 Backlog · Planung** | geplant · [#387](https://github.com/MichaelKayos/Minimap/pull/387) | Entwürfe künftiger Pull Requests, nur lokal | Neuen PR planen, Entwurf fortsetzen oder verwerfen | B7 |
| **B6 Ticket** | geplant · [#387](https://github.com/MichaelKayos/Minimap/pull/387) | Beschreibung, Kriterien, Status, Zuständigkeit, Blocker, sein Feature und sein Pull Request | Status, Kriterien und Blocker ändern | B4, B2 |
| **B7 PR planen** | geplant · [#387](https://github.com/MichaelKayos/Minimap/pull/387) | Titel, Ziel, Umfang, gewählte Tickets in Reihenfolge, offene Fragen | Speichern, „In Arbeitsstände übernehmen“, verwerfen | B1, B5 |

### Einstellungen

Gilt für: Projekt und Gerät.

| Ansicht | Stand | Was dort steht | Was man dort tut | Führt zu |
| --- | --- | --- | --- | --- |
| **E1 Einstellungen** | heute · [#372](https://github.com/MichaelKayos/Minimap/pull/372), 208 | Zwei Teile. „Projekt“: Agenten, Watcher. „Dieses Gerät“: neue Chats, Benachrichtigen, Verbindung, Rechte und Kennung, Fassung, Installieren, Abmelden | Vorgaben ändern, benachrichtigen, installieren, abmelden | E2, E4, F1, Z1 |
| **E2 Agenten** | heute · [#372](https://github.com/MichaelKayos/Minimap/pull/372) | Agenten des Projekts mit „Freigegeben“ oder „Nicht freigegeben“ | Anlegen, öffnen | E3 |
| **E3 Agent** | heute · [#372](https://github.com/MichaelKayos/Minimap/pull/372) | Aufgabe, Fähigkeiten und Rechte des Agenten | Ändern, freigeben | E2 |
| **E4 Watcher** | geplant · [#383](https://github.com/MichaelKayos/Minimap/pull/383) | Je Watcher Ereignis, Agent, „Aktiv“, „Pausiert“ oder „Gesperrt“, letzter Treffer | Öffnen, neu anlegen | E5, E6 |
| **E5 Ereignis wählen** | geplant · [#383](https://github.com/MichaelKayos/Minimap/pull/383) | Durchsuchbarer Ereigniskatalog; nicht Wählbares mit Grund | Ereignis wählen | E6 |
| **E6 Watcher einrichten** | geplant · [#383](https://github.com/MichaelKayos/Minimap/pull/383) | Ereignis, Agent, Prompt; bei einem bestehenden auch der letzte Treffer | Aktivieren, pausiert speichern, bearbeiten, pausieren, fortsetzen, löschen | C3, E3, E4 |

### Feedback

Gilt für: immer Minimap, nie das Projekt.

| Ansicht | Stand | Was dort steht | Was man dort tut | Führt zu |
| --- | --- | --- | --- | --- |
| **F1 Feedback-Chat** | geplant · [#390](https://github.com/MichaelKayos/Minimap/pull/390) | Getrennter Chat mit dem Feedback-Agenten | Anliegen beschreiben, Rückfrage beantworten oder überspringen | F2, C3, E1 |
| **F2 Issue prüfen** | geplant · [#390](https://github.com/MichaelKayos/Minimap/pull/390) | Ziel, „öffentlich“, verwendetes Konto, Titel und Text zum Ändern | Veröffentlichen, zurück, abbrechen | F1, C3 |
