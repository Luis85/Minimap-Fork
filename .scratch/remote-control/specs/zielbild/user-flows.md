# User Flows

Jeder Ablauf lässt sich im [Clickdummy](../../prototype/zielbild/README.md) mit seiner Kennung öffnen. Die Schritte zeigen das Ziel vom 27.12.2026. „Heute“ bezieht sich nur auf den [Codeabgleich mit #372](sitemap.md#abgleich-mit-dem-code) bei `a915f23496`. Für jede einzelne Ansicht gibt es [Einstieg, Rückweg, Leerzustand, Fehler und Wiedereinstieg](informationsarchitektur.md#einstieg-und-rückkehr-für-alle-32-ansichten).

**Rahmen für Erststart, UC1–12 und Studio.** Im ersten Projekt beginnt man mit einer Idee. Wer schon Projekte hat, wählt eines im Haus. Es folgen Chats, Backlog, Inbox und Einstellungen (222). n2 zeigt die Zeichen mit zugänglichen Namen und die aktive Kapsel (232). Chats, Backlog und Inbox beginnen mit der Liste im zuletzt gewählten Projekt. Das Backlog beginnt mit „Arbeitsstände“. Bei fehlender Wahl bleibt man im Haus. Einstellungen sind auch dann erreichbar (150). „Zurück“ folgt dem tatsächlichen Weg.

Zum Prüfen unter der Überschrift den Weg aufklappen. Jeder Schritt nennt Startansicht und Aufgabe. Der Pfeil führt zum sichtbaren Ergebnis. „Was zusammengehört“ benennt die beteiligten Dinge und ihre Beziehungen. Eine Gegenprobe beschreibt den nächsten Durchgang. Beides steht auch unter „Alle Schritte“ im Clickdummy. [Im Clickdummy](../../prototype/zielbild/README.md#schritt-für-schritt-prüfen) lassen sich Beobachtung und Verbesserung je Schritt festhalten.

**Zweite Runde.** Zu jedem Weg gibt es eine [Produktfrage mit Gegenprobe](produktreview.md#jeden-weg-einmal-anders-gehen). Beim Erststart nach dem Merge das Ticket öffnen. Prüfziel, Antwort an den Autopiloten, Ergebnis der Prüfungen und Haken sind einzeln nachzulesen. Bei der Wiederholung „Ohne Merge geschlossen“ wählen und vergleichen, welchen Stand der nächste Agent erhält.

**Archiv ausprobieren · 248 vom 27.12.2026.** Im Beispielprojekt „Shop“ den Chat „Ton der Fehlermeldungen“ öffnen. Er ist beendet. „Mehr“ → „Archivieren“ → bestätigen. In der Liste fehlt der Chat. „Karte“ → „Verlauf lesen“ → „Mehr“ → „Pfad“ zeigt weiterhin, wie die Antwort entstanden ist. Zurück und „Wiederherstellen“ wählen. Nun lässt sich wieder schreiben. Die Gegenprobe ohne das Recht „Freigaben und Terminaleingaben“ lässt den Verlauf lesbar und blendet die Wiederherstellung aus.

Für die Prüfung mit vielen Gesprächen öffnet „Prototyp“ → „Lagen“ → „Karte mit 100 Chats“ dieselbe Ansicht C2 mit 80 archivierten Gesprächen und einem Pull Request. [Den Versuch wiederholen](../../prototype/zielbild/README.md#gegenproben-im-selben-entwurf).

Rechtecke zeigen Schritte am Handy mit der Kennung aus der [Sitemap](sitemap.md). Sechsecke stehen für den Rechner, Rauten für Entscheidungen und abgerundete Felder für Ergebnisse.

|  | Ablauf | Stand |
| --- | --- | --- |
| Start | [Vom ersten Chat zum Ergebnis](#start--vom-ersten-chat-zum-ergebnis) | Erststart und gemeinsame Projektkarte · Entwurf |
| Studio | [Clickdummy am PR verbessern](#studio--clickdummy-am-pr-verbessern) | Entwurf für #386 und #394 · Design, Abnahme, Planung, Umsetzung und Prüfung |
| UC1 | [Handy koppeln und das erste Projekt öffnen](#uc1--handy-koppeln-und-das-erste-projekt-öffnen) | [#372](https://github.com/MichaelKayos/Minimap/pull/372) Koppeln mit sechs Feldern heute (137), Kennungsvergleich und Terminal geplant in [#384](https://github.com/MichaelKayos/Minimap/pull/384) |
| UC2 | [Zurückkommen und das Projekt wechseln](#uc2--zurückkommen-und-das-projekt-wechseln) | Projekte, letzte Stelle und Listen im zuletzt gewählten Projekt heute (131, 132, 150, 208) |
| UC3 | [Eine Frage beantworten oder etwas freigeben](#uc3--eine-frage-beantworten-oder-etwas-freigeben) | [#372](https://github.com/MichaelKayos/Minimap/pull/372) heute einschließlich Freigabe C (235) |
| UC4 | [Einen Chat beginnen und führen](#uc4--einen-chat-beginnen-und-führen) | [#372](https://github.com/MichaelKayos/Minimap/pull/372) Chat, Feld a und Menü heute (231, 243), Referenzen bereits in Stufe 1 (246), ohne Fenster geplant in [#384](https://github.com/MichaelKayos/Minimap/pull/384) |
| UC5 | [Von der Idee zum Pull Request, den der Autopilot baut](#uc5--von-der-idee-zum-pull-request-den-der-autopilot-baut) | Idee und Autopilot heute, Karte und C7 geplant |
| UC6 | [Aus einem Chat oder Pull Request einen Folge-PR anlegen](#uc6--aus-einem-chat-oder-pull-request-einen-folge-pr-anlegen) | [#385](https://github.com/MichaelKayos/Minimap/pull/385) geplant |
| UC7 | [Vom Feature zum Arbeitsstand, nur lokal](#uc7--vom-feature-zum-arbeitsstand-nur-lokal) | [#387](https://github.com/MichaelKayos/Minimap/pull/387) geplant |
| UC8 | [Einen Watcher einrichten und einem Treffer nachgehen](#uc8--einen-watcher-einrichten-und-einem-treffer-nachgehen) | [#383](https://github.com/MichaelKayos/Minimap/pull/383) geplant |
| UC9 | [In der Inbox entscheiden und die Entscheidung teilen](#uc9--in-der-inbox-entscheiden-und-die-entscheidung-teilen) | [#372](https://github.com/MichaelKayos/Minimap/pull/372) heute, Teilen [#388](https://github.com/MichaelKayos/Minimap/pull/388) geplant |
| UC10 | [Feedback zu Minimap geben](#uc10--feedback-zu-minimap-geben) | [#390](https://github.com/MichaelKayos/Minimap/pull/390) geplant |
| UC11 | [Abriss, Update und entzogener Zugang](#uc11--unterbrechung-abriss-update-entzogener-zugang) | [#372](https://github.com/MichaelKayos/Minimap/pull/372) Abriss und Update heute, eigene Entzugsansicht geplant in [#384](https://github.com/MichaelKayos/Minimap/pull/384) |
| UC12 | [Mehrere Pull Requests in einem Arbeitsstand](#uc12--mehrere-pull-requests-in-einem-arbeitsstand) | Gruppierung geplant, im Clickdummy |

## Start · Vom ersten Chat zum Ergebnis

**Neuer Leitweg vom 27.12.2026.** Der Einstieg beginnt am Rechner. Der erste Chat gehört dem Projekt und wird am bereits gekoppelten Handy weitergeführt. Ein neues Handy wird vorher mit [UC1](#uc1--handy-koppeln-und-das-erste-projekt-öffnen) verbunden. Der Prototyp öffnet den Leitweg ohne Kennung oder mit `#Start`.

> Was wollen wir als Erstes bauen?

Mit dem Absenden der Antwort wird das Gespräch zum ersten Knoten der Projektkarte. Ein zweites Gespräch prüft die Idee. Der Mensch entscheidet, was gilt und welche Angaben den nächsten Auftrag begleiten. Der [Entwurf für die Projektkarte](projektkarte.md) erklärt Herkunft, Sichtbarkeit und Prüfstände.

<details>
<summary>Start in 20 Schritten prüfen</summary>

1. **R0 · Minimap installieren**. Starte die Einrichtung am Rechner.<br/>
   → Minimap fragt nach dem ersten Projekt.
2. **R0 · Projekt wählen**. Gib dem ersten Projekt einen Namen.<br/>
   → Die Vorschau nennt Ordner und Dateien.
3. **R0 · Einrichtung prüfen**. Prüfe, was im leeren Projekt entsteht, und öffne das erste Gespräch.<br/>
   → Der erste Chat fragt „Was wollen wir als Erstes bauen?“
4. **C3 · Idee beschreiben**. Erzähle Minimap, was du bauen möchtest und wozu.<br/>
   → Das erste Gespräch ist auf der Karte. Minimap fragt nach einem überprüfbaren Ziel.
5. **C3 · Prüfziel klären**. Woran lässt sich erkennen, ob die Idee funktioniert?<br/>
   → Idee und Prüfziel lassen sich im Entwurf prüfen.
6. **C3 · Entwurf lesen**. Vergleiche deine Idee mit dem Prüfziel.<br/>
   → Die Übergabe an Minimap zeigt nur Idee und Prüfziel.
7. **C5 · Prüfchat starten**. Lege fest, was Minimap im Studio prüfen soll.<br/>
   → Ein zweites Gespräch verweist auf das erste. Der Auftrag gehört zu einem konkreten Stand.
8. **C3 · Im Studio prüfen**. Prüfe den Entwurf am vereinbarten Ziel. Bestätige erst danach.<br/>
   → Deine Beobachtung und die Bestätigung gehören zum selben Prüfstand.
9. **C3 · PR vorbereiten**. Sieh nach, was aus dem Prüfchat veröffentlicht würde.<br/>
   → Vor dem Anlegen siehst du Titel, Beschreibung, Leserkreis und Basis.
10. **C7 · Entwurf anlegen**. Prüfe Inhalt, Ziel und Leserkreis. Lege den Beispiel-PR an.<br/>
   → Der PR hat ein Ticket mit deinem Prüfziel und verweist auf das Gespräch.
11. **B2 · Umsetzung übergeben**. Beauftrage den Autopiloten mit dem Ticket.<br/>
   → Der Autopilot stellt am PR eine Rückfrage.
12. **B2 · Rückfrage klären**. Entscheide, ob das Prüfziel als Test aufgenommen werden soll.<br/>
   → Der PR ist zur Prüfung bereit. Ein Merge steht noch aus.
13. **R7 · PR-Ausgang testen**. Spiele in der Prüfhilfe ein, wie die Arbeit am Rechner endet.<br/>
   → Der PR ist gemergt oder ohne Merge geschlossen. Nur beim Merge steht die Änderung in main.
14. **B2 · Herkunft lesen**. Finde vom abgeschlossenen PR zur ursprünglichen Idee.<br/>
   → Erste Idee, Prüfchat und Pull Request sind drei verknüpfte Stationen.
15. **C6 · Karte ansehen**. Sieh dir an, wie aus den Gesprächen die Projektkarte gewachsen ist.<br/>
   → Die Karte wählt denselben PR aus.
16. **C2 · Zum Stand zurück**. Öffne vom ausgewählten PR aus den lesbaren Pfad.<br/>
   → Der Pfad zeigt den Prüfstand und das tatsächliche Ergebnis.
17. **C6 · Kontext prüfen**. Bereite einen neuen Auftrag mit dem gesicherten Stand vor.<br/>
   → Alle möglichen Quellen stehen einzeln zur Wahl. Die persönliche Beobachtung ist anfangs abgewählt.
18. **C4 · Neuer Auftrag**. Wähle nur die nötigen Angaben und sende einen Folgeauftrag.<br/>
   → Das Folgegespräch verweist auf den PR und zeigt die übernommenen Angaben, wenn du welche ausgewählt hast.
19. **C3 · Pfad prüfen**. Verfolge die Herkunft des neuen Gesprächs.<br/>
   → Der Pfad umfasst jetzt vier Stationen. Die ursprüngliche Idee ist erhalten.
20. **C6 · Zur ersten Idee**. Lies nach, mit welchem Wunsch das Projekt begonnen hat.<br/>
   → Die erste Nachricht, das Prüfziel und der Weg zum Prüfchat sind wieder erreichbar.

**Was zusammengehört.** Ein Gespräch behält seine Kennung. Der Prüfchat verweist auf die Idee, der PR auf den Prüfchat und der nächste Auftrag auf den tatsächlichen Ausgang. Ein neuer Prüfstand bleibt im selben Gespräch.

**Gegenprobe.** Im Studio nachbessern und den zweiten Stand bestätigen. Am Rechner „Ohne Merge geschlossen“ einspielen. Der Pfad muss die offene Umsetzung benennen. Im Folgechat nur das Prüfziel und den Ausgang übernehmen.

</details>

```mermaid
flowchart TD
  R0{{"R0 · Installation und Projekt"}} --> A["C3 · Was wollen wir als Erstes bauen?"]
  A -->|"Idee und Prüfziel"| D["C5 · Entwurf"]
  D -->|"Umfang bestätigen"| S["C3 · Prüfchat mit dem Studio"]
  S -->|"Nachbessern"| D
  S -->|"Prüfziel bestätigt"| P["C7 · PR prüfen"]
  P -->|"Anlegen"| B["B2 · Umsetzen und prüfen"]
  B --> R7{{"R7 · Entscheidung am Rechner"}}
  R7 -->|"Gemergt"| M["In main"]
  R7 -->|"Ohne Merge geschlossen"| O["Umsetzung offen"]
  M --> H["C6 · Was gilt und warum?"]
  O --> H
  H <-->|"Dieselbe Auswahl"| C["C2 · Projektkarte"]
  H --> W["C4 · Kontext wählen"]
  W --> F["C3 · Nächstes Gespräch"]
  F -.->|"Über den Pfad"| A
```

| | Erststart |
| --- | --- |
| **Stand** | Übergreifender Entwurf. Die Simulation verwendet bestehende Bausteine für Chat und PR. Der durchgängige Zusammenhang ist geplant. |
| **Person und Ziel** | Eine Person beginnt ein Projekt gemeinsam mit einem Agenten. Sie will später von der Umsetzung zur damaligen Entscheidung zurückfinden. |
| **Auslöser** | Erstes Einrichten am Rechner oder „Start“ in der Prüfhilfe |
| **Vorbedingung** | Leerer Beispielordner. Die Übergabe ans Handy setzt Kopplung, Projektauswahl und die jeweiligen Rechte voraus. |
| **Alternativen** | Das Leselistenbeispiel ausprobieren oder den eigenen Entwurf außerhalb des Clickdummys prüfen und die Beobachtung festhalten. Ein abgelehnter Stand bleibt in der Historie. |
| **Fehler** | Ungültiger Ordnername bleibt änderbar. Ohne Zugriff bleiben die Eingaben stehen. Ohne bestätigten Prüfstand ist kein PR aus diesem Prüfchat möglich. Ohne PR-Bestätigung zuerst den Status prüfen. |
| **Ergebnis** | Erster Chat, Prüfchat, PR und Folgegespräch bilden vier Stationen. Eine Schließung ohne Merge lässt die Umsetzung offen. |
| **Rückweg** | C6 öffnet jede erreichbare Quelle. Der Rückweg stellt den bisherigen Pfad wieder her. |
| **Wiedereinstieg** | Innerhalb der Simulation über H1, C1, B1 oder C2. Nach echtem Neuladen beginnt das Beispiel neu. Eigene Prüfnotizen bleiben bei verfügbarem Tab-Speicher erhalten. |

## Studio · Clickdummy am PR verbessern

**Entwurf vom 27.12.2026 für [#386](https://github.com/MichaelKayos/Minimap/pull/386) und [#394](https://github.com/MichaelKayos/Minimap/pull/394).** Mit `#Studio` beginnt der Weg im Backlog von Minimap. Die Arbeit am Entwurf ergänzt den Erststart und die zwölf bestehenden Abläufe. Der PR, alle Aufträge und die Umsetzung sind lokale Beispiele.

<details>
<summary>Studio in 20 Schritten prüfen</summary>

1. **B1 · PR finden**. Öffne den Entwurf von Remote Control im Backlog.<br/>
   → Die Übersicht zeigt den Clickdummy am Beispiel-PR #386.
2. **B2 · Clickdummy öffnen**. Probiere den Entwurf direkt im PR aus.<br/>
   → Eine spielbare Seite mit Fassung und Zugang zur Bearbeitung ist geöffnet.
3. **B9 · Seite ändern**. Gib dem Agenten eine Beobachtung und eine konkrete Änderung mit.<br/>
   → Die Design-Session nennt Fassung, Seite und Änderung.
4. **C3 · Vorschlag abwarten**. Warte ab, bis der Agent die nächste Fassung vorlegt.<br/>
   → Die Vorschau ist bereit. Die Abnahme steht aus.
5. **C3 · Entwurf prüfen**. Lies nach, was sich an dieser Stelle geändert hat.<br/>
   → Im Studio stehen Auftrag und Änderung beieinander.
6. **B8 · Fassung ansehen**. Prüfe die bearbeitete Seite im neuen Stand.<br/>
   → Du siehst die Änderung im vollständigen Clickdummy.
7. **B9 · Zur Prüfung**. Kehre mit deinem Eindruck zum Studio zurück.<br/>
   → Die Abnahme steht für die geöffnete Fassung bereit.
8. **B8 · Abnahme festhalten**. Bestätige im Beispiel die geprüfte Fassung.<br/>
   → Die Fassung bleibt unverändert abrufbar.
9. **B8 · Umsetzung planen**. Leite aus dem abgenommenen Stand einen Auftrag für die App ab.<br/>
   → Titel, Prüfziel und Agent sind vor dem Start sichtbar.
10. **B8 · Planung starten**. Prüfe das Ziel und starte die Planung.<br/>
   → Eine eigene Session legt das Umsetzungsticket als Beispiel an.
11. **C3 · Ticket prüfen**. Folge dem Auftrag zum Umsetzungsticket.<br/>
   → Das Ticket nennt den PR, die abgenommene Fassung und das Kriterium.
12. **B6 · Umsetzung starten**. Beauftrage die Umsetzung im Beispiel.<br/>
   → Eine weitere Session arbeitet am selben PR auf der festgelegten Grundlage.
13. **C3 · Ergebnis öffnen**. Öffne das bereitgestellte Ergebnis.<br/>
   → Das Ticket steht zur Prüfung. Es wurde noch kein Kriterium bestätigt.
14. **B6 · Grundlage lesen**. Rufe vom Ticket aus die zugrunde liegende Fassung auf.<br/>
   → Die Vorschau ist schreibgeschützt und trägt die Nummer aus dem Ticket.
15. **B9 · Zum Kriterium**. Kehre zum Prüfziel zurück.<br/>
   → Das Ticket bleibt offen zur Prüfung.
16. **B6 · App ausprobieren**. Spiele die Umsetzung als Beispiel durch.<br/>
   → Du siehst die Fassung mit einem Weg für Feedback.
17. **B9 · Beobachtung notieren**. Halte fest, wie gut die Seite funktioniert.<br/>
   → Die Rückmeldung nennt die Seite und die Breite im Beispiel. Das Kriterium bleibt offen.
18. **B6 · Zurück in den Entwurf**. Übernimm die Rückmeldung in den nächsten Entwurf.<br/>
   → Die Rückmeldung ist am passenden Ort eingetragen. Noch ist kein Auftrag gestartet.
19. **B9 · Auftrag abwägen**. Prüfe den Vorschlag und kehre ohne neuen Auftrag zum Ticket zurück.<br/>
   → Der Entwurf ist vorbereitet. Die Grundlage im Ticket bleibt erhalten.
20. **B6 · Arbeit überblicken**. Finde am PR die Gespräche zu Entwurf, Planung und Umsetzung.<br/>
   → Die drei Sessions sind am PR verknüpft. Von dort kannst du weiterarbeiten.

**Was zusammengehört.** Die Seite und der Prüfschritt gehören zur Rückmeldung. Die Änderung gehört zur Session des Clickdummys. Der Plan und das Umsetzungsticket behalten den Verweis auf die abgenommene Fassung.

**Gegenprobe.** Ändere nach der Abnahme eine zweite Seite. Öffne das erste Ticket erneut. Es zeigt weiterhin den abgenommenen Stand und weist auf die neuere Fassung hin.

</details>

```mermaid
flowchart TD
  B1["B1 · Arbeitsstände"] --> B2["B2 · PR mit Clickdummy"]
  B2 --> B9["B9 · Seite oder Schritt ausprobieren"]
  B9 --> C3["C3 · Auftrag am Entwurf"]
  C3 --> B8["B8 · Im Studio vergleichen"]
  B8 --> B9
  B8 -- "Abnahme durch die Person" --> Plan["B8 · Ticket und Prüfziel planen"]
  Plan --> P["C3 · Planung am PR"]
  P --> T["B6 · Ticket mit fester Grundlage"]
  T --> U["C3 · Umsetzung im Beispiel"]
  U --> T
  T -- "Abgenommene Fassung lesen" --> Stand["B9 · Referenzstand"]
  Stand --> T
  T -- "App-Beispiel prüfen" --> A["B9 · Rückmeldung zur Seite"]
  A --> T
  T -- "Rückmeldung im Entwurf öffnen" --> B9
  T --> B2
  B2 --> S["C4 · Neue Session"]
  S --> C["C3 · Weiteres Gespräch"]
  C --> B2
```

**Zweiter Durchgang mit einer Unterbrechung.** Bei „Im Entwurf öffnen“ den Filter ändern und das Blatt schließen. Inzwischen eine andere Seite bearbeiten und den neuen Stand öffnen. Dann vom ursprünglichen Ticket wieder zur Beobachtung gehen. „Entwurf übernehmen“ muss die eigene Filterwahl wiederherstellen und die andere Seite unverändert lassen. Vor dem Senden den Auftrag prüfen.

Der [Arbeitsablauf am PR](studio-am-pr.md) beschreibt die Grenzen der Simulation, die Artefakte und die nächsten Schritte in Studio und ECS.

## UC1 · Handy koppeln und das erste Projekt öffnen

<details>
<summary>UC1 in 3 Schritten prüfen</summary>

1. **Z1 · Code prüfen**. Kopple das Handy. Du kannst vorher einen ungültigen Code ausprobieren.<br/>
   → Bei einem Fehler bleibt die Zahl der Versuche sichtbar. Mit dem gültigen Code erscheint die Kennung.
2. **Z2 · Gerät erkennen**. Vergleiche die Gerätekennung und schließe die Kopplung ab.<br/>
   → Das Haus zeigt die freigegebenen Projekte ohne alten Wiedereinstieg.
3. **H1 · Projekt öffnen**. Arbeite im Projekt „Website“ weiter.<br/>
   → Über der Chatliste steht „Website“.

**Was zusammengehört.** Der Code gehört zu einer Einladung am Rechner. Erst die bestätigte Gerätekennung verbindet dieses Handy mit den freigegebenen Projekten und Rechten.

**Gegenprobe.** Fünfmal einen falschen Code eingeben. Die abgelaufene Einladung ist gesperrt. Mit einem neuen Code ist der Einstieg wieder möglich.

[Schrift und Codefelder im Review · F34](review.md#rahmen-und-gemeinsame-prüfung)

</details>

```mermaid
flowchart TD
  s0{{"R1 · Remote Control einschalten; am Rechner ohne Bildschirm stattdessen R2"}}
  s1["Z1 · QR-Code scannen oder Adresse und sechs Ziffern eingeben"]
  s2{"Z1 · Stimmt der Code?"}
  s3["Z2 · Kennung mit dem Rechner vergleichen"]
  s4{{"R3 · Kennung bestätigen, Projekte und Rechte wählen"}}
  s5["H1 · „Website“ antippen"]
  s6(["C1 · Die Chats von „Website“ stehen da"])
  s0 --> s1
  s1 --> s2
  s2 -->|"Nein"| a0["Der Grund steht da; nach fünf Versuchen oder 30 Minuten am Rechner einen neuen Code holen"]
  a0 --> s1
  s2 -->|"Ja"| s3
  s3 --> s4
  s4 --> s5
  s5 --> s6
```

| Use-Case |  |
| --- | --- |
| **Stand** | [#372](https://github.com/MichaelKayos/Minimap/pull/372) Koppeln mit sechs Feldern heute (137), Kennungsvergleich und Terminal geplant in [#384](https://github.com/MichaelKayos/Minimap/pull/384) |
| **Person** | Entwickler mit eigenem Handy im selben WLAN |
| **Ziel** | Vom Handy aus im Projekt „Website“ arbeiten |
| **Auslöser** | Der erste Weg weg vom Schreibtisch, oder ein neues Handy |
| **Voraussetzungen** | Minimap läuft am Rechner; Handy und Rechner im selben vertrauten Netz |
| **Alternativen** | Bekanntes Gerät: Z1 und Z2 entfallen, die Seite beginnt bei H1<br/>Ohne [#384](https://github.com/MichaelKayos/Minimap/pull/384) entfällt Z2; Rechte vergibt man danach am Rechner |
| **Fehlerfälle** | Seite nicht erreichbar: Der Browser meldet es; Netz, Adresse und Zertifikat am Rechner prüfen<br/>Kennung stimmt nicht überein: am Rechner ablehnen, das Handy steht wieder bei Z1<br/>Kein Projekt freigegeben: H1 sagt es und nennt R4 |
| **Ergebnis** | Das Handy ist gekoppelt und zeigt genau die freigegebenen Projekte |
| **Rückweg** | Aus C1 zurück zu H1, von dort aus der Seite |
| **Wiedereinstieg** | Code verloren oder abgelaufen: wieder bei Z1, mit neuem Code. Eine Kopplung gilt 90 Tage |
| **Ansichten** | R1 Remote Control einschalten, Z1 Koppeln, Z2 Warten auf den Rechner, R3 Gerät bestätigen, Rechte vergeben, H1 Projektauswahl, C1 Chats · Liste |

## UC2 · Zurückkommen und das Projekt wechseln

<details>
<summary>UC2 in 8 Schritten prüfen</summary>

1. **H1 · Anknüpfen**. Finde den angefangenen Text zur Suche im Shop.<br/>
   → „Suche verbessern“ öffnet sich mit dem begonnenen Text.
2. **C3 · Projekt wechseln**. Sieh nach, ob im Archiv schon Gespräche liegen.<br/>
   → Das Archiv zeigt „Noch keine Chats“ und den ersten Schritt.
3. **C1 · Website finden**. Wechsle vom Archiv zur Website.<br/>
   → Bei „Website“ siehst du die zugehörigen Chats.
4. **C1 · Unterhaltung**. Lies die Rückmeldung zur Startseite auf dem Handy.<br/>
   → Der Prüfer berichtet vom Menü in einer Zeile.
5. **I2 · Arbeitsstand**. Finde die letzte Aktivität an #7 in der Website.<br/>
   → Die PR-Übersicht zeigt #7 im richtigen Projekt.
6. **B2 · Zur Projektwahl**. Verlasse den PR und prüfe das angebotene Sprungziel.<br/>
   → Der Wiedereinstieg nennt die Website und PR #7.
7. **H1 · Zu #7 zurück**. Öffne die letzte Arbeit an der Website erneut.<br/>
   → Die Übersicht zeigt wieder #7.
8. **B2 · Zur Liste**. Prüfe, ob du wieder bei den Arbeitsständen der Website landest.<br/>
   → Du bist im Backlog der Website.

**Was zusammengehört.** Die letzte Stelle besteht aus Projekt, Art und Kennung des Ziels. Ein Wechsel zu #7 in der Website lässt den Entwurf zur Suche im Shop unberührt.

**Gegenprobe.** „Projekt öffnet nicht“ einschalten. Das Archiv bleibt erreichbar und der Entwurf im Shop erhalten.

[Wiedereinstieg im Review · F28](review.md#projekte-und-chats)

</details>

```mermaid
flowchart TD
  s0["H1 · Seite öffnen; das zuletzt gewählte Projekt ist erkennbar, jedes nennt, wie viele Chats dich brauchen"]
  s1{"H1 · Wohin?"}
  s2["H1 · Projekt antippen; ein geschlossenes öffnet der Rechner"]
  s3["C1 · Der Chat steht dort, wo er zuletzt stand; sein Status sagt, ob er dich braucht"]
  s4(["C3 · Der Verlauf steht an der letzten Stelle"])
  s0 --> s1
  s1 -->|"Weitermachen"| a0["„Weiter, wo du warst“ öffnet den letzten Chat (C3) mit angefangenem Text"]
  s3 --> inbox["I1 · Inbox von Website, Unterhaltung in I2 öffnen"]
  inbox --> backlog["B1 · Aktivität an #7 lesen und B2 öffnen"]
  backlog --> haus(["H1 · Über das Haus ein anderes Projekt wählen"])
  s1 -->|"Anderes Projekt"| s2
  s2 --> s3
  s3 --> s4
```

| Use-Case |  |
| --- | --- |
| **Stand** | Projekte, letzte Stelle und Listen im zuletzt gewählten Projekt heute (131, 132, 150, 208) |
| **Person** | Jemand, der vor einer Stunde aufgehört hat |
| **Ziel** | Sehen, wo man gebraucht wird, und dort weitermachen |
| **Auslöser** | Die App vom Homescreen öffnen |
| **Voraussetzungen** | Handy gekoppelt |
| **Alternativen** | Das Haus unten links führt aus jedem Reiter zur Projektwahl. „Weiter, wo du warst“ öffnet den letzten Chat, PR oder die letzte Unterhaltung in ihrem Projekt. Zurück führt über C1, B1 oder I1 zum Haus. Ein Tipp auf den Reiter selbst öffnet die Liste im zuletzt gewählten Projekt, sofern es noch verfügbar ist. |
| **Fehlerfälle** | Bei einem Verbindungsabbruch bleibt der letzte Stand mit Uhrzeit und dem Hinweis „Getrennt“ sichtbar.<br/>Scheitert das Öffnen, nennt H1 den Grund am Projekt (R4).<br/>Ohne „Sessions starten“ fehlen geschlossene Projekte. Ist das letzte Projekt nicht verfügbar, erklärt H1 die Wahl ohne Namensnennung. |
| **Ergebnis** | Man ist im richtigen Projekt am richtigen Chat |
| **Rückweg** | Haus aus jedem Reiter; „Zurück“ aus der Liste führt ebenfalls zum Haus |
| **Wiedereinstieg** | Neu geöffnet beginnt bei H1. Neu geladen, etwa nach einem Update, steht man an derselben Stelle |
| **Ansichten** | H1 Projektauswahl, C1 Chats · Liste, C3 Chat, I1 Inbox, I2 Unterhaltung, B1 Arbeitsstände, B2 Pull Request |

## UC3 · Eine Frage beantworten oder etwas freigeben

<details>
<summary>UC3 in 4 Schritten prüfen</summary>

1. **C3 · Befehl prüfen**. Erlaube den Suchtest genau einmal.<br/>
   → Im Verlauf steht die einmalige Freigabe. Die nächste Frage wird angeboten.
2. **C3 · Nächste Frage**. Finde die noch offene Frage zur Lieferadresse.<br/>
   → Die Frage zum Zeitpunkt der Prüfung steht im Chat „Lieferadresse prüfen“.
3. **C3 · Zeitpunkt wählen**. Entscheide, wann der Shop die Adresse prüfen soll.<br/>
   → Die Antwort steht im Verlauf. Die Frage ist erledigt.
4. **C3 · Ergebnis prüfen**. Sieh nach, ob noch ein Chat auf dich wartet.<br/>
   → „Braucht dich“ steht auf 0. Die bisherigen Chats sind weiter da.

**Was zusammengehört.** Die Freigabe gilt einem bestimmten Befehl im Chat zur Suche. Die Frage zur Lieferadresse gehört zu einem zweiten Chat. Jede Antwort erledigt genau eine Bitte.

**Gegenprobe.** Einmal „Für diese Session erlauben“ ausprobieren. Der Umfang muss vor der Wahl und im Verlauf erkennbar sein. Den Ablauf danach für die einmalige Freigabe neu starten.

[Frage, Freigabe und Ergebnis im Review · F10, F11, F27](review.md#projekte-und-chats)

</details>

Im Beispiel wartet „Suchindex bauen“ auf die Freigabe von `npm test -- suche`. „Einmal erlauben“ gibt genau diesen Befehl frei. „Nächste“ öffnet die Frage nach dem Zeitpunkt der Adressprüfung. In der Liste stehen die Chats weiterhin an ihrem Platz. „Braucht dich“ filtert bei Bedarf.

```mermaid
flowchart TD
  s0["C3 · Benachrichtigung antippen, sie führt direkt an die Frage"]
  s1{"C3 · Worum geht es?"}
  s2{"C3 · Freigeben?"}
  s3["C3 · „Nächste“ führt zum nächsten Chat, der wartet"]
  s4(["C1 · Kein Chat braucht dich mehr"])
  s0 --> s1
  s1 -->|"Frage"| a0["Antwort antippen oder schreiben"]
  a0 --> s3
  s1 -->|"Freigabe"| a1["Freigabe C am Platz des Felds lesen, jede Antwort in einer Zeile"]
  a1 --> s2
  s2 -->|"Einmal erlauben"| s3
  s2 -->|"Für diese Session erlauben"| s3
  s2 -->|"Alles erlauben"| a3{"Weitere Befehle ohne Rückfrage?"}
  a3 -->|"Abbrechen"| s2
  a3 -->|"Bestätigen"| s3
  s2 -->|"Lauf anhalten"| a4(["Lauf endet, Verlauf bleibt"])
  s2 -->|"Ablehnen"| a2["Der Agent erfährt es und sucht einen anderen Weg"]
  a2 --> s3
  s3 --> s4
```

| Use-Case |  |
| --- | --- |
| **Stand** | [#372](https://github.com/MichaelKayos/Minimap/pull/372) heute einschließlich Freigabe C (235) |
| **Person** | Jemand unterwegs, ein Agent wartet |
| **Ziel** | Der Agent arbeitet weiter, ohne dass man etwas Ungeprüftes freigibt |
| **Auslöser** | Benachrichtigung oder Zahl am Reiter |
| **Voraussetzungen** | Gerät hat „Freigaben und Terminaleingaben“; Projekt am Rechner offen |
| **Alternativen** | Frage eines Agenten in der Inbox: gleicher Weg über I2<br/>Frage des Autopiloten: Sie steht oben am Pull Request (B2) |
| **Fehlerfälle** | Recht fehlt: Statt der Knöpfe steht da, dass nur der Rechner freigibt; R3<br/>Schon am Rechner beantwortet: Die Frage verschwindet, der Verlauf zeigt die Antwort<br/>Abriss nach dem Tippen: „Unbestätigt“, die Seite fragt nach dem Stand, statt noch einmal zu senden |
| **Ergebnis** | Die Frage ist beantwortet, der Status wechselt auf „läuft“ und nach Abschluss auf „frei“ |
| **Rückweg** | Zurück zur Liste, aus der die Frage kam; nach einer Benachrichtigung zur Liste ihres Reiters |
| **Wiedereinstieg** | Unbeantwortete Fragen bleiben stehen und zählen weiter am Reiter und am Projekt |
| **Ansichten** | C3 Chat, C1 Chats · Liste |

## UC4 · Einen Chat beginnen und führen

**Während eines Laufs (251, 27.12.2026).** Eine weitere Nachricht wartet auf das Ende des Laufs. Vor dem Unterbrechen lässt sie sich zurücknehmen. Bei „Abbrechen“ laufen die Arbeit und die Warteschlange unverändert weiter. Nach „Unterbrechen und senden“ erscheint der wartende Text genau einmal. Mit `#C3=filter` ausprobieren.

<details>
<summary>UC4 in 5 Schritten prüfen</summary>

1. **C1 · Auftrag geben**. Beauftrage den Agenten, die Suche zu prüfen.<br/>
   → Der Auftrag steht im neuen Chat. Der Hauptordner ist belegt.
2. **C4 · Ordner wählen**. Beginne die Arbeit parallel zum laufenden Chat.<br/>
   → Der neue Chat beginnt im eigenen Ordner und stellt eine Rückfrage.
3. **C3 · Rückfrage**. Gib dem Agenten die Richtung vor.<br/>
   → Deine Antwort erscheint im Verlauf. Eine Antwort lässt sich abzweigen.
4. **C3 · Abzweigen**. Verfolge nur den Suchindex in einem eigenen Zweig.<br/>
   → Ein neuer Chat zeigt einen Verweis zum ursprünglichen Auftrag.
5. **C3 · Zum Ursprung**. Prüfe, ob der ursprüngliche Auftrag erhalten blieb.<br/>
   → Du siehst den ersten Auftrag ohne die Nachricht aus dem Zweig.

**Was zusammengehört.** Der Auftrag startet einen Chat im gewählten Ordner. Ein Worktree erlaubt parallele Arbeit. Ein Zweig verweist auf die ursprüngliche Antwort und hat einen eigenen Verlauf.

**Gegenprobe.** Im belegten Hauptordner mit Anhang senden. Der Start scheitert. Text und Anhang müssen für einen erneuten Versuch stehen bleiben.

[Abweisung und Rechte beim Abzweigen im Review · F8, F35](review.md#projekte-und-chats)

</details>

```mermaid
flowchart TD
  s0["C1 · Auftrag schreiben und mit Senden zu den Vorgaben"]
  s1["C4 · Auftrag, Arbeitsordner, Berechtigung, Modell und Aufwand prüfen"]
  s2{"C4 · Schreibt im Ordner schon jemand?"}
  s3["C3 · Verfolgen, was der Agent tut; nachschicken, was fehlt"]
  s4{"C3 · Zufrieden?"}
  s5(["C3 · Ergebnis im Chat lesen und im Worktree mit UC6 einen Draft-PR anlegen"])
  s0 --> s1
  s1 --> s2
  s2 -->|"Ja"| a0["„Nur lesen“ oder neuen Worktree wählen"]
  a0 --> s3
  s2 -->|"Nein"| s3
  s3 --> s4
  s4 -->|"Nein"| a1["Weiter schreiben oder an einer früheren Antwort abzweigen"]
  a1 --> s3
  s4 -->|"Ja"| s5
```

| Use-Case |  |
| --- | --- |
| **Stand** | [#372](https://github.com/MichaelKayos/Minimap/pull/372) Chat, Feld a und Menü heute (231, 243), Referenzen bereits in Stufe 1 (246), ohne Fenster geplant in [#384](https://github.com/MichaelKayos/Minimap/pull/384) |
| **Person** | Entwickler |
| **Ziel** | Einen Auftrag erteilen und das Ergebnis prüfen |
| **Auslöser** | Ein Einfall unterwegs |
| **Voraussetzungen** | Projekt gewählt; Gerät hat „Sessions starten“ |
| **Alternativen** | Das Plus öffnet „Einfügen“ und „Foto oder Datei“ (243). Text geht an die Schreibmarke. Im Zielbild folgt „Aus Minimap“ später für Claude, Codex oder Ollama. Die erste Stufe steht in #372 bereits im Code (246).<br/>Bei einer fremden Session lassen sich über „In neuem Chat fortsetzen“ die letzte Nachricht, die Antwort und Dateien auswählen. |
| **Fehlerfälle** | „Sessions starten“ fehlt: Das Eingabefeld fehlt, der leere Zustand nennt das Recht und R3<br/>Anbieter nicht angemeldet: Er steht mit diesem Wort da und ist nicht wählbar; R5<br/>Abriss beim Start: Dieselbe Eingabe fragt nach demselben Start, es entsteht kein zweiter Chat |
| **Ergebnis** | Ein Chat mit Ergebnis. Der Kontextkreis öffnet „Stand“ mit Messwert, Worktree, Branch und Arbeitsstand. „Verlauf“ zeigt die Aktivität (237, 242, 261, 273). „Mehr“ öffnet die Aktionen (260). Neben „Senden“ steht als Zusatzaktion nur „PR erstellen“. Solange ein PR offen ist, entfällt der Knopf (212, 270). |
| **Rückweg** | Zurück zu C1; angefangener Text bleibt je Chat stehen |
| **Wiedereinstieg** | Der Chat läuft am Rechner weiter; beim Öffnen steht der neue Stand da |
| **Ansichten** | C1 Chats · Liste, C4 Neuer Chat, C3 Chat |

## UC5 · Von der Idee zum Pull Request, den der Autopilot baut

<details>
<summary>UC5 in 8 Schritten prüfen</summary>

1. **C2 · Chats verbinden**. Erstelle aus den beiden ausgewählten Gesprächen eine Idee.<br/>
   → Ein eigener Chat fragt, womit die Arbeit beginnen soll.
2. **C3 · Schwerpunkt**. Beginne mit der Prüfung der Adresse.<br/>
   → Der Entwurf ist erreichbar. Die Frage ist erledigt.
3. **C3 · Idee prüfen**. Sieh dir Ergebnis, Entscheidungen und geplante Tickets an.<br/>
   → Der Entwurf enthält zwei Tickets.
4. **C5 · Ziel prüfen**. Finde heraus, wer den PR lesen könnte.<br/>
   → Du siehst das öffentliche Ziel. Der PR wurde noch nicht angelegt.
5. **C7 · Entwurf anlegen**. Lege einen Entwurfs-PR für die Idee an.<br/>
   → Die Übersicht zeigt den neuen Entwurf mit beiden Tickets.
6. **B2 · Übergeben**. Lass den Autopiloten die Tickets bearbeiten.<br/>
   → Der Autopilot beginnt und stellt nach kurzer Zeit eine Frage.
7. **B2 · Antwort geben**. Entscheide, ob auch ein ungültiger Wert geprüft werden soll.<br/>
   → Die Arbeit ist zur Prüfung bereit.
8. **B2 · Im Backlog**. Prüfe den neuen Arbeitsstand im Überblick.<br/>
   → Der neue Entwurf ist mit „Arbeit zur Prüfung bereitgestellt“ zu sehen.

**Was zusammengehört.** Aus den beiden Chats entsteht ein Ideengespräch. Sein Entwurf bündelt zwei Tickets. Erst nach der Prüfung in C7 gehören sie zum neuen PR, den der Autopilot bearbeitet.

**Gegenprobe.** Vor der Übergabe die Verbindung trennen. Die Arbeit kann erst beginnen, wenn die Verbindung wieder steht.

**Anderer Weg.** Ein einzelner Chat reicht für ein eigenes Konzept. Zum Prüfen dieser Zusammenführung braucht es zuerst „Lieferadresse prüfen“ und danach „Ton der Fehlermeldungen“. Bei einer anderen Wahl bleibt die tatsächliche Entscheidung im Entwurf stehen. Die Prüfhilfe bietet einen neuen Versuch an.

[Öffentliches Ziel und Übergabe im Review · F6, F7, F20](review.md#planung-und-pull-requests)

</details>

```mermaid
flowchart TD
  s0["C2 · Zwei ausgewählte Chats zusammenführen oder in B1 „Neue Idee“ über C4 beginnen"]
  s1["C3 · Fragen des Agenten nacheinander beantworten"]
  s2["C5 · Ergebnis, Entscheidungen und Tickets lesen"]
  s3{"C5 · Reicht der Entwurf?"}
  s4["C7 · Repository und Sichtbarkeit prüfen, „Draft-PR anlegen“"]
  s5["B2 · „An Autopilot geben“"]
  s6{{"R6 · Ein Rechner mit Autopilot übernimmt und baut"}}
  s7{"B2 · Fragt der Autopilot?"}
  s8(["B1 · Der Pull Request steht unter „Zur Prüfung“; Mergen am Rechner (R7)"])
  s0 --> s1
  s1 --> s2
  s2 --> s3
  s3 -->|"Nein"| a0["Im Gespräch weiter klären"]
  a0 --> s1
  s3 -->|"PR-Entwurf prüfen"| s4
  s4 --> s5
  s5 --> s6
  s6 --> s7
  s7 -->|"Ja"| a1["Antwort am Pull Request, der Autopilot arbeitet weiter"]
  a1 --> s6
  s7 -->|"Nein"| s8
```

| Use-Case |  |
| --- | --- |
| **Stand** | Idee und Autopilot heute, Karte und C7 geplant |
| **Person** | Produktverantwortliche |
| **Ziel** | Eine Idee ist am selben Tag ein Draft-PR |
| **Auslöser** | Ein Gespräch mit mehreren Richtungen, oder „Neue Idee“ im Backlog |
| **Voraussetzungen** | „Sessions starten“; GitHub am Rechner angemeldet (R5) |
| **Alternativen** | Selbst bauen: am Pull Request „Session starten“ |
| **Fehlerfälle** | Bei Git-Hooks oder Signaturpflicht erklärt die Ansicht, warum der nächste Schritt nur am Rechner möglich ist.<br/>Solange eine Frage offen ist oder der Push fehlt, bleibt die Übergabe gesperrt. Die Ansicht nennt den Grund.<br/>Antwortet GitHub nicht, bleibt der Entwurf gesperrt. „PR-Status prüfen“ führt zurück zu C7. „Prüfen und weiter“ sucht zuerst nach dem PR |
| **Ergebnis** | Ein Draft-PR mit Plan und Tickets, gebaut bis zur Prüfung |
| **Rückweg** | Vom Pull Request zur Session und zurück, je ein Tipp |
| **Wiedereinstieg** | Die Idee steht bei den Chats mit ihrer offenen Frage, der Pull Request im Backlog |
| **Ansichten** | C2 Chats · Karte, C3 Chat, C5 Entwurf einer Idee, C7 Draft-PR anlegen, B2 Pull Request, R6 Autopilot einschalten, B1 Backlog · Arbeitsstände |

## UC6 · Aus einem Chat oder Pull Request einen Folge-PR anlegen

<details>
<summary>UC6 in 8 Schritten prüfen</summary>

1. **B2 · Folge-PR**. Beginne eine neue Änderung auf der Basis von #42.<br/>
   → Die Vorschau nennt #42 und feature/filter.
2. **C7 · Basis prüfen**. Prüfe die Basis und lege „Ergebnisse merken“ als Entwurf an.<br/>
   → Der neue PR baut auf #42 auf.
3. **B2 · Session öffnen**. Finde die Arbeitssitzung des neuen Entwurfs.<br/>
   → Der Chat gehört zu dem neuen PR.
4. **C3 · Herkunft**. Finde heraus, aus welchem PR die Session entstanden ist.<br/>
   → Der Pfad enthält Pull Request #42.
5. **C6 · Karte prüfen**. Verorte die neue Arbeit im Baum.<br/>
   → Die Karte zeigt den neuen Eintrag unter #42.
6. **C2 · Zurück zum Pfad**. Gehe von der Karte einen Schritt zurück.<br/>
   → Im Pfad steht weiterhin #42 als Ursprung.
7. **C6 · Zurück zum Chat**. Kehre in die Session des Folge-PRs zurück.<br/>
   → Du siehst den Chat zu „Ergebnisse merken“.
8. **C3 · Zurück zum PR**. Öffne wieder die Übersicht des Folge-PRs.<br/>
   → Die Übersicht gehört zum neuen Entwurf auf Basis von #42.

**Was zusammengehört.** Der neue PR und seine Session stammen von #42 ab. Der Pfad hält diesen Ursprung fest, auch wenn sich die Git-Basis ändert. Der bereits vorhandene Folge-PR #44 bleibt ein eigener Eintrag.

**Gegenprobe.** „PR-Basis hat sich geändert“ und „GitHub antwortet nicht“ einstellen. Warnung und Ziel müssen sichtbar bleiben. Die vorhandene Arbeit darf nur einmal angelegt werden.

[Basiswechsel im Review · F37](review.md#planung-und-pull-requests)

</details>

```mermaid
flowchart TD
  s0["B2 · „PR abzweigen“ wählen; bei eigenen Änderungen im Chat (C3) „PR erstellen“"]
  s1["C7 · Titel, Beschreibung, Basis „#42 · feature/filter“ und neuen Branch prüfen"]
  s2{"C7 · Hat sich die Basis inzwischen geändert?"}
  s3["B2 · Zur Session, dann in C3 weiterarbeiten"]
  s4["C8 · In „Mehr“ den Pfad öffnen, in C6 „Auf Karte zeigen“ wählen"]
  s5["C2 · Der neue Pull Request hängt unter #42"]
  s6["C6 · Zurück zum Pfad"]
  s7["C3 · Zurück zur neuen Session"]
  s8(["B2 · Zurück zum Folge-PR"])
  s0 --> s1
  s1 --> s2
  s2 -->|"Ja"| a0["Vorschau erneuern, noch einmal bestätigen"]
  a0 --> s1
  s2 -->|"Nein"| s3
  s3 --> s4
  s4 --> s5
  s5 --> s6 --> s7 --> s8
```

| Use-Case |  |
| --- | --- |
| **Stand** | [#385](https://github.com/MichaelKayos/Minimap/pull/385) geplant |
| **Person** | Entwickler |
| **Ziel** | Eine Änderung baut auf einer anderen auf, ohne sie zu vermischen |
| **Auslöser** | Aus dem Preisfilter in #42 entsteht „Ergebnisse merken“ |
| **Voraussetzungen** | „Sessions starten“; Ausgangs-PR veröffentlicht |
| **Alternativen** | Nur abzweigen, ohne Pull Request: an einer Antwort „Abzweigen“ |
| **Fehlerfälle** | Fehlt das Schreibrecht auf dem Fork oder wurde der Branch gelöscht, erklärt die Ansicht den Abbruch. Die Basis bleibt unverändert.<br/>Scheitert der Chatstart nach dem Anlegen, bleibt der PR mit „Session starten“ erreichbar.<br/>Bleibt die Antwort von GitHub aus, gleicht „Prüfen und weiter“ zuerst den Stand ab. |
| **Ergebnis** | Genau ein neuer Draft-PR mit eigener Basis und eigenem Chat |
| **Rückweg** | Zurück führt von der Karte über den Pfad zum Chat und weiter zur PR-Übersicht |
| **Wiedereinstieg** | Der angefangene Entwurf in C7 bleibt erhalten; Auswahl und Ausschnitt der Karte ebenfalls |
| **Ansichten** | B2 Pull Request, C7 Draft-PR anlegen, C3 Chat, C8 Mehr zum Chat, C6 Pfad, C2 Chats · Karte |

## UC7 · Vom Feature zum Arbeitsstand, nur lokal

<details>
<summary>UC7 in 10 Schritten prüfen</summary>

1. **B3 · Epic anlegen**. Fasse die Arbeit am Kaufabschluss in einem Epic zusammen.<br/>
   → Das Epic hat einen Namen. Darin kannst du ein Feature anlegen.
2. **B4 · Feature anlegen**. Ordne die Lieferadresse dem neuen Epic zu.<br/>
   → Unter dem Namen kannst du das erste Ticket eintragen.
3. **B4 · Tickets erfassen**. Teile die Prüfung von Straße und Ort in zwei Tickets auf.<br/>
   → Beide Tickets stehen im selben Feature.
4. **B4 · Auswahl planen**. Plane die beiden Tickets gemeinsam.<br/>
   → Der Plan nennt beide Tickets in der gewählten Reihenfolge.
5. **B7 · Plan sichern**. Gib dem Plan einen Titel und lege ihn für später ab.<br/>
   → Der Entwurf erscheint in „Planung“.
6. **B5 · Plan öffnen**. Finde den angefangenen Plan und prüfe seine Tickets.<br/>
   → Titel und zwei Tickets sind erhalten.
7. **B7 · Übernehmen**. Beginne die Arbeit lokal, ohne Git.<br/>
   → Der Arbeitsstand ist lokal und hat zwei Tickets.
8. **B1 · Ticket öffnen**. Finde das erste Ticket im lokalen Arbeitsstand.<br/>
   → Der Status lässt sich am Ticket ändern.
9. **B6 · Erledigen**. Schließe genau eines der beiden Tickets ab.<br/>
   → Die Änderung steht am Ticket.
10. **B6 · Fortschritt**. Prüfe, was sich am Arbeitsstand geändert hat.<br/>
   → „1 von 2 erledigt“ und die letzte Änderung stehen zusammen.

**Was zusammengehört.** Das Epic enthält das Feature, das Feature die beiden Tickets. Aus ihrer Auswahl entsteht ein Plan. Beim Übernehmen bleiben dieselben Tickets mit dem lokalen PR verknüpft, auch ohne Git.

**Gegenprobe.** Nach „Auswahl planen“ zurückgehen. Bei derselben Auswahl den Plan erneut öffnen und Titel und Tickets prüfen.

[Leere und angefangene Pläne im Review · F15, F16, F30](review.md#planung-und-pull-requests)

</details>

```mermaid
flowchart TD
  s0["B3 · Epic anlegen, in B4 „Kaufabschluss“ und Feature „Lieferadresse“ eintragen"]
  s1["B4 · Zwei Tickets anlegen, beide wählen, „PR planen“"]
  s2["B7 · Titel, Umfang und Reihenfolge prüfen, in B5 sichern und wieder öffnen"]
  s3{"B7 · Bereit?"}
  s4["B1 · „In Arbeitsstände übernehmen“; der Pull Request erscheint mit „lokal“ und der letzten Aktivität"]
  s5["B2 · Ticket öffnen, in B6 Status ändern und zweimal zurück"]
  s6(["B1 · Fortschritt und letzter Ticketwechsel stehen am lokalen Pull Request"])
  s0 --> s1
  s1 --> s2
  s2 --> s3
  s3 -->|"Noch nicht"| a0["Der Entwurf bleibt in der Planung (B5)"]
  a0 --> s2
  s3 -->|"Ja"| s4
  s4 --> s5
  s5 --> s6
```

| Use-Case |  |
| --- | --- |
| **Stand** | [#387](https://github.com/MichaelKayos/Minimap/pull/387) geplant |
| **Person** | Jemand mit einem Ordner ohne Git |
| **Ziel** | Arbeit planen und verfolgen, ohne Anbieter |
| **Auslöser** | Ein neues Vorhaben im Projekt „Shop“ |
| **Voraussetzungen** | Projekt gewählt; keine Anmeldung nötig |
| **Alternativen** | PR ohne Tickets planen<br/>Bestehenden Pull Request mit einem Feature verknüpfen |
| **Fehlerfälle** | Zwei Geräte ändern dasselbe: Der eigene Entwurf bleibt zum Vergleich<br/>Abgleich mit GitHub hängt: Er steht am Eintrag, Lesen und Speichern gehen weiter<br/>Kaputte Datei: Nur dieser Eintrag ist gekennzeichnet |
| **Ergebnis** | Ein lokaler Pull Request mit Fortschritt, von Feature und Ticket aus erreichbar |
| **Rückweg** | Vom Ticket zum Feature oder Pull Request, je nachdem, woher man kam; Suche und Filter bleiben |
| **Wiedereinstieg** | Entwürfe stehen in der Planung, auch nach Neustart |
| **Ansichten** | B3 Backlog · Feature-Backlog, B4 Epic oder Feature, B7 PR planen, B5 Planung, B1 Arbeitsstände, B2 Pull Request, B6 Ticket |

## UC8 · Einen Watcher einrichten und einem Treffer nachgehen

<details>
<summary>UC8 in 7 Schritten prüfen</summary>

1. **E4 · Ereignis**. Lass künftig jedes neue Ticket prüfen.<br/>
   → Das Formular zeigt das gewählte Ereignis.
2. **E6 · Agent prüfen**. Prüfe, welche Rechte „Triage“ für neue Tickets hat.<br/>
   → Du siehst Aufgaben und Rechte von Triage.
3. **E3 · Freigeben**. Gib die geprüfte Fassung des Agenten frei.<br/>
   → Du bist wieder beim Watcher. Ein bereits eingegebener Prompt bleibt erhalten.
4. **E6 · Aktivieren**. Lass „Triage“ offene Fragen zu neuen Tickets nennen und aktiviere den Watcher.<br/>
   → Der Eintrag ist aktiv. Nach ein paar Sekunden kommt der erste Treffer.
5. **E4 · Treffer ansehen**. Prüfe, welcher Chat beim ersten Treffer entstanden ist.<br/>
   → Am Watcher ist die neue Session erreichbar.
6. **E6 · Chat lesen**. Lies die Rückfrage des Agenten im neuen Chat.<br/>
   → Du siehst die Frage nach mehreren Gutscheinen.
7. **C3 · Zum Watcher**. Gehe zu dem Watcher zurück, der den Chat gestartet hat.<br/>
   → Der Auslöser zeigt noch denselben Treffer.

**Was zusammengehört.** Der Watcher verknüpft Ereignis, Auftrag und freigegebene Agentenfassung. Sein Treffer führt zum gestarteten Chat, aus dem man zum selben Treffer zurückkommt.

**Gegenprobe.** Den Agenten nach der Freigabe bearbeiten und sichern. Eine alte Freigabe darf dem geänderten Agenten keinen neuen automatischen Start erlauben.

[Hinweise und Fokus im Review · F3, F21](review.md#rahmen-und-gemeinsame-prüfung)

</details>

```mermaid
flowchart TD
  s0["E4 · „+ Watcher“"]
  s1["E5 · „Ticket erstellt“ suchen und wählen"]
  s2["E6 · Agent „Triage“ und Prompt festlegen"]
  s3{"E6 · Ist der Agent freigegeben?"}
  s4["E6 · Zusammenfassung prüfen, „Watcher aktivieren“"]
  s5["E4 · Watcher mit letztem Treffer in E6 öffnen"]
  s6(["C3 · „Session öffnen“ zeigt den Chat, den der Treffer begann"])
  s0 --> s1
  s1 --> s2
  s2 --> s3
  s3 -->|"Nein"| a0["Zu E3, freigeben, zurück zum erhaltenen Entwurf"]
  a0 --> s2
  s3 -->|"Ja"| s4
  s4 --> s5
  s5 --> s6
```

| Use-Case |  |
| --- | --- |
| **Stand** | [#383](https://github.com/MichaelKayos/Minimap/pull/383) geplant |
| **Person** | Projektleitung |
| **Ziel** | Jedes neue Ticket wird ohne eigenes Zutun geprüft |
| **Auslöser** | Immer derselbe Auftrag nach „Ticket erstellt“ |
| **Voraussetzungen** | Zum Ändern beide Geräterechte (Vorschlag wie bei Agenten). Der Agent muss vor der Aktivierung freigegeben sein. |
| **Alternativen** | „Pausiert speichern“ und später aktivieren<br/>Derselbe Watcher über `minimap watcher` |
| **Fehlerfälle** | Freigabe entzogen: „Gesperrt“ mit Weg zur Freigabe<br/>Treffer ohne Start: „Nicht gestartet“ mit Grund<br/>Woanders geändert: Konflikt, neu laden, Eingaben bleiben |
| **Ergebnis** | Bei jedem Treffer beginnt genau ein Chat, auch wenn das Handy aus ist |
| **Rückweg** | Aus dem Chat zurück zum Watcher, von dort zu den Einstellungen |
| **Wiedereinstieg** | Nach einem Abriss zeigt E4 zuerst den gespeicherten Stand |
| **Ansichten** | E4 Watcher, E5 Ereignis wählen, E6 Watcher einrichten, E3 Agent, C3 Chat |

## UC9 · In der Inbox entscheiden und die Entscheidung teilen

<details>
<summary>UC9 in 6 Schritten prüfen</summary>

1. **I1 · Rabatt prüfen**. Finde die offene Entscheidung zum Rabatt.<br/>
   → Der Planer zeigt die Möglichkeiten.
2. **I2 · Entscheiden**. Wähle eine Variante. Ergänze bei Bedarf eine Notiz.<br/>
   → Die Wahl ist markiert und gilt vorerst nur lokal.
3. **I2 · Teilen einrichten**. Prüfe, wohin sich die Entscheidung verteilen lässt.<br/>
   → Die Seite zum Teilen zeigt, wer mitlesen kann.
4. **I3 · Freischalten**. Erlaube das Teilen für dieses Projekt.<br/>
   → Die Auswahl bleibt erhalten. Die einzelne Nachricht ist noch lokal.
5. **I2 · Vorschau**. Bereite nur diese Nachricht für die Öffentlichkeit vor.<br/>
   → Vor dem letzten Tipp siehst du Text, Leserkreis und Ziel.
6. **I2 · Veröffentlichen**. Prüfe und bestätige genau diesen Text.<br/>
   → Nur diese Nachricht ist veröffentlicht. Die Entscheidung ist erledigt.

**Was zusammengehört.** Die Entscheidung gehört zur Unterhaltung mit dem Planer. Die Freischaltung gilt dem Projekt. Erst die Bestätigung der Vorschau veröffentlicht genau die gewählte Nachricht.

**Gegenprobe.** Ohne Wahl eine private Rückfrage schicken. Die Entscheidung bleibt offen. Beim Wechsel in einen Ordner ohne Git bleibt die Nachricht lokal.

[Empfänger und Reichweite im Review · F4, F5, F12, F13, F24, F31, F36](review.md#inbox-und-veröffentlichen)

</details>

```mermaid
flowchart TD
  s0["I1 · Unterhaltung unter „Braucht dich“ öffnen"]
  s1["I2 · In der Nachricht eine Möglichkeit wählen, Notiz dazu schreiben"]
  s2{"I2 · Sollen andere sie sehen?"}
  s3{"I3 · Ist die Verteilung eingeschaltet?"}
  s4["I2 · Von Lokal zu Öffentlich wechseln, senden, Vorschau prüfen und veröffentlichen"]
  s5(["I2 · „Veröffentlicht“ steht an genau dieser Nachricht"])
  s0 --> s1
  s1 --> s2
  s1 -->|"Rückfrage ohne Wahl"| a2["Frage bleibt offen, nichts wird entschieden"]
  a2 --> s1
  s2 -->|"Nein"| a0["„Lokal“ ist vorausgewählt, senden"]
  s2 -->|"Ja"| s3
  s3 -->|"Nein"| a1["Repository, Branch und Leserkreis prüfen, einschalten und mit Wahl und Notiz zurück"]
  a1 --> s4
  s3 -->|"Ja"| s4
  s4 --> s5
```

| Use-Case |  |
| --- | --- |
| **Stand** | [#372](https://github.com/MichaelKayos/Minimap/pull/372) heute, Teilen [#388](https://github.com/MichaelKayos/Minimap/pull/388) geplant |
| **Person** | Zwei Personen mit eigenen Arbeitskopien |
| **Ziel** | Beide kennen die Entscheidung, Rückfragen bleiben privat |
| **Auslöser** | Zahl am Reiter Inbox |
| **Voraussetzungen** | „Sessions starten“; zum Teilen ein Remote mit Schreibrecht |
| **Alternativen** | Beim Einschalten bleibt die Nachricht lokal. Erst die Wahl „Öffentlich“ mit Vorschau ändert das. Ohne Git bleibt alles lokal. |
| **Fehlerfälle** | Remote nicht erreichbar: „Ausstehend“, lokal geht es weiter<br/>Kein Schreibrecht: nur lesen, mit Grund<br/>Gleiche Nachricht mit anderem Inhalt: sichtbarer Konflikt, nichts wird überschrieben |
| **Ergebnis** | Die andere Arbeitskopie zeigt die Entscheidung genau einmal, „Aus Git“ |
| **Rückweg** | Zurück zur Liste I1 |
| **Wiedereinstieg** | Ausstehendes geht von selbst hinaus, sobald das Remote antwortet |
| **Ansichten** | I1 Inbox · Liste, I2 Unterhaltung, I3 Über Git teilen |

## UC10 · Feedback zu Minimap geben

<details>
<summary>UC10 in 5 Schritten prüfen</summary>

1. **C3 · Feedback finden**. Gib aus dem Chat heraus eine Rückmeldung zu Minimap.<br/>
   → Das Feedback hat einen eigenen Verlauf, getrennt vom Projekt.
2. **F1 · Beschreiben**. Beschreibe mit einem Beispielsatz, was dir aufgefallen ist.<br/>
   → Minimap fragt nach der Erwartung. Du kannst direkt zur Prüfung gehen.
3. **F1 · Issue prüfen**. Kontrolliere Leserkreis, Titel und Beschreibung.<br/>
   → Du kannst die Beschreibung vor der Veröffentlichung korrigieren.
4. **F2 · Veröffentlichen**. Veröffentliche das korrigierte Beispiel als Issue.<br/>
   → Im Feedback-Chat steht die Bestätigung zu Issue #412.
5. **F1 · Zur Arbeit**. Kehre zum begonnenen Auftrag zurück.<br/>
   → Im Chat steht noch der Entwurf zu den Umlauten.

**Was zusammengehört.** Der Entwurf für das öffentliche Issue gehört zum Feedback an Minimap. Der begonnene Auftrag im Projekt bleibt getrennt und wird bei der Rückkehr wieder angezeigt.

**Gegenprobe.** Die Rückmeldung über die Einstellungen statt über „Mehr“ öffnen. Nach dem Wechsel muss der angefangene Projekttext noch da sein.

[Schutz der eigenen Eingabe im Review · F9](review.md#zugang-einstellungen-und-feedback)

</details>

```mermaid
flowchart TD
  s0["C3 · Mehr → C8 · Feedback zu Minimap"]
  s1["F1 · Anliegen beschreiben, Rückfrage beantworten oder überspringen"]
  s2["F2 · Ziel, Konto, Titel und Text lesen und ändern"]
  s3{"F2 · Veröffentlichen?"}
  s4["F1 · Bestätigung mit Issue-Nummer"]
  s5(["C3 · Zurück im Projektchat, der angefangene Text steht noch da"])
  s0 --> s1
  s1 --> s2
  s2 --> s3
  s3 -->|"Noch nicht"| a0["Zurück zu F1, die Korrektur bleibt"]
  a0 --> s1
  s3 -->|"Ja"| s4
  s4 --> s5
```

| Use-Case |  |
| --- | --- |
| **Stand** | [#390](https://github.com/MichaelKayos/Minimap/pull/390) geplant |
| **Person** | Nutzer, dem etwas auffällt |
| **Ziel** | Ein verständliches Issue, ohne Projektinhalte preiszugeben |
| **Auslöser** | Eine Hürde mitten in der Arbeit |
| **Voraussetzungen** | GitHub-Konto am Rechner angemeldet (R5) |
| **Alternativen** | Einstieg ohne Chat: Einstellungen |
| **Fehlerfälle** | Kein Konto: Entwurf behalten oder kopieren<br/>Ausgang unklar: erst nach dem Issue suchen, nie blind noch einmal senden |
| **Ergebnis** | Genau ein öffentliches Issue im Minimap-Repository |
| **Rückweg** | Immer an die Stelle, von der man kam |
| **Wiedereinstieg** | Ein angefangener Entwurf steht beim nächsten Öffnen von F1 noch da |
| **Ansichten** | C3 Chat, C8 Mehr, E1 Einstellungen, F1 Feedback-Chat, F2 Issue prüfen |

## UC11 · Unterbrechung: Abriss, Update, entzogener Zugang

<details>
<summary>UC11 in 6 Schritten prüfen</summary>

1. **C3 · Getrennt senden**. Schicke die vorbereitete Nachricht trotz Trennung ab.<br/>
   → Die Nachricht ist als „Unbestätigt“ markiert.
2. **C3 · Verbinden**. Stelle die Verbindung wieder her. Prüfe, wie oft die Nachricht ankommt.<br/>
   → Die Markierung verschwindet. Es kommt genau eine Bestätigung.
3. **C3 · Aktualisieren**. Beginne einen neuen Text und lade die neue Fassung.<br/>
   → Der Text ist noch da. Ein Anhang wäre nach der Bestätigung entfernt.
4. **C3 · Zugriff beenden**. Simuliere, dass der Rechner diesem Handy den Zugang entzieht.<br/>
   → Das Handy erklärt das Ende des Zugriffs und bietet eine neue Kopplung an.
5. **Z3 · Neu koppeln**. Verbinde das Handy wieder mit dem Rechner.<br/>
   → Die Gerätekennung erscheint erneut.
6. **Z2 · Neustart prüfen**. Vergleiche und bestätige die Kennung. Ist noch etwas vom alten Zugriff sichtbar?<br/>
   → Das Haus öffnet sich ohne alten Entwurf und ohne letztes Sprungziel.

**Was zusammengehört.** Die Sendebestätigung gehört zur einzelnen Nachricht. Ein Update erhält den Textentwurf des Chats. Entzieht der Rechner dem Gerät den Zugang, verfallen Entwürfe und Wiedereinstieg.

**Gegenprobe.** Vor dem Update eine Beispieldatei anhängen, das Neuladen abbrechen und erst danach bestätigen. Der Text bleibt in beiden Fällen, die Datei nur beim Abbrechen.

[Dateiwarnung im Review · F22](review.md#zugang-einstellungen-und-feedback)

</details>

```mermaid
flowchart TD
  s0{"C3 · Was ist passiert?"}
  s1["C3 · Hinweis „Neue Fassung“ – weiterarbeiten oder „Neu laden“"]
  s2{"C3 · Sind Bilder oder Dateien angehängt?"}
  s3(["C3 · Dieselbe Stelle, der angefangene Text steht noch da"])
  s0 -->|"Verbindung weg"| a0["„Getrennt“ steht oben, das Gezeigte bleibt mit Uhrzeit; danach liest die Seite den Stand neu"]
  s0 -->|"Neue Fassung"| s1
  s0 -->|"Zugang entzogen"| a1["Z3, geschützte Inhalte sind weg; neu koppeln"]
  s1 --> s2
  s2 -->|"Ja"| a2["Anhänge gehen verloren. Abbrechen oder bewusst neu laden"]
  a2 -->|Abbrechen| s1
  a2 -->|Trotzdem neu laden| s3
  s2 -->|"Nein"| s3
```

| Use-Case |  |
| --- | --- |
| **Stand** | [#372](https://github.com/MichaelKayos/Minimap/pull/372) Abriss und Update heute, eigene Entzugsansicht geplant in [#384](https://github.com/MichaelKayos/Minimap/pull/384) |
| **Person** | Jeder am Handy |
| **Ziel** | Unbestätigte Nachrichten nur einmal zustellen. Vor dem Verlust von Anhängen warnen. Nach einem Entzug sind geschützte Inhalte unzugänglich. |
| **Auslöser** | WLAN weg, neue Fassung, Entzug am Rechner |
| **Voraussetzungen** | Handy gekoppelt |
| **Alternativen** | Der Hinweis lässt sich schließen; er erscheint je Fassung einmal |
| **Fehlerfälle** | Nachricht ohne Bestätigung: „Unbestätigt“, die Seite fragt zuerst nach<br/>Nur ein Projekt entzogen: Weg zu H1 mit den übrigen Projekten |
| **Ergebnis** | Man arbeitet an derselben Stelle weiter oder weiß, warum nicht |
| **Rückweg** | Unverändert |
| **Wiedereinstieg** | Von selbst lädt die Seite nie neu |
| **Ansichten** | C3 Chat, Z3 Zugriff beendet, Z1 Koppeln, Z2 Warten, H1 Projekte |

## UC12 · Mehrere Pull Requests in einem Arbeitsstand

<details>
<summary>UC12 in 5 Schritten prüfen</summary>

1. **B1 · Fehler finden**. Welcher PR der Produktsuche braucht Aufmerksamkeit? Öffne ihn.<br/>
   → Die Übersicht zeigt die rote Prüfung von #41.
2. **B2 · Zum Arbeitsstand**. Kehre zum gemeinsamen Arbeitsstand zurück.<br/>
   → Die drei PRs gehören weiterhin zur Produktsuche.
3. **B1 · Arbeit verfolgen**. Finde die laufende Arbeit am Preisfilter.<br/>
   → Der Autopilot arbeitet an #42.
4. **B2 · Prüfung finden**. Öffne den PR, den du schon prüfen kannst.<br/>
   → Die Übersicht von #43 zeigt „zur Prüfung“.
5. **B2 · Gruppe prüfen**. Vergleiche zum Schluss wieder alle drei Aktivitäten.<br/>
   → Ein Arbeitsstand enthält drei Einträge mit eigenem Status.

**Was zusammengehört.** Die Produktsuche fasst #41, #42 und #43 zusammen. Jeder PR behält seine letzte Aktivität und seinen Status. Für die Gruppe zählt der dringendste Status.

**Gegenprobe.** Bei #41 die rote Prüfung lesen und die lokalen Tests im Chat davon unterscheiden. Der Arbeitsstand zählt weiter einmal, solange ein PR Aufmerksamkeit braucht.

[Unterschied zwischen lokalen Tests und CI im Review · F27](review.md#projekte-und-chats)

</details>

```mermaid
flowchart TD
  start["B1 · Shop · Produktsuche"] --> wahl{"Welche Aktivität?"}
  wahl --> index["B2 · #41 · Suchindex"]
  wahl --> filter["B2 · #42 · Filter"]
  wahl --> keys["B2 · #43 · Tastaturbedienung"]
  index --> rueck(["Zurück zu B1 · Produktsuche"])
  filter --> rueck
  keys --> rueck
  rueck --> wahl
```

| Use-Case | UC12 |
| --- | --- |
| **Stand** | Gruppierung geplant, PR-Übersicht heute (135) |
| **Person und Ziel** | Eine Entwicklerin prüft unterwegs, was sich bei der Produktsuche geändert hat. |
| **Auslöser** | Der Reiter Backlog meldet einen Arbeitsstand, der sie braucht. |
| **Voraussetzungen** | „Shop“ ist gewählt. Drei Pull Requests gehören zur Produktsuche. |
| **Schritte** | Arbeitsstände öffnen. Zeit, Stand und letzte Aktivität je Pull Request vergleichen. Eine Zeile öffnen und zurückgehen. |
| **Entscheidung** | Den fehlgeschlagenen Test in #41 prüfen oder in #42 beziehungsweise #43 weiterlesen. |
| **Alternativen** | Einzelne Pull Requests ohne gemeinsame Gruppe lassen sich wie bisher direkt öffnen. |
| **Fehlerfälle** | Ohne Verbindung bleibt der letzte Stand sichtbar. Der Hinweis „Getrennt“ erklärt, warum sich die Ansicht nicht aktualisiert. |
| **Ergebnis** | Die gewählte Übersicht zeigt Nummer, Titel und gemeinsamen Arbeitsstand. |
| **Rückweg** | Zurück führt zur gemeinsamen Gruppe in B1. |
| **Wiedereinstieg** | Die neueste Aktivität steht in der Gruppe oben. Sind alle abgeschlossen, findet man die Gruppe unter „Abgeschlossene“. |
| **Ansichten** | B1 Arbeitsstände, B2 Pull Request |
