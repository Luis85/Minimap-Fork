# Informationsarchitektur

Wie Remote Control ordnet, benennt und verbindet, was man am Handy sieht. Die Kennungen (C1, B2 …) sind dieselben wie in der [Sitemap](sitemap.md) und den [User Flows](user-flows.md).

Das Ziel ist eine [Projektkarte](projektkarte.md), die mit den Gesprächen wächst. Am Anfang stehen ein Projekt und eine offene Frage. Später erschließen Liste, Karte, Pfad und Backlog dieselbe Arbeit von verschiedenen Seiten.

## Drei Ebenen

| Ebene | Was gilt hier | Ansichten |
| --- | --- | --- |
| **Rechner** | Ein gekoppelter Rechner mit seinen Projekten. Gerät, Rechte und Feedback gehören hierher | Zugang, Haus, „Dieses Gerät“, Feedback |
| **Projekt** | Im Haus gewählt. Es gilt für Chats, Backlog, Inbox, Agenten, Watcher und jeden neuen Chat | Chats, Backlog, Inbox und Projektteil der Einstellungen |
| **Gegenstand** | Ein Chat, eine Unterhaltung, ein Pull Request, ein Feature oder ein Ticket | was über einem Reiter aufgeht |

**Projekt wechseln** geht nur im Haus ([Ticket 208](https://github.com/MichaelKayos/Minimap/blob/a915f23496efa0f7bc1b271bafccaa0d177f6f3e/.scratch/remote-control/issues/208-projektauswahl-als-startseite.md)). Chats, Backlog und Inbox beziehen sich auf das gewählte Projekt. Die Geräteeinstellungen und das Feedback sind projektunabhängig. „Weiter, wo du warst“ aktiviert das zugehörige Projekt und öffnet den letzten erreichbaren Chat, Pull Request oder die letzte Unterhaltung über der jeweiligen Liste (131). Während der Prüfung bleibt die Zeile gesperrt. Beim ersten Start, nach Abmeldung, nach Entzug und bei geschlossenem Projekt oder gelöschtem Ziel fehlt sie. Ein Agentenblatt und ein angefangener neuer Chat überschreiben das Ziel nicht.

Chats, Backlog und Inbox zeigen im Kopf zuerst das aktive Projekt, daneben den Bereich. Die Zahlen an den Reitern gelten für dieses Projekt. Neue Nachrichten und die Freigabe zum Teilen gehören dazu. Beim Wechsel bleiben Texte für neue Chats und Inbox-Nachrichten im jeweiligen Projekt erhalten.

## Wie die Dinge zusammenhängen

```mermaid
flowchart LR
  R[Rechner] -->|gibt frei| J[Projekt]
  G[Gerät] -->|gekoppelt mit Rechten| R
  J -->|enthält| C[Chat]
  J -->|enthält| W[Arbeitsstand]
  W -->|ein oder mehrere| P[Pull Request]
  J -->|enthält| U[Unterhaltung]
  J -->|enthält| N[Agent]
  J -->|enthält| A[Watcher]
  U -->|mit| N
  U --> M[Nachricht]
  A -->|verwendet freigegebene Fassung| N
  C -->|arbeitet in| D[Hauptordner oder Worktree]
  D -->|bei Git| B[Branch]
  C -->|wartet auf| Q[Frage oder Freigabe]
  C -->|verweist auf| V[Erstellter Bericht]
  G --> FB[Feedback] --> I[Öffentliches Issue]
  J --> E[Epic] -->|enthält| F[Feature] -->|enthält| T[Ticket]
  P[Pull Request] -->|setzt um| T
  C -->|arbeitet an| P
  C -->|Zweig von| C
  C -->|klärt| Z[Prüfziel]
  Z -->|geprüft an| S[Studio-Stand]
  S -->|hat| O[Beobachtung]
  Z -->|wird Kriterium in| T
  P -->|baut auf| P
  P -->|bündelt| D1[Studio-Artefakt]
  D1 -->|zuständige Session| C
  D1 -->|hat Fassungen| S
  T -->|feste Grundlage| S
  T -->|in der App prüfen| A1[App-Stand]
  A1 -->|Rückmeldung zur Stelle| O
  A -->|bei Ereignis| C
```

- **Epic, Feature, Ticket** sagen, *was* entstehen soll. Sie stehen im Backlog unter „Features“ (Feature-Backlog). Features ohne Epic und Tickets ohne Pull Request bleiben auffindbar.
- **Pull Request** sagt, *woran* gerade gearbeitet wird. Als Entwurf steht er in „Planung“, danach unter „Arbeitsstände“. Es bleibt derselbe Eintrag. Jeder Arbeitsstand hat mindestens einen Pull Request. Die Liste zeigt je Pull Request eine Zeile mit Nummer oder „lokal“. Innerhalb jeder Gruppe steht die jüngste Aktivität zuerst. Ein Branch allein ist kein Arbeitsstand.
  Ein gemeinsamer Arbeitsstand erscheint einmal. Seine Pull Requests bleiben zusammen, auch wenn sie in verschiedenen Phasen sind. Der dringendste Stand bestimmt die Gruppe. Auf „Braucht dich“ folgen „Autopilot arbeitet“, „Zur Prüfung“, „Offen“ und „Abgeschlossen“. Der Reiter zählt einen Arbeitsstand nur einmal, auch wenn mehrere seiner Pull Requests warten. Erst wenn alle abgeschlossen sind, wechselt er zu „Abgeschlossene“. Die Zuordnung ist unabhängig von der Git-Basis.

- **Studio am PR** (Entwurf vom 27.12.2026 für #386 und #394). Sitemap, User-Flows, Clickdummy und Design-Assets haben jeweils eine Quelle. Eine Person nimmt eine Fassung ab. Die Planung und ihre Umsetzung erhalten eigene Sessions am selben PR. Das Umsetzungsticket verweist auf die abgenommene Fassung. Die Arbeitsfassung kann weitergehen.
- **Rückmeldung zum Entwurf** gehört zur gezeigten Fassung, Seite und gegebenenfalls zum Schritt. Aus dem App-Beispiel kommt die Breite hinzu. Die Notiz bleibt am Ticket, bis jemand daraus einen Auftrag formuliert. Der Weg zum öffentlichen Issue über F1 und F2 ist davon unabhängig.
- **Chat** ist das Gespräch *dazu*. Ein Chat kann ohne Pull Request beginnen. „PR erstellen“ setzt Änderungen am eigenen Branch und keinen offenen PR voraus. Nach Abschluss zählen wieder die dann vorhandenen Dateien (270, 277). Zu einem Pull Request können mehrere Chats gehören. Ein erstellter Bericht bleibt an der Antwort und unter „Verlauf“ in den Angaben zum Chat erreichbar (254, 255).
- **Verknüpfte Session** (269). Das Feld in C1 oder I1 bietet „Session wählen“ an, B2 bietet „An eine Session schreiben“. Das Ziel gilt zwischen den Seiten und geht am PR und in der Inbox vor. Die zwei Zeilen führen zum Gespräch und von dort zurück zur vorherigen Rollstelle. Senden bleibt auf der Seite. Wartende Texte gehören der Session. Für eine Freigabe öffnet man C3. Bei Unterbrechung, geschlossenem Projekt oder beendetem Chat bleibt der Entwurf gesperrt bei seinem Ziel. Im offenen Chat und beim Anlegen eines Chats ruht die Verknüpfung. Das eigenständige Feedback F1 bleibt getrennt. Das Kreuz löst nur die Verknüpfung.
- **Karte im Kopf** (274). C3, B2 und B6 bieten ab zwei zusammengehörigen Chats den direkten Weg nach C2 an. Mehrere Bäume stehen zur Wahl. Beim Öffnen ist der jeweilige Chat gewählt. Der Zurückweg führt zum Ursprung.
- **Ordner und Branch** beantworten unterschiedliche Fragen. In C1 sieht man den kurzen Worktree-Namen. C8 zeigt den vollständigen Namen oder „Hauptordner“, das Projekt und den aktuellen Branch. Nur der Name verlässt den Rechner. Bei einem Branchwechsel wird die Zuordnung vor dem Öffnen erneut geprüft. Der Link führt zum lokalen oder veröffentlichten PR in B2, auch nach Abschluss. Fehlt ein Arbeitsstand, steht dort der Grund oder „PR erstellen“ (237).
- **Agent und Watcher** gehören zum Projekt. Eine Freigabe gilt einer konkreten Agentenfassung. Nach einer Änderung wartet der Watcher auf eine neue Freigabe. Ein Treffer verweist auf den gestarteten Chat oder den Grund, warum kein Start möglich war.
- **Unterhaltungen** enthalten Nachrichten, Entscheidungen und Aufträge. Die Freigabe zum Teilen gilt dem Projekt, die Veröffentlichung jeweils einer Nachricht. Das Feedback an Minimap hat einen eigenen Verlauf und übernimmt keine Projektinhalte.
- **Herkunft und Basis sind zweierlei.** Der Pfad zeigt, wo ein Gedanke entstand. Diese Herkunft bleibt auch bei einem Wechsel der Git-Basis erhalten. „Baut auf“ nennt die aktuelle Basis.

**Ein Gegenstand, eine Ansicht.** Ein Pull Request erscheint in der Karte (C2) und in den Arbeitsständen (B1). Aus der Karte öffnet sich sein Chat (C3), bei fehlendem Chat direkt B2, aus dem Backlog seine Übersicht (B2). Im Chat öffnet „⋯“ das Menü mit dem verknüpften Pull Request an erster Stelle. Auch unter „Stand“ ist er erreichbar. In der Übersicht führt „Zur Session“ zurück zum Chat (260, 261). „Zurück“ führt immer dorthin, woher man kam.

**Erststart vom 27.12.2026.** R0 öffnet das erste C3. Die Antwort macht das Gespräch zur Wurzel. C5 zeigt die Übergabe an einen freigegebenen Agenten. Im Prüfchat gehört jede Beobachtung zu einer einzelnen Fassung. Der PR erhält das bestätigte Ziel als Ticket. In C6 stehen Projektwissen und Herkunft, in C4 die auswählbaren Angaben für den nächsten Auftrag. Im Folgechat öffnet jede übernommene Aussage ihre eigene Quelle. Fehlt der Zugriff, bleibt nur ein Hinweis sichtbar. Die erste Einrichtung und das Zusammenspiel mit dem Studio sind [Entwurf](projektkarte.md#abgrenzung-zum-gelesenen-code).

**Abzweigen.** Der neue Chat übernimmt die Beiträge bis zur gewählten Antwort. Seine Berechtigung folgt der Vorgabe für neue Chats. „Nur lesen“ bleibt erhalten. Eine Ausnahme oder „Alles erlauben“ gilt nur im ursprünglichen Chat. Das Eingabefeld zeigt die neue Berechtigung schon vor dem Senden (134, 235).

**Zusammenführen.** Das erste gewählte Gespräch ist der Ursprung. Weitere ausgewählte Gespräche bleiben als Querverweise erhalten. C2 markiert sie für die Auswahl gepunktet. C6 nennt erreichbare Quellen im Klartext und bietet den Rückweg zur vorherigen Stelle. Auf diese Weise bleiben Verzweigungen und weitere Ursprünge über denselben Bestand auffindbar.

## Wo man was sucht

| Frage | Ansicht |
| --- | --- |
| Wo braucht mich jemand? | Zähler am Projekt (H1) und an den Reitern, „Braucht dich“ in C1, I1 und B1. Chats bleiben am Platz und nennen den Status in der Zeile. |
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
| **Arbeitsstände** | Der Bereich im Backlog mit meinen Pull Requests ([#387](https://github.com/MichaelKayos/Minimap/pull/387)) | Im Glossar bezeichnet *Arbeitsstand* den Kontext einer Session. In C8 bezeichnet das Wort den verknüpften Eintrag in B1 |
| **Planung** | Entwürfe für Pull Requests, noch nicht übernommen | *Entwurf* einer Idee (C5) und *Draft-PR* auf GitHub |
| **Backlog** | Der Reiter mit drei Bereichen | *Feature-Backlog*: nur einer davon |

Ein Status steht immer als Wort da, nie nur als Farbe. Aktionen beginnen mit dem Gegenstand oder dem Verb, das geschieht: „PR erstellen“, „In Arbeitsstände übernehmen“, „An Autopilot geben“.

## Regeln der Navigation

1. **Zurück geht eine Ebene hoch:** Gegenstand, Liste, Haus. Erst vom Haus verlässt man die Seite. Kam man über einen Querverweis, führt Zurück dorthin.
2. **Ein Reiter öffnet seine Liste.** Für Chats, Backlog und Inbox gilt das letzte offene und für dieses Gerät freigegebene Projekt (150). Die Wahl übersteht einen Neustart der App. Beim Entkoppeln verfällt sie. Fehlt ein gültiges Projekt, bittet das Haus um eine Wahl. Es nennt keinen verborgenen Namen. Einstellungen und Feedback bleiben erreichbar.
3. **Nichts springt.** Chats behalten ihren Platz, du sortierst sie per Ziehen ([Ticket 210](https://github.com/MichaelKayos/Minimap/blob/a915f23496efa0f7bc1b271bafccaa0d177f6f3e/.scratch/remote-control/issues/210-chats-bleiben-an-ihrem-platz.md)). Suche, Filter und Position bleiben beim Zurückkehren.
4. **Was nach außen geht, zeigt vorher eine Prüfansicht** mit Ziel und Leserkreis. Das gilt für Draft-PR (C7), öffentliche Nachricht (I2), Issue (F2).
5. **Fehlt ein Recht, fehlt der Knopf nicht wortlos:** Der leere Zustand oder die Stelle nennt das Recht und den Schritt am Rechner.
6. **Verbindung und Update** erscheinen als schließbare Hinweise. Ein Entzug löscht die lokale Stelle samt Entwürfen und führt zu Z3. Kein Rückweg zeigt geschützte Inhalte.
7. **Gesten (224, 225).** Nach 450 ms hebt sich die Zeile. Die Zweige gehen beim Verschieben mit. „Ordnen“ bietet „Nach oben“ und „Nach unten“. Außerhalb der eigenen Reihenfolge erklärt die Liste den Wechsel, bevor sie umsortiert. Im Verlauf bleibt Markieren möglich.
8. **Wischen** bewegt in der installierten iPhone-App eine Ansicht pro Geste, rechts zurück und links wieder vor. Im Code von #372 gelten in der Mitte 104 px, bei schnellen Gesten 48 px, am Rand 72 bzw. 28 px (225). Am Rand hat der Wechsel Vorrang. In der Mitte rollt seitlicher Inhalt bis zum Anschlag, erst ein neuer Wisch navigiert. Bei Karte und Terminal gilt nur der Rand. Scrollen, Markieren, Schreibmarke, Regler, Zoom und Ziehen bleiben ungestört. Safari und Android nutzen ihre Browsergeste. Es gibt keinen Wechsel zum Nachbarreiter durch Wischen.

## Was je nach Rechner und Rechten fehlt

| Lage | Am Handy |
| --- | --- |
| Nur gekoppelt | Lesen und Aufträge an offene Sessions; keine neuen Chats, keine Freigaben |
| Dazu „Sessions starten“ | Neue Chats, Ideen, Inbox beantworten, geschlossene Projekte öffnen |
| Dazu „Freigaben und Terminaleingaben“ | Freigeben, Terminal bedienen, archivieren, wiederherstellen, Favoriten und Reihenfolge. Zum Ändern der Agenten braucht man beide Rechte. Für Watcher nimmt der Entwurf das ebenfalls an |
| Rechner ohne Fenster ([#384](https://github.com/MichaelKayos/Minimap/pull/384)) | Nur die freigegebenen Projekte. Inbox und Agenten fehlen, bis es dafür einen freigegebenen Weg gibt; die Navigation hat dann vier Einträge |
| Erweiterung Inbox oder Pull Requests aus | Der Reiter fehlt |
| Ohne Git und GitHub | Chats, Inbox und das lokale Backlog funktionieren; CI, Reviews und Draft-PR fehlen mit Grund |

## Jede Ansicht

Der Stand bezieht sich auf den Kern. Die Spalten daneben beschreiben das Ziel einschließlich der [späteren Ergänzungen](sitemap.md#abgleich-mit-dem-code). Bei I2, C7 und F2 gehört die Prüfung von Inhalt, Ziel und Leserkreis zum Vorgang. Ein unklarer Ausgang löst zuerst einen Abgleich aus.

### Zugang

Gilt für: vor der Anmeldung, ohne Navigation.

| Ansicht | Stand | Was dort steht | Was man dort tut | Führt zu |
| --- | --- | --- | --- | --- |
| **Z1 Koppeln** | heute · [#372](https://github.com/MichaelKayos/Minimap/pull/372) | Bei manueller Adresse sechs Felder für den Zugangscode (137). Der QR-Code enthält den Zugang. Auf iPhone und iPad erscheint nach dem Scan zuerst „In Safari öffnen“ oder „Hier verbinden“. Ist der Code falsch oder abgelaufen, nennt Z1 den Grund. | Code eingeben, verbinden | Z2, H1 |
| **Z2 Warten auf den Rechner** | geplant · [#384](https://github.com/MichaelKayos/Minimap/pull/384) | Die Kennung dieses Handys, groß genug zum Vergleichen; kein Projektname | Warten, abbrechen | H1, Z1 |
| **Z3 Zugriff beendet** | geplant · [#384](https://github.com/MichaelKayos/Minimap/pull/384) | Dass der Zugang entzogen oder abgelaufen ist und wie man neu koppelt; keine alten Inhalte | Neu koppeln | Z1 |

### Haus

Hier stehen die für das Gerät freigegebenen Projekte des Rechners.

| Ansicht | Stand | Was dort steht | Was man dort tut | Führt zu |
| --- | --- | --- | --- | --- |
| **H1 Projekte** | heute · 131, 132, 150, 208 | Offene Projekte mit der Zahl der Chats, die eine Antwort brauchen. „Nicht geöffnet“ steht darunter, „Weiter, wo du warst“ darüber. | Projekt wählen, geschlossenes Projekt vom Rechner öffnen lassen, letzte Stelle fortsetzen | C1, C3, B2, I2 |

### Chats

Die Inhalte gehören zum gewählten Projekt.

| Ansicht | Stand | Was dort steht | Was man dort tut | Führt zu |
| --- | --- | --- | --- | --- |
| **C1 Chats · Liste** | heute · [#372](https://github.com/MichaelKayos/Minimap/pull/372), 210, [#385](https://github.com/MichaelKayos/Minimap/pull/385) | Gespräche mit ihren Zweigen an festem Platz, Favoriten oben, eigene Gruppen. Jede Zeile nennt den Status als Wort und zeigt gegebenenfalls die vollständige Frage, Worktree und Pull Request (133, 224, 237) | Öffnen, neuen Chat beginnen, per Ziehen sortieren, gruppieren, Favorit setzen | C3, C4, C2 |
| **C2 Chats · Karte** | geplant · [#385](https://github.com/MichaelKayos/Minimap/pull/385), heute Mindmap | Derselbe Ursprung wie in der Liste, mit Chats und Pull Requests als Zetteln. Im geöffneten Baum bleiben auch archivierte Gespräche sichtbar (248) | Baum wechseln, verschieben, zoomen, oben „Nur Pfad“ filtern, unten „Pfad lesen“, Zettel öffnen, Zweige zu einem Konzept zusammenführen | C3, C6, B2 |
| **C3 Chat** | heute · [#372](https://github.com/MichaelKayos/Minimap/pull/372) | Verlauf und wartende Nachrichten. Eine Freigabe C ersetzt das Feld. Fragen erlauben auch eine eigene Antwort. Der Kopf zeigt Titel, Status, Kontextkreis und „⋯“ (273). „Nur lesen“ bei fremden oder archivierten Sessions. Ein Terminal hat seinen eigenen Bildschirm | Schreiben, antworten, freigeben, unterbrechen, an einer Antwort abzweigen, kopieren, Bericht, ursprünglichen Beitrag, Ausgangs-PR oder auslösenden Watcher öffnen. Archivierten Chat wiederherstellen | C1, C3, C4, C5, C7, C8, B2, E6 |
| **C4 Neuer Chat** | heute · [#372](https://github.com/MichaelKayos/Minimap/pull/372) | Projekt, Arbeitsordner, Berechtigung, Modell, Aufwand und Eingabefeld. Bei einer fremden Session oder einem Folgeauftrag aus dem PR stehen die Quellen zur Auswahl. | Quellen prüfen, Auftrag senden, „Idee mit Draft-PR“ wählen | C3, B2 |
| **C5 Entwurf einer Idee** | heute · [#372](https://github.com/MichaelKayos/Minimap/pull/372) | Ergebnis, Entscheidungen, offene Fragen und Tickets der Idee. Beim Erststart der Verlauf der Prüfstände | Prüfchat starten, PR-Entwurf prüfen, vorhandenen PR öffnen oder zum Gespräch zurück | C3, C7, B2 |
| **C6 Pfad** | geplant · [#385](https://github.com/MichaelKayos/Minimap/pull/385) | Alle Stationen vom ersten Chat bis hierher, nummeriert, mit Kerngedanken und Querverweisen | Station öffnen, „Auf Karte zeigen“, „Mit diesem Stand weiter“ oder zurück | C3, B2, C2, C4 |
| **C7 Draft-PR anlegen** | geplant · [#385](https://github.com/MichaelKayos/Minimap/pull/385), 212 mit Vorschau heute, auch für Ideen | Titel, Beschreibung, Repository, öffentlich oder privat, Basis, neuer Branch, geänderte Dateien | Prüfen, ändern, anlegen, abbrechen, ohne Git lokal planen | B2, B7, C3, C5 |
| **C8 Angaben und „Mehr“** | heute · [#372](https://github.com/MichaelKayos/Minimap/pull/372) | Zwei Blätter am selben Chat. „Stand“ zeigt Kontext, Kontingent, Ordner, Branch und Arbeitsstand. „Verlauf“ enthält Berichte, Aktivität und Verbrauch. „Umgebung“ nennt Anbieter, Modell, Recht und Projekt (237, 242, 255, 257, 261) | In „Mehr“ den PR, Pfad, die Karte oder Feedback öffnen, umbenennen, wecken, Archivieren bestätigen (260). In den Angaben den Arbeitsstand, Abos und Berichte öffnen | C3, C1, C2, C6, C7, B2, F1 |

### Backlog

Die Inhalte gehören zum gewählten Projekt.

| Ansicht | Stand | Was dort steht | Was man dort tut | Führt zu |
| --- | --- | --- | --- | --- |
| **B1 Backlog · Arbeitsstände** | heute · [#372](https://github.com/MichaelKayos/Minimap/pull/372), [#387](https://github.com/MichaelKayos/Minimap/pull/387) | Arbeitsstände mit einem oder mehreren Pull Requests. „Braucht dich“ steht zuerst. Fortschritt, CI, nächster Blocker und letzte Aktivität mit Zeitpunkt helfen bei der Auswahl. | Filtern, sortieren, abgleichen, öffnen, neue Idee | B2, B5, B3, C4 |
| **B2 Pull Request** | heute · [#372](https://github.com/MichaelKayos/Minimap/pull/372), [#385](https://github.com/MichaelKayos/Minimap/pull/385), [#387](https://github.com/MichaelKayos/Minimap/pull/387) | Die Übersicht nennt die nächste Aufgabe, Tickets, Feature, Sessions und aktuelle Basis. Weitere Reiter zeigen Änderungen, Prüfungen und Diskussion. [Im Entwurf](studio-am-pr.md) hängen hier auch die vier Design-Artefakte. | Clickdummy oder Studio öffnen, zur Session, Session starten, an Autopilot geben, Frage beantworten, PR abzweigen, „Pfad zur Idee“, Stufe und Blocker ändern (#387) | C3, C4, C6, C7, B6, B4, B1, B8, B9 |
| **B3 Backlog · Feature-Backlog** | geplant · [#387](https://github.com/MichaelKayos/Minimap/pull/387) | Epics mit ihren Features, Features ohne Epic, Tickets ohne Pull Request | Suchen, anlegen, priorisieren, verschieben, archivieren, im Feature mehrere Tickets für „PR planen“ wählen | B4, dort B6 und B7 |
| **B4 Epic oder Feature** | geplant · [#387](https://github.com/MichaelKayos/Minimap/pull/387) | Ziel, Beschreibung, enthaltene Features oder Tickets, verknüpfte Pull Requests | Bearbeiten, zuordnen, Ticket anlegen, PR planen | B6, B7, B2 |
| **B5 Backlog · Planung** | geplant · [#387](https://github.com/MichaelKayos/Minimap/pull/387) | Entwürfe künftiger Pull Requests, nur lokal | Neuen PR planen, Entwurf fortsetzen oder verwerfen | B7 |
| **B6 Ticket** | geplant · [#387](https://github.com/MichaelKayos/Minimap/pull/387) | Beschreibung, Kriterien, Status, Zuständigkeit, Blocker, Entscheidung, Feature und PR. Im Studio zusätzlich feste Grundlage, Session und Rückmeldungen | Status, Kriterien und Blocker ändern. Bei Studio-Tickets Umsetzung starten und Beispiel prüfen. Nur die Person bestätigt das Kriterium | B4, B2, B8, B9, C3 |
| **B7 PR planen** | geplant · [#387](https://github.com/MichaelKayos/Minimap/pull/387) | Titel, Ziel, Umfang, gewählte Tickets in Reihenfolge, offene Fragen | Speichern, „In Arbeitsstände übernehmen“, verwerfen | B1, B5 |
| **B8 Studio am PR** | geplant · [#394](https://github.com/MichaelKayos/Minimap/pull/394) und [Vorschlag für #386](studio-am-pr.md) | Clickdummy, Sitemap, User-Flows, Design-Assets, Fassungen und Prüfnotiz je PR | Anlegen, vergleichen, Änderung verlangen oder abnehmen, Umsetzung planen, sichtbare Fassung sichern | B2, B9, C3, B6 |
| **B9 Clickdummy** | geplant · [Vorschlag für #386](studio-am-pr.md) | Vollständige Vorlage im eigenen Zustand, Fassung, Seite und aktueller Schritt | Bedienen, Seite oder Ablauf wählen, Änderung beauftragen. Im App-Beispiel Rückmeldung am Ticket festhalten. Der Referenzstand bleibt lesend | B2, B8, B6, C3 |

### Inbox

Die Inhalte gehören zum gewählten Projekt.

| Ansicht | Stand | Was dort steht | Was man dort tut | Führt zu |
| --- | --- | --- | --- | --- |
| **I1 Inbox · Liste** | heute · [#372](https://github.com/MichaelKayos/Minimap/pull/372) | Unterhaltungen mit Agenten, zuerst „Braucht dich“; bei eingeschalteter Verteilung auch Nachrichten „Aus Git“ | Öffnen, neue Unterhaltung beginnen | I2, I3 |
| **I2 Unterhaltung** | heute · [#372](https://github.com/MichaelKayos/Minimap/pull/372), [#388](https://github.com/MichaelKayos/Minimap/pull/388) | Nachrichten, offene Fragen, Entscheidungen und Aufträge. Jede Nachricht trägt „Lokal“, „Ausstehend“ oder „Veröffentlicht“ (#388). | Antworten, entscheiden, Auftrag starten, stoppen oder verwerfen, eine Nachricht öffentlich teilen | I1, I3 |
| **I3 Über Git teilen** | geplant · [#388](https://github.com/MichaelKayos/Minimap/pull/388) | Repository, Remote, Branch „messages“, wer mitlesen kann, letzter Abgleich | Einschalten, ausschalten, jetzt abgleichen | I1, I2 |

### Einstellungen

Projekt und Gerät haben je einen eigenen Abschnitt.

| Ansicht | Stand | Was dort steht | Was man dort tut | Führt zu |
| --- | --- | --- | --- | --- |
| **E1 Einstellungen** | heute · [#372](https://github.com/MichaelKayos/Minimap/pull/372), 208 | Zwei Teile. „Projekt“ mit Agenten und Watchern. „Dieses Gerät“ mit Vorgaben für neue Chats, Benachrichtigungen, Verbindung, Rechten, Kennung, Fassung samt Update-Hinweisen (136), Installation und Abmeldung | Vorgaben ändern, Feedback geben, benachrichtigen, installieren, abmelden | E2, E4, F1, Z1 |
| **E2 Agenten** | heute · [#372](https://github.com/MichaelKayos/Minimap/pull/372) | Agenten des Projekts mit „Freigegeben“ oder „Nicht freigegeben“ | Anlegen, öffnen | E3 |
| **E3 Agent** | heute · [#372](https://github.com/MichaelKayos/Minimap/pull/372) | Aufgabe, Fähigkeiten und Rechte des Agenten | Ändern, freigeben | E2, E6 |
| **E4 Watcher** | geplant · [#383](https://github.com/MichaelKayos/Minimap/pull/383) | Je Watcher Ereignis, Agent, „Aktiv“, „Pausiert“ oder „Gesperrt“, letzter Treffer | Öffnen, neu anlegen | E5, E6 |
| **E5 Ereignis wählen** | geplant · [#383](https://github.com/MichaelKayos/Minimap/pull/383) | Durchsuchbarer Ereigniskatalog; nicht Wählbares mit Grund | Ereignis wählen | E6 |
| **E6 Watcher einrichten** | geplant · [#383](https://github.com/MichaelKayos/Minimap/pull/383) | Ereignis, Agent und Prompt. Bei bestehenden Regeln ist auch der letzte Treffer sichtbar. | Aktivieren, pausiert speichern, bearbeiten, pausieren, fortsetzen, löschen | C3, E3, E4, E5 |

### Feedback

Feedback ist an Minimap gerichtet und vom Projekt getrennt.

| Ansicht | Stand | Was dort steht | Was man dort tut | Führt zu |
| --- | --- | --- | --- | --- |
| **F1 Feedback-Chat** | geplant · [#390](https://github.com/MichaelKayos/Minimap/pull/390) | Getrennter Chat mit dem Feedback-Agenten | Anliegen beschreiben, Rückfrage beantworten oder überspringen | F2, C3, E1 |
| **F2 Issue prüfen** | geplant · [#390](https://github.com/MichaelKayos/Minimap/pull/390) | Ziel, „öffentlich“, verwendetes Konto, Titel und Text zum Ändern | Veröffentlichen, zurück, abbrechen | F1 |

### Was nach einer Unterbrechung zusammenbleibt

Im Entwurf vom 27.12.2026 gelten zusätzlich diese Regeln aus der [Durchsicht](review.md).

- **Projekt → Agent → Text.** Der neue Brief in I1 behält seine Empfänger-ID bei. Fehlt der Agent, bleibt die Eingabe stehen, bis eine gültige Auswahl vorliegt. In I2 schließt nur eine gewählte Möglichkeit die Entscheidung. Eine Rückfrage bleibt privat.
- **Projekt → Plan → Tickets.** In B7 bleiben Titel, Umfang, Blocker und Ticketauswahl bis zum Sichern, Übernehmen oder Verwerfen beieinander. Die Liste zeigt nur bewusst gesicherte Entwürfe. B4 erzeugt beim bloßen Öffnen keinen bleibenden leeren Eintrag.
- **Chat → Antwort → Zweig.** Beim Abzweigen gilt das aktuelle Startrecht. Eine abgewiesene Übergabe behält Text und Dateien. Auf der Karte zählen nur noch vorhandene, zum Projekt gehörende Gespräche.
- **Auftrag → Freigabe → Folge.** Bei einem Entzug bleibt der Grund für eine offene Frage sichtbar, wenn der Rechner ihn liefert. Das Gerät bietet nur erlaubte Handlungen an. Nach der Entscheidung steht ihr Umfang im Verlauf. Eine Freigabe für diese Session ist im Beispiel auf denselben Befehl beschränkt.
- **Auftrag → Kontext → Quelle.** C1 und C4 unterscheiden den freien Einstieg, eine Idee, die Fortsetzung eines bestimmten Gesprächs und den Auftrag aus einem bestimmten PR. Text, Arbeitsordner, Aufwand und Kontext bleiben beim jeweiligen Einstieg. Wer einen Beleg öffnet, landet an der dazugehörigen Stelle. Auf gewöhnlichem Weg geht es zur bisherigen Lesestelle.
- **Chat → Archiv → Wiederherstellung.** In C1, den Zählern und den Hinweisen fehlen archivierte Gespräche. Im geöffneten, freigegebenen Baum behält C2 ihre Kennungen, Beziehungen und Angaben. Nach einem Projektwechsel ist der zuletzt geöffnete Baum je Projekt erreichbar. Wird ein ganzer Baum archiviert, merken sich die Pfeile von C2 seinen Rückweg. Erst das Öffnen mit gültigem Zugriff liefert den Verlauf. Ein Entzug der Projektfreigabe löscht die Verweise. C3 öffnet den Verlauf lesend. Ohne das Recht zum Archivieren fehlt „Wiederherstellen“. Eine frühere Auswahl in C2 gilt nach dem Archivieren nicht mehr. Ein beendeter Chat lässt sich weiterverwenden (248).
- **PR → Ticket → Prüfung.** Ein Auftrag an den Autopiloten, eine Bestätigung im Studio, ein CI-Lauf und eine Abnahme sind verschiedene Belege. Ein Abschluss am Rechner lässt die Haken im Ticket unverändert. Ohne Merge bleibt im Beispiel die Umsetzung offen. Nur eigene PR-Daten erscheinen in B2.
- **Feedback → Vorschau → Issue.** Eine Korrektur bleibt erhalten, auch eine geleerte Beschreibung. Nach Verlassen einer laufenden Veröffentlichung führt F1 mit „Status prüfen“ zurück zum unveränderten Inhalt in F2. Erst das bestätigte Issue beendet den Vorgang.
- **Ablauf → Prüfschritt → Urteil.** Diese drei Begriffe gehören ausschließlich zur [Prüfhilfe](../../prototype/zielbild/README.md#schritt-für-schritt-prüfen). Ein Schritt beschreibt den Ausgangspunkt und ein Ergebnis. Eine eigene Bewertung ist davon unabhängig. Die Testleiste fügt keine Produktansicht und kein weiteres Projektobjekt hinzu.

## Erststart und Abschluss am Rechner

R0 und R7 rahmen den [Erststart](user-flows.md#start--vom-ersten-chat-zum-ergebnis) ein. Die folgenden Übergänge beschreiben das Ziel auch für die übrigen [Rechnerschritte](sitemap.md#schritte-am-rechner). Am Handy sichtbar sind jeweils die Folgen, etwa die geänderten Rechte. Die Prüfhilfe simuliert die Rückmeldung zu R7.

| Schritt | Einstieg | Rückweg | Leerzustand | Fehler | Wiedereinstieg |
| --- | --- | --- | --- | --- | --- |
| R0 | Erste Installation oder im Prototyp „Start“ | Vorschau → Name → Beginn. Beispielprojekte führen zu H1 | Erstes Projekt benennen oder Beispiel einsetzen | Ungültiger Name am Feld. Ordner gesperrt → Zugriff prüfen und erneut versuchen | Name bleibt beim Zurückgehen. Nach dem Einrichten führt C1 bis zur ersten Nachricht zum leeren C3 |
| R1 | Smartphone-Symbol in der Titelleiste oder Startseite | Zur aufrufenden Seite | Remote Control einschalten | Code abgelaufen → neuen Zugangscode am Rechner holen | Bei bestehender Kopplung direkt H1, sonst Z1 |
| R2 | Terminal mit Projektordner | Terminal verlassen, am Handy auf Rückmeldung achten | Ordner wählen | Weder Ordner noch Rechner erreichbar → Freigabe am Rechner prüfen | Verbindung neu prüfen, falls nötig über Z1 koppeln |
| R3 | Zugriffsanfrage bzw. Gerät am Rechner | Zur Geräteliste | Beide zusätzlichen Rechte anfangs aus | Kennung weicht ab → nicht bestätigen. Entzug → Z3 | Aktuelle Rechte neu lesen und konkrete Aktion erneut prüfen |
| R4 | Am Rechner Ordner auswählen oder Projekt öffnen | Zur Projektwahl | Erstes Projekt einrichten | Ohne Recht „Sessions starten“ ein geschlossenes Projekt am Rechner öffnen | In H1 dasselbe Projekt wählen |
| R5 | Fehlende Anmeldung bei Anbieter oder GitHub | Zur vorherigen Arbeit | Konto am Rechner verbinden | Ohne Anmeldung keinen Auftrag oder öffentliche Aktion bestätigen | Zur jeweiligen Vorschau zurückkehren, Ziel und Konto prüfen |
| R6 | Rechner wählen, auf dem der Autopilot arbeiten soll | Zum Arbeitsstand | Vor Übergabe mindestens ein Ticket zuordnen | Lauf oder offene Frage → im Chat klären | Stand des PR prüfen, nur ausstehende Übergabe auslösen |
| R7 | B2 meldet „zur Prüfung“. Entschluss am Rechner, im Beispiel unter der aktuellen Prüfaufgabe | Ohne Entscheidung zu B2 | Ausgang ausstehend | Getrennt oder Zugriff fehlt → keine Bestätigung, erneut abgleichen | B2 und C6 nennen denselben gemeldeten Ausgang. Das Ticket zeigt die Entscheidung zum Test |
| R8 | Agentenverwaltung am Rechner | Zur Agentenliste | Ersten Agenten anlegen | Agent fehlt → zugehörige Auswahl am Handy erneuern | E2 erneut lesen, Freigabe der eingesetzten Fassung prüfen |

## Einstieg und Rückkehr für alle 32 Ansichten

Jede Zeile ist ein Prüffall für das Ziel. Bei Direktlinks gilt der angegebene Ersatzweg. Sonst hat der tatsächliche Ursprung Vorrang. „Leer“ meint bei Formularen den ersten sinnvollen Schritt und bei Detailseiten auch einen fehlenden Gegenstand. Ein Fehler löscht keine Eingabe. Bei einem entzogenen Zugang hat Z3 Vorrang.

| Ansicht | Einstieg | Rückweg | Leer | Fehler und Ausweg | Wiedereinstieg |
| --- | --- | --- | --- | --- | --- |
| Z1 | Adresse oder QR-Code | Browser schließen | Manuell erste Ziffer eingeben oder nach Scan Browser wählen | Falscher Code → restliche Versuche, nach fünf Fehlern oder 30 Minuten neuen Code holen | Neuer Code, keine alten Ziffern |
| Z2 | Gültiger Code | Abbrechen → Z1 | Bis zur Kennung warten | Abweichung → am Rechner ablehnen, Z1 | Offene Anfrage prüfen, sonst neu koppeln |
| Z3 | Gerät entfernt oder Kopplung abgelaufen | Nur Z1 | Keine alten Inhalte | Rechner unerreichbar → Netz und Freigabe prüfen | Erneut koppeln |
| H1 | Bekanntes Gerät, Haus, Z2 oder Reiter ohne gültiges Projekt | Browser verlassen | Wahl erklären, ohne freigegebenes Projekt R4, ohne letzte Stelle keine Zeile | Öffnen scheitert → am Projekt erklären, erneut versuchen | Projektwahl, optional „Weiter, wo du warst“ |
| C1 | Projekt oder Chats | Haus | Im ersten Projekt „Ersten Chat öffnen“, sonst ersten Auftrag schreiben | Startrecht fehlt → R3, bestehende Chats lesen | Eigene Ordnung, Filter, Scrollposition und Text je Projekt |
| C2 | Karte in C1, „Auf Karte zeigen“ in C6 oder C8, „Abgezweigte Chats“ in C8 | Aufrufende Ansicht | Ersten Chat in C1 beginnen | Zettel fehlt → Liste öffnen. Archiviert → vor dem Zusammenführen in C3 wiederherstellen | Auswahl, Ausschnitt und Zoom je Projekt. Archiv des geöffneten Baums erneut prüfen |
| C3 | R0, C1, C2, C4, C5, B2, C6, E6, H1, anderer Chat oder Nachricht | Ursprung, bei R0 oder Benachrichtigung C1 | Ersten Bauwunsch erfragen, Auftrag schreiben oder „Nur lesen“ erklären | Unbestätigt → Stand abfragen, nie blind wiederholen | Verlauf, Entwurf, wartende Frage und Warteschlange je Chat |
| C4 | C1, „Neue Session“ in B2, „Neue Idee“ in B1, Fortsetzen in C3 oder „Mit diesem Stand weiter“ in C6 | Zur Quelle | Ohne Auswahl nur den Auftrag senden | Belegter Ordner → „Nur lesen“ oder neuer Worktree. Quelle fehlt → Zugriff prüfen | Entwurf je Projekt und Quelle. Auswahl beim Nachlesen bewahren. Bei unklarem Start denselben prüfen |
| C5 | „Entwurf ansehen“ oder „Nachbessern“ in C3 | Zum Gespräch | Ziel ergänzen | Freigabe fehlt → E3. Offene Frage → C3, Autopilot wartet | Jüngste Fassung, vorherige Prüfstände und offene Fragen |
| C6 | C8, C2 oder „Pfad zur Idee“ in B2 | Derselbe Chat, Kartenausschnitt oder PR | Nur die Wurzel zeigen | Station fehlt → zum letzten erreichbaren Zettel | Pfad zur gewählten Station, beim ersten Gespräch direkt zur Idee |
| C7 | C3, C5, C8 oder B2 | Abbrechen → Ursprung, aus „Stand“ zurück zu C3 | Titel ergänzen | Basis geändert → Vorschau erneuern, ohne Git lokal planen | Titel und Beschreibung behalten. Bei fehlender Bestätigung „PR-Status prüfen“, bei offenem PR direkt zu B2 |
| C8 | Im Kopf von C3 den Kontextkreis für Angaben oder „⋯“ für „Mehr“, am Bericht direkt „Verlauf“ | Schließen → C3 an der Lesestelle | Beim Kontext „nicht gemessen“, sonst „unbekannt“, leeren „Verlauf“ ausblenden | Recht fehlt → R3, Branchwechsel → Zuordnung aktualisieren, Lesefehler nach Rechnerneustart → erneut abfragen | Vom PR ins aufrufende Blatt, beim Öffnen über den Kreis wieder „Stand“ |
| B1 | Backlog, B7 | Haus | Neue Idee oder Planung | GitHub fehlt → lokalen Stand mit Zeitpunkt zeigen | Zur Gruppe mit Filter und Position zurück |
| B2 | B1, C2, C3, C5, C6, C7, C8, B4, B6, B8 oder H1 | Ursprungszeile, Chat oder dessen Blatt C8 | Ohne Session Start anbieten. Ohne Entwurf Clickdummy anlegen. Fehlende Plattformdaten benennen | Rote Prüfung → im Chat beheben. Blocker vor Übergabe nennen. Offene Frage → zur betreffenden Session. Lokal keine GitHub-Daten | Gleicher PR und Detailreiter. Abschluss über R7 beendet noch laufende Studio-Aufträge im Beispiel |
| B3 | „Features“ im Backlog | Arbeitsstände oder Haus | Epic oder Feature anlegen | Kein Treffer → Suche ändern, beschädigten Eintrag kennzeichnen | Suche und Position je Projekt |
| B4 | B3, B2 oder B6 | Zur Quelle | Erstes Feature im Epic oder Ticket im Feature anlegen | Konflikt → eigenen Stand zum Vergleich behalten | Gewählter Eintrag mit Tickets und PRs. Ganz leere Neuanlage entfällt |
| B5 | „Planung“ oder Sichern in B7 | Arbeitsstände oder Haus | PR planen | Defekten Entwurf kennzeichnen, andere bleiben lesbar | Gespeicherten lokalen Entwurf wählen |
| B6 | B4, B2, B8 oder Auftrag in C3 | Zum Auslöser. Aus der App-Probe zur gespeicherten Notiz | Fehlende Kriterien bzw. fehlenden PR benennen | Ohne Grundlage Umsetzung sperren. Bei neuerer Fassung beide Stände unterscheiden | Status, Kriterien und feste Grundlage neu lesen, auch nach Merge. Aktivität in B1 |
| B7 | B4 oder B5, lokal aus C7 | Ursprung, Sichern → B5 | Titel vergeben, Tickets freiwillig | Ohne Titel nur Entwurf, bei Konflikt Eingaben behalten | Auswahl und Text bei Rückkehr zum Plan erhalten, gesicherten Entwurf in B5 fortsetzen |
| B8 | Studio oder „Clickdummy anlegen“ in B2, Prüfung in C3 oder Grundlage in B6 | Zum Auslöser, „Zum PR“ verkürzt den Weg | Vorlage anlegen, Zweck angeben | Fehlendes Recht oder Verbindung → Stand zeigen, Start und Abnahme sperren. Unterbrochenen Auftrag am PR erneut starten | Fassung, Prüfnotiz und angefangener Plan bleiben ihrer Grundlage zugeordnet. Zu älteren Abnahmen über „Fassungen“ |
| B9 | Aus B2 oder B8. Aus B6 zum Lesen, App-Beispiel oder Bearbeiten einer Rückmeldung | Pfeil zum Auslöser. Die innere Leiste wechselt nur die Beispielseite | Beim ersten Mal C1, andere Seite oder Ablauf wählbar | Fehlende Fassung → zum Ursprung. Ladefehler → neu öffnen. Ohne Verbindung bleibt die Rückmeldung erhalten | Letzte Seite am PR. Entwurf nur an derselben Stelle gezielt übernehmen. Erneut eröffnete Abläufe beginnen mit frischen Beispieldaten |
| I1 | Inbox | Haus | Agent wählen und schreiben | Nur lesbar → „Sessions starten“ am Rechner | Projektliste mit Entwurf und zugehörigem Empfänger |
| I2 | I1, H1 oder Nachricht | I1 | Erste Nachricht an den Agenten | Abgleich fehlt → „Ausstehend“, lokal weiterarbeiten | Wahl und Notiz nach I3 behalten, Rückfrage lässt Entscheidung offen, neue Nachricht wieder lokal |
| I3 | I1 oder Reichweite in I2 | Aufrufende Liste oder Unterhaltung | Teilen aus → Ziel und Leserkreis prüfen | Kein Git → lokal, fehlendes Schreibrecht → nur lesen | Projektweite Einstellung prüfen, nichts automatisch veröffentlichen |
| E1 | Einstellungen, auch ohne Projekt | Haus | Ohne Wahl nur Gerät, Feedback und Hinweis aufs Haus | Benachrichtigungen blockiert → Systemrechte prüfen | Vorgaben und Verbindungsstand, Abmeldung → Z1 |
| E2 | Projekt in E1 | E1 | Ersten Agenten anlegen | Fehlende Rechte → R3 | Aktuelle Freigaben je Projekt |
| E3 | E2 oder E6 | Agentenliste oder Watcher-Entwurf | Name und Aufgabe eingeben | Name fehlt oder ist vergeben → Feld berichtigen. Geänderte Fassung → Rechte erneut prüfen und freigeben | Gespeicherte Fassung mit ihrem Freigabestand |
| E4 | Projekt in E1 | E1 | Erstes Ereignis wählen | Gesperrt → betroffenen Agenten in E6 prüfen | Gespeicherter Stand und letzter Treffer |
| E5 | Neuer Watcher oder Ereignis in E6 | E4 oder E6 | Suche leeren | Gesperrte Quelle mit Grund, andere wählen | Gewähltes Ereignis in E6 übernehmen |
| E6 | E4, E5 oder Treffer in C3 | Zum Aufrufer, nach E3 zum Entwurf | Agent und Prompt ergänzen | Fehlende Freigabe → E3. Getrennt → Angaben lesen, nach Verbindung erneut prüfen | Eingaben nach E3 erhalten, Treffer öffnet C3. Dort zeigt „Vom Watcher“ zurück zur Regel |
| F1 | C8 oder E1 | Ursprünglicher Chat oder E1 | Anliegen schreiben | Verbindung fehlt → Text behalten | Getrennter Feedback-Entwurf oder bestätigtes Issue |
| F2 | F1 nach Antwort oder Überspringen | F1, dann Ursprung | Titel und Text prüfen | Konto fehlt → kopieren, Ausgang unklar → Status prüfen | Korrekturen erhalten, nach Erfolg die Issue-Nummer in F1 |
