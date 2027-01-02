# User Flows

Zwölf Abläufe mit ihrem Use-Case. Rechteck: Schritt am Handy mit der Ansicht aus der [Sitemap](sitemap.md). Sechseck: Schritt am Rechner. Raute: Entscheidung. Abgerundet: Ergebnis.

|  | Ablauf | Stand |
| --- | --- | --- |
| UC1 | [Handy koppeln und das erste Projekt öffnen](#uc1--handy-koppeln-und-das-erste-projekt-öffnen) | [#372](https://github.com/MichaelKayos/Minimap/pull/372) heute, Bestätigung mit Kennung und Terminal [#384](https://github.com/MichaelKayos/Minimap/pull/384) |
| UC2 | [Zurückkommen und das Projekt wechseln](#uc2--zurückkommen-und-das-projekt-wechseln) | 208 beschlossen, „Weiter, wo du warst“ beschlossen |
| UC3 | [Eine Frage beantworten oder etwas freigeben](#uc3--eine-frage-beantworten-oder-etwas-freigeben) | [#372](https://github.com/MichaelKayos/Minimap/pull/372) heute |
| UC4 | [Einen Chat beginnen und führen](#uc4--einen-chat-beginnen-und-führen) | [#372](https://github.com/MichaelKayos/Minimap/pull/372) heute, ohne Fenster [#384](https://github.com/MichaelKayos/Minimap/pull/384) |
| UC5 | [Von der Idee zum Pull Request, den der Autopilot baut](#uc5--von-der-idee-zum-pull-request-den-der-autopilot-baut) | [#372](https://github.com/MichaelKayos/Minimap/pull/372) heute |
| UC6 | [Aus einem Chat oder Pull Request einen Folge-PR anlegen](#uc6--aus-einem-chat-oder-pull-request-einen-folge-pr-anlegen) | [#385](https://github.com/MichaelKayos/Minimap/pull/385) geplant |
| UC7 | [Vom Feature zum Arbeitsstand, nur lokal](#uc7--vom-feature-zum-arbeitsstand-nur-lokal) | [#387](https://github.com/MichaelKayos/Minimap/pull/387) geplant |
| UC8 | [Einen Watcher einrichten und einem Treffer nachgehen](#uc8--einen-watcher-einrichten-und-einem-treffer-nachgehen) | [#383](https://github.com/MichaelKayos/Minimap/pull/383) geplant |
| UC9 | [In der Inbox entscheiden und die Entscheidung teilen](#uc9--in-der-inbox-entscheiden-und-die-entscheidung-teilen) | [#372](https://github.com/MichaelKayos/Minimap/pull/372) heute, Teilen [#388](https://github.com/MichaelKayos/Minimap/pull/388) geplant |
| UC10 | [Feedback zu Minimap geben](#uc10--feedback-zu-minimap-geben) | [#390](https://github.com/MichaelKayos/Minimap/pull/390) geplant |
| UC11 | [Unterbrechung: Abriss, Update, entzogener Zugang](#uc11--unterbrechung-abriss-update-entzogener-zugang) | [#372](https://github.com/MichaelKayos/Minimap/pull/372) heute, Entzug [#384](https://github.com/MichaelKayos/Minimap/pull/384) |
| UC12 | [Mehrere Pull Requests in einem Arbeitsstand](#uc12--mehrere-pull-requests-in-einem-arbeitsstand) | Zielbild, im Clickdummy |

## UC1 · Handy koppeln und das erste Projekt öffnen

```mermaid
flowchart TD
  s0{{"R1 · Remote Control einschalten; am Rechner ohne Bildschirm stattdessen R2"}}
  s1["Z1 · QR-Code scannen, sechs Ziffern eingeben"]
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
| **Stand** | [#372](https://github.com/MichaelKayos/Minimap/pull/372) heute, Bestätigung mit Kennung und Terminal [#384](https://github.com/MichaelKayos/Minimap/pull/384) |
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

```mermaid
flowchart TD
  s0["H1 · Seite öffnen; das zuletzt gewählte Projekt ist erkennbar, jedes nennt, wie viele Chats dich brauchen"]
  s1{"H1 · Wohin?"}
  s2["H1 · Projekt antippen; ein geschlossenes öffnet der Rechner"]
  s3["C1 · Der Chat steht dort, wo er zuletzt stand; sein Status sagt, ob er dich braucht"]
  s4(["C3 · Der Verlauf steht an der letzten Stelle"])
  s0 --> s1
  s1 -->|"Weitermachen"| a0["„Weiter, wo du warst“ öffnet den letzten Chat (C3) mit angefangenem Text"]
  s3 --> inbox["I1 · Inbox des aktiven Projekts"]
  inbox --> backlog["B1 · Letzte Aktivität an den Pull Requests des Projekts lesen"]
  backlog --> haus(["H1 · Über das Haus ein anderes Projekt wählen"])
  s1 -->|"Anderes Projekt"| s2
  s2 --> s3
  s3 --> s4
```

| Use-Case |  |
| --- | --- |
| **Stand** | 208 beschlossen, „Weiter, wo du warst“ beschlossen |
| **Person** | Jemand, der vor einer Stunde aufgehört hat |
| **Ziel** | Sehen, wo man gebraucht wird, und dort weitermachen |
| **Auslöser** | Die App vom Homescreen öffnen |
| **Voraussetzungen** | Handy gekoppelt |
| **Alternativen** | Das Haus unten links führt aus jedem Reiter zur Projektwahl. „Weiter, wo du warst“ öffnet den letzten Chat in seinem Projekt. |
| **Fehlerfälle** | Keine Verbindung: Das zuletzt Gezeigte bleibt mit Uhrzeit stehen, „Getrennt“ steht darüber<br/>Projekt lässt sich nicht öffnen: Der Grund steht am Projekt; R4<br/>Ohne „Sessions starten“ fehlen geschlossene Projekte |
| **Ergebnis** | Man ist im richtigen Projekt am richtigen Chat |
| **Rückweg** | Haus aus jedem Reiter; „Zurück“ aus der Liste führt ebenfalls zum Haus |
| **Wiedereinstieg** | Neu geöffnet beginnt bei H1. Neu geladen, etwa nach einem Update, steht man an derselben Stelle |
| **Ansichten** | H1 Projektauswahl, C1 Chats · Liste, C3 Chat |

## UC3 · Eine Frage beantworten oder etwas freigeben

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
  s1 -->|"Freigabe"| a1["Befehl oder Dateiänderung lesen, dann entscheiden"]
  a1 --> s2
  s2 -->|"Einmal erlauben"| s3
  s2 -->|"Für diese Session"| s3
  s2 -->|"Ablehnen"| a2["Der Agent erfährt es und sucht einen anderen Weg"]
  a2 --> s3
  s3 --> s4
```

| Use-Case |  |
| --- | --- |
| **Stand** | [#372](https://github.com/MichaelKayos/Minimap/pull/372) heute |
| **Person** | Jemand unterwegs, ein Agent wartet |
| **Ziel** | Der Agent arbeitet weiter, ohne dass man etwas Ungeprüftes freigibt |
| **Auslöser** | Benachrichtigung oder Zahl am Reiter |
| **Voraussetzungen** | Gerät hat „Freigaben und Terminaleingaben“; Projekt am Rechner offen |
| **Alternativen** | Frage eines Agenten in der Inbox: gleicher Weg über I2<br/>Frage des Autopiloten: Sie steht oben am Pull Request (B2) |
| **Fehlerfälle** | Recht fehlt: Statt der Knöpfe steht da, dass nur der Rechner freigibt; R3<br/>Schon am Rechner beantwortet: Die Frage verschwindet, der Verlauf zeigt die Antwort<br/>Abriss nach dem Tippen: „Unbestätigt“, die Seite fragt nach dem Stand, statt noch einmal zu senden |
| **Ergebnis** | Die Frage ist beantwortet, der Status wechselt auf „arbeitet“ |
| **Rückweg** | Zurück zur Liste, aus der die Frage kam; nach einer Benachrichtigung zur Liste ihres Reiters |
| **Wiedereinstieg** | Unbeantwortete Fragen bleiben stehen und zählen weiter am Reiter und am Projekt |
| **Ansichten** | C3 Chat, C1 Chats · Liste |

## UC4 · Einen Chat beginnen und führen

```mermaid
flowchart TD
  s0["C1 · Ins Eingabefeld tippen"]
  s1["C4 · Auftrag schreiben; Ordner, Berechtigung und Modell stehen auf den eigenen Vorgaben"]
  s2{"C4 · Schreibt im Ordner schon jemand?"}
  s3["C3 · Verfolgen, was der Agent tut; nachschicken, was fehlt"]
  s4{"C3 · Zufrieden?"}
  s5(["C3 · Ergebnis steht im Chat; weiter zum Draft-PR mit UC6"])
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
| **Stand** | [#372](https://github.com/MichaelKayos/Minimap/pull/372) heute, ohne Fenster [#384](https://github.com/MichaelKayos/Minimap/pull/384) |
| **Person** | Entwickler |
| **Ziel** | Einen Auftrag erteilen und das Ergebnis prüfen |
| **Auslöser** | Ein Einfall unterwegs |
| **Voraussetzungen** | Projekt gewählt; Gerät hat „Sessions starten“ |
| **Alternativen** | Bild oder Datei anhängen<br/>Fremde Session: „In neuem Chat fortsetzen“ übernimmt letzte Nachricht, Antwort und Dateien |
| **Fehlerfälle** | „Sessions starten“ fehlt: Das Eingabefeld fehlt, der leere Zustand nennt das Recht und R3<br/>Anbieter nicht angemeldet: Er steht mit diesem Wort da und ist nicht wählbar; R5<br/>Abriss beim Start: Dieselbe Eingabe fragt nach demselben Start, es entsteht kein zweiter Chat |
| **Ergebnis** | Ein Chat mit dem Ergebnis, am Rechner und am Handy sichtbar |
| **Rückweg** | Zurück zu C1; angefangener Text bleibt je Chat stehen |
| **Wiedereinstieg** | Der Chat läuft am Rechner weiter; beim Öffnen steht der neue Stand da |
| **Ansichten** | C1 Chats · Liste, C4 Neuer Chat, C3 Chat |

## UC5 · Von der Idee zum Pull Request, den der Autopilot baut

```mermaid
flowchart TD
  s0["C2 · Zweige antippen, „Zusammenführen“; oder in B1 „Neue Idee“"]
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
  s3 -->|"Ja"| s4
  s4 --> s5
  s5 --> s6
  s6 --> s7
  s7 -->|"Ja"| a1["Antwort am Pull Request, dann „Weiter mit Autopilot“"]
  a1 --> s6
  s7 -->|"Nein"| s8
```

| Use-Case |  |
| --- | --- |
| **Stand** | [#372](https://github.com/MichaelKayos/Minimap/pull/372) heute |
| **Person** | Produktverantwortliche |
| **Ziel** | Eine Idee ist am selben Tag ein Draft-PR |
| **Auslöser** | Ein Gespräch mit mehreren Richtungen, oder „Neue Idee“ im Backlog |
| **Voraussetzungen** | „Sessions starten“; GitHub am Rechner angemeldet (R5) |
| **Alternativen** | Selbst bauen: am Pull Request „Session starten“ |
| **Fehlerfälle** | Git-Hooks oder Signaturpflicht: nur am Rechner, der Grund steht da<br/>Noch eine offene Frage oder nichts gepusht: „An Autopilot geben“ ist gesperrt und nennt den Grund<br/>GitHub antwortet nicht: Entwurf bleibt, „Erneut versuchen“ legt keinen zweiten an |
| **Ergebnis** | Ein Draft-PR mit Plan und Tickets, gebaut bis zur Prüfung |
| **Rückweg** | Vom Pull Request zur Session und zurück, je ein Tipp |
| **Wiedereinstieg** | Die Idee steht bei den Chats mit ihrer offenen Frage, der Pull Request im Backlog |
| **Ansichten** | C2 Chats · Karte, C3 Chat, C5 Entwurf einer Idee, C7 Draft-PR anlegen, B2 Pull Request, R6 Autopilot einschalten, B1 Backlog · Arbeitsstände |

## UC6 · Aus einem Chat oder Pull Request einen Folge-PR anlegen

```mermaid
flowchart TD
  s0["B2 · „PR abzweigen“ wählen; im Chat (C3) heißt der Knopf „PR erstellen“"]
  s1["C7 · Titel, Beschreibung, Basis „#384“ und neuen Branch prüfen"]
  s2{"C7 · Hat sich die Basis inzwischen geändert?"}
  s3["C3 · Im neuen Chat weiterarbeiten"]
  s4["C6 · „Pfad“ zeigt, wie der Gedanke entstand"]
  s5(["C2 · Der neue Pull Request hängt unter #384"])
  s0 --> s1
  s1 --> s2
  s2 -->|"Ja"| a0["Vorschau erneuern, noch einmal bestätigen"]
  a0 --> s1
  s2 -->|"Nein"| s3
  s3 --> s4
  s4 --> s5
```

| Use-Case |  |
| --- | --- |
| **Stand** | [#385](https://github.com/MichaelKayos/Minimap/pull/385) geplant |
| **Person** | Entwickler |
| **Ziel** | Eine Änderung baut auf einer anderen auf, ohne sie zu vermischen |
| **Auslöser** | Aus [#384](https://github.com/MichaelKayos/Minimap/pull/384) entsteht der Gedanke zum Watcher |
| **Voraussetzungen** | „Sessions starten“; Ausgangs-PR veröffentlicht |
| **Alternativen** | Nur abzweigen, ohne Pull Request: an einer Antwort „Abzweigen“ |
| **Fehlerfälle** | Fork ohne Schreibrecht, gelöschter Branch: Ablehnung mit Grund, nie still auf den Standardbranch<br/>Pull Request angelegt, Chat nicht: Der Pull Request bleibt erreichbar, „Session starten“ dort<br/>Antwort von GitHub verloren: erst abgleichen, dann „Erneut versuchen“ |
| **Ergebnis** | Genau ein neuer Draft-PR mit eigener Basis und eigenem Chat |
| **Rückweg** | „Zurück zu …“ führt zum zuletzt gezeigten Zettel, der Pfad bis zum ersten Chat |
| **Wiedereinstieg** | Der angefangene Entwurf in C7 bleibt erhalten; Auswahl und Ausschnitt der Karte ebenfalls |
| **Ansichten** | B2 Pull Request, C7 Draft-PR anlegen, C3 Chat, C6 Pfad, C2 Chats · Karte |

## UC7 · Vom Feature zum Arbeitsstand, nur lokal

```mermaid
flowchart TD
  s0["B3 · Epic „Kaufabschluss“ und Feature „Lieferadresse“ anlegen"]
  s1["B4 · Zwei Tickets anlegen, beide wählen, „PR planen“"]
  s2["B7 · Titel, Umfang und Reihenfolge prüfen, speichern"]
  s3{"B7 · Bereit?"}
  s4["B1 · „In Arbeitsstände übernehmen“; der Pull Request erscheint mit „lokal“ und der letzten Aktivität"]
  s5["B6 · Ticket öffnen, Status ändern"]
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
| **Ansichten** | B3 Backlog · Feature-Backlog, B4 Epic oder Feature, B7 PR planen, B1 Backlog · Arbeitsstände, B6 Ticket |

## UC8 · Einen Watcher einrichten und einem Treffer nachgehen

```mermaid
flowchart TD
  s0["E4 · „Watcher erstellen“"]
  s1["E5 · „Ticket erstellt“ suchen und wählen"]
  s2["E6 · Agent „Triage“ und Prompt festlegen"]
  s3{"E6 · Ist der Agent freigegeben?"}
  s4["E6 · Zusammenfassung prüfen, „Watcher aktivieren“"]
  s5["E4 · Später: letzter Treffer mit Uhrzeit"]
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
| **Voraussetzungen** | Beide Rechte des Geräts (Vorschlag, wie bei Agenten); ein freigegebener Agent |
| **Alternativen** | „Pausiert speichern“ und später aktivieren<br/>Derselbe Watcher über `minimap watcher` |
| **Fehlerfälle** | Freigabe entzogen: „Gesperrt“ mit Weg zur Freigabe<br/>Treffer ohne Start: „Nicht gestartet“ mit Grund<br/>Woanders geändert: Konflikt, neu laden, Eingaben bleiben |
| **Ergebnis** | Bei jedem Treffer beginnt genau ein Chat, auch wenn das Handy aus ist |
| **Rückweg** | Aus dem Chat zurück zum Watcher, von dort zu den Einstellungen |
| **Wiedereinstieg** | Nach einem Abriss zeigt E4 zuerst den gespeicherten Stand |
| **Ansichten** | E4 Watcher, E5 Ereignis wählen, E6 Watcher einrichten, C3 Chat |

## UC9 · In der Inbox entscheiden und die Entscheidung teilen

```mermaid
flowchart TD
  s0["I1 · Unterhaltung unter „Braucht dich“ öffnen"]
  s1["I2 · Möglichkeit wählen, Notiz dazu schreiben"]
  s2{"I2 · Sollen andere sie sehen?"}
  s3{"I3 · Ist die Verteilung eingeschaltet?"}
  s4["I2 · „Öffentlich im Repository“, Vorschau prüfen, senden"]
  s5(["I2 · „Veröffentlicht“ steht an genau dieser Nachricht"])
  s0 --> s1
  s1 --> s2
  s2 -->|"Nein"| a0["„Lokal“ ist vorausgewählt, senden"]
  s2 -->|"Ja"| s3
  s3 -->|"Nein"| a1["Repository, Branch und Leserkreis prüfen, einschalten"]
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
| **Alternativen** | Ohne Git: Alles bleibt lokal, die Inbox funktioniert wie bisher |
| **Fehlerfälle** | Remote nicht erreichbar: „Ausstehend“, lokal geht es weiter<br/>Kein Schreibrecht: nur lesen, mit Grund<br/>Gleiche Nachricht mit anderem Inhalt: sichtbarer Konflikt, nichts wird überschrieben |
| **Ergebnis** | Die andere Arbeitskopie zeigt die Entscheidung genau einmal, „Aus Git“ |
| **Rückweg** | Zurück zur Liste I1 |
| **Wiedereinstieg** | Ausstehendes geht von selbst hinaus, sobald das Remote antwortet |
| **Ansichten** | I1 Inbox · Liste, I2 Unterhaltung, I3 Über Git teilen |

## UC10 · Feedback zu Minimap geben

```mermaid
flowchart TD
  s0["C3 · Im Chat „Mehr“, dann „Feedback zu Minimap“"]
  s1["F1 · Anliegen beschreiben, Rückfrage beantworten oder überspringen"]
  s2["F2 · Ziel, Konto, Titel und Text lesen und ändern"]
  s3{"F2 · Veröffentlichen?"}
  s4["F1 · Nummer und Link des Issues"]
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
| **Ansichten** | C3 Chat, F1 Feedback-Chat, F2 Issue prüfen |

## UC11 · Unterbrechung: Abriss, Update, entzogener Zugang

```mermaid
flowchart TD
  s0{"C3 · Was ist passiert?"}
  s1["C3 · Hinweis „Neue Fassung der Seite“; weiterarbeiten oder „Neu laden“"]
  s2{"C3 · Sind Bilder oder Dateien angehängt?"}
  s3(["C3 · Dieselbe Stelle, der angefangene Text steht noch da"])
  s0 -->|"Verbindung weg"| a0["„Getrennt“ steht oben, das Gezeigte bleibt mit Uhrzeit; danach liest die Seite den Stand neu"]
  s0 -->|"Neue Fassung"| s1
  s0 -->|"Zugang entzogen"| a1["Z3, geschützte Inhalte sind weg; neu koppeln"]
  s1 --> s2
  s2 -->|"Ja"| a2["Die Seite warnt, sie gingen verloren"]
  a2 --> s1
  s2 -->|"Nein"| s3
```

| Use-Case |  |
| --- | --- |
| **Stand** | [#372](https://github.com/MichaelKayos/Minimap/pull/372) heute, Entzug [#384](https://github.com/MichaelKayos/Minimap/pull/384) |
| **Person** | Jeder am Handy |
| **Ziel** | Nichts geht verloren, nichts geschieht doppelt |
| **Auslöser** | WLAN weg, neue Fassung, Entzug am Rechner |
| **Voraussetzungen** | Handy gekoppelt |
| **Alternativen** | Der Hinweis lässt sich schließen; er erscheint je Fassung einmal |
| **Fehlerfälle** | Nachricht ohne Bestätigung: „Unbestätigt“, die Seite fragt zuerst nach<br/>Nur ein Projekt entzogen: Weg zu H1 mit den übrigen Projekten |
| **Ergebnis** | Man arbeitet an derselben Stelle weiter oder weiß, warum nicht |
| **Rückweg** | Unverändert |
| **Wiedereinstieg** | Von selbst lädt die Seite nie neu |
| **Ansichten** | C3 Chat |

## UC12 · Mehrere Pull Requests in einem Arbeitsstand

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
| **Person und Ziel** | Eine Entwicklerin prüft unterwegs, was sich bei der Produktsuche geändert hat. |
| **Auslöser** | Der Reiter Backlog meldet einen Arbeitsstand, der sie braucht. |
| **Voraussetzungen** | „Shop“ ist gewählt. Drei Pull Requests gehören zur Produktsuche. |
| **Schritte** | Arbeitsstände öffnen. Zeit, Stand und letzte Aktivität je Pull Request vergleichen. Eine Zeile öffnen und zurückgehen. |
| **Entscheidung** | Den fehlgeschlagenen Test in #41 prüfen oder in #42 beziehungsweise #43 weiterlesen. |
| **Alternativen** | Einzelne Pull Requests ohne gemeinsame Gruppe lassen sich wie bisher direkt öffnen. |
| **Fehlerfälle** | Ohne Verbindung bleibt der letzte Stand sichtbar. Der Hinweis „Getrennt“ erklärt, warum sich die Ansicht nicht aktualisiert. |
| **Ergebnis** | Die gewählte Übersicht zeigt Nummer, Titel und gemeinsamen Arbeitsstand. |
| **Wiedereinstieg** | Zurück führt zur Liste. Die neueste Aktivität steht in der Gruppe oben. Sind alle abgeschlossen, findet man die Gruppe unter „Abgeschlossene“. |
| **Ansichten** | B1 Arbeitsstände, B2 Pull Request |
