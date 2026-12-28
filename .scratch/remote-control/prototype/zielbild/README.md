# Remote Control am Handy ausprobieren

**Entwurf vom 27.12.2026 für [#386](https://github.com/MichaelKayos/Minimap/pull/386).** Die [32 Ansichten](../../specs/zielbild/sitemap.md) begleiten [den Erststart, zwölf Abläufe und Studio](../../specs/zielbild/user-flows.md). Alle Projekte, Nachrichten und Ergebnisse sind Beispiele. Die gebaute Einzeldatei funktioniert offline. Sie schreibt weder an einen Rechner noch an GitHub.

## Bauen und starten

Im eingerichteten Klon mit Node 24 aus dem Projektstamm starten. Die zusätzlichen Pakete liegen nur im ignorierten Ordner `artifacts/tmp/`.

```sh
npm install --prefix artifacts/tmp/zielbild-ui --no-audit --no-fund --ignore-scripts @nuxt/ui@4.13.3 tailwindcss@4.3.5 @iconify-json/lucide
node .scratch/remote-control/prototype/zielbild/build.mjs
```

Die Datei `dist/clickdummy.html` in diesem Ordner öffnen. Für Änderungen mit automatischem Neuladen den folgenden Befehl verwenden und die ausgegebene lokale Adresse öffnen.

```sh
node .scratch/remote-control/prototype/zielbild/build.mjs --watch
```

Die [Werkbank](../../../../docs/howto/clickdummy.md) liefert die Vite-Konfiguration. Der Clickdummy verwendet das eigene Theme für Nuxt UI und bindet die Schrift und seine Lucide-Zeichen ein. Desktop-Kit und Desktop-Stylesheet bleiben draußen.

## Am PR weiterarbeiten

Mit `#Studio` im Backlog von Minimap beginnen. Die Prüfhilfe führt in 20 Schritten von #386 über die Änderung einer Seite zur Abnahme, zum Umsetzungsticket und mit der Rückmeldung aus dem App-Beispiel zum Entwurf zurück. `#B2=p386` öffnet den Beispiel-PR direkt. Unter `#B2=p7` lässt sich ein eigener Clickdummy anlegen. [Ablauf im Studio](../../specs/zielbild/studio-am-pr.md).

1. **Seite wählen.** „Clickdummy öffnen“ führt zur letzten Seite. Das Listenzeichen oben öffnet „Seite oder Ablauf“. Ein neuer Ablauf beginnt mit frischen Beispieldaten. Die äußere Prüfhilfe gehört zum Studio. Die innere Prüfhilfe begleitet den gewählten Weg. Im Ablauf gilt eine Änderung zunächst nur für diesen Schritt. „Ganze Seite“ ändert die Seite auch außerhalb des Ablaufs.
2. **Etwas ändern.** Zum Beispiel C1 öffnen, „Bearbeiten“, Beobachtung und Verbesserungsidee eintragen. Bei „Beim Öffnen“ nur „Braucht dich“ wählen. „Auftrag ansehen“ zeigt den Umfang. „Änderung beauftragen“ führt in die Session am PR.
3. **Prüfen und umsetzen.** Aus der Antwort „Entwurf prüfen“. Vorher und nachher vergleichen. Bei Bedarf nachbessern. Erst nach der Abnahme „Umsetzung planen“. Aus dem Ticket die Umsetzung starten. Beides sind Beispielaufträge in eigenen Sessions.
4. **Rückmeldung aufnehmen.** „Ergebnis prüfen“ öffnet das Ticket. Abgenommene Fassung lesen und „App-Beispiel prüfen“. Über „Feedback“ eine Beobachtung am Ticket festhalten. „Im Entwurf öffnen“ übernimmt sie für die nächste Änderung. Absenden bleibt ein eigener Schritt.
5. **Sichern.** „Studio öffnen“ → „Fassungen“ → „Als HTML sichern“. Die neue Einzeldatei enthält die Vorlage und die sichtbaren Änderungen, einschließlich deiner eingegebenen Seitentexte. Bitte vor dem Teilen prüfen. Für die Weiterarbeit die gesicherte HTML-Datei öffnen und „Prototyp“ → „Ansichten“ → „B8 · Studio am PR“ wählen. Die bearbeitete Vorlage beginnt dort mit ihrer letzten Nummer.

**Bei einer neueren Fassung.** Die gleiche Seite oder denselben Schritt wieder öffnen und „Entwurf übernehmen“ prüfen. Das überträgt die eigenen Änderungen nur in ein noch unberührtes Formular. Unter „Fassungen“ findest du angefangene Prüfnotizen und kannst die Umsetzung einer älteren Abnahme weiterplanen. [Drei Gegenproben](../../specs/zielbild/studio-am-pr.md#wenn-eine-andere-fassung-eintrifft).

## Vom ersten Gespräch zur Projektkarte

**Ohne Kennung oder mit `#Start`** beginnt die geführte Einrichtung am Rechner. Für bestehende Projekte „Beispielprojekte öffnen“ wählen oder direkt `#H1` anhängen. Die Prüfhilfe führt insgesamt durch **115 Aufgaben**, davon 20 im Erststart, 75 in UC1 bis UC12 und 20 am PR im Studio.

1. **Einrichten.** „Installation durchspielen“ wählen, den Beispielnamen „Leseliste“ einsetzen und die Vorschau prüfen. Der erste Chat fragt „Was wollen wir als Erstes bauen?“. Mit „Beispiel einsetzen“ lässt sich der Gedanke vor dem Senden bearbeiten.
2. **Prüfen.** Für das spielbare Beispiel die Leseliste und das vorgeschlagene Prüfziel übernehmen. Den Entwurf öffnen und „Prüfchat starten“ wählen. Im Studio den Artikel speichern, die Liste neu laden und den Befund bestätigen. Eine eigene Idee oder ein geändertes Prüfziel außerhalb des Clickdummys prüfen und die Beobachtung im Prüfchat eintragen. Mit „Nachbessern“ eine neue Fassung im selben Gespräch prüfen.
3. **Umsetzen.** Über „PR erstellen“ den Entwurf prüfen und anlegen. An den Autopiloten geben, die Rückfrage beantworten und auf „zur Prüfung“ warten. Die Antwort steht auch im Ticket.
4. **Abschließen.** Unten „PR-Ausgang testen“ öffnen. Auf einem großen Bildschirm steht die Meldung auch neben dem Handy. „In main gemergt“ oder „Ohne Merge geschlossen“ wählen. Das spielt ausschließlich eine Rückmeldung vom Rechner ein. Im Ticket bleibt der Haken offen. Ein Testauftrag, ein Prüfergebnis und eine Abnahme sind drei verschiedene Dinge.
5. **Weiterarbeiten.** „Pfad zur Idee“ → „Auf Karte zeigen“ → „Pfad lesen“ → „Mit diesem Stand weiter“. Nur die nötigen Angaben markieren und einen neuen Auftrag senden. Im Gespräch „Übernommen aus PR #1“ aufklappen. Das Prüfziel öffnen, den Stand nachlesen und zurückgehen. Über „Mehr“ und „Pfad“ zurück zur ersten Idee.

**Gegenprobe.** Nach der Ablehnung einer Fassung darf ihre Beobachtung nicht in der nächsten vorausgefüllt sein. Ein geschlossener PR ohne Merge lässt die Umsetzung offen. Prüfe, ob beide Unterschiede im [Projektwissen](../../specs/zielbild/projektkarte.md) nachvollziehbar sind.

## Vom Rahmen bis zur Komponente

1. **Haus.** Öffne `#H1`. Das erste Ziel sind die Projekte. „Weiter, wo du warst“ bringt dich direkt zum letzten Chat, Pull Request oder zur Unterhaltung. Wähle „Shop“ für die meisten Beispiele.
2. **Navigation.** Haus, Chats, Backlog, Inbox, Einstellungen. Leiste n2 zeigt Zeichen und die aktive Kapsel. Die Namen bleiben für Screenreader erhalten. „Backlog“ öffnet „Arbeitsstände“. Nach der ersten Kopplung ohne Projekt führen Chats, Backlog und Inbox zur Auswahl. Die Einstellungen bleiben erreichbar. Danach gilt für alle drei Listen das zuletzt gewählte Projekt (150).
3. **Chatliste.** „Braucht dich“ filtert nach offenen Fragen. Die Liste zeigt die Frage im Wortlaut. Ordnen geht durch langes Drücken oder mit den Pfeilen unter „Ordnen“. Im Menü der Zeile lässt sich eine Gruppe wählen oder anlegen. Auf der Karte filtert „Nur Pfad“ den Ausschnitt. „Pfad lesen“ öffnet die Stationen der Auswahl.
4. **Chat.** In „Suchindex bauen“ ersetzt Freigabe C das Feld. Alle Antworten sind einzelne Zeilen. In „Suche verbessern“ zeigt Feld a die feine Linie. Das Plus öffnet „Einfügen“ und „Foto oder Datei“. Nur „PR erstellen“ darf als Zusatzaktion neben „Senden“ stehen. „Verlauf“ zeigt die Aktivität. „Mehr“ führt zum Feedback. Auch die Einstellungen öffnen Feedback.
5. **Angaben und Aktionen.** Der Kontextkreis öffnet „Stand“ mit der genauen Belegung. „Umgebung“ nennt Anbieter und Projekt. „Verlauf“ erscheint, wenn es dazu Einträge gibt. In „Suche verbessern“ öffnet das Dateizeichen denselben Bericht wie „Erstellt“ im Verlauf. „⋯“ öffnet „Mehr“ mit dem Weg zu Pfad und Feedback.
6. **Bausteine.** Unter „Prototyp“ führen „Styleguide“ und „Design-System“ zu Farbkontrasten, Größen und bedienbaren Beispielen. Im Design-System reagieren die Beispiele für Chatkopf und Reiter, ohne das Ziel im Handy zu ändern. Bei der Freigabe lassen sich Befehl, Datei, Werkzeug, Zweig, Abo und langer Inhalt vergleichen.

## Schritt für Schritt prüfen

1. **Auswählen.** In der gestrichelten Testleiste „Prototyp“ öffnen und einen Ablauf wählen. Bei wenig Platz zeigt das erste Zeichen das Menü. Ein direkter Aufruf wie `#UC3` startet im Handy.
2. **Ausprobieren.** Unten die Aufgabe mit ihrer Schrittzahl antippen. Auf großen Bildschirmen steht sie neben dem Handy. Zuerst selbst versuchen. „Tipp anzeigen“ hilft bei Bedarf, auch in einem offenen Blatt über „Prüfhinweis“.
3. **Prüfen.** Die Führung erkennt das Ergebnis und zeigt die nächste Aufgabe. Sie löst keine Aktion aus. „1 bewerten“ führt nach der ersten Aktion noch einmal zum Ergebnis von Schritt 1. Bei einem Hindernis direkt die aktuelle Aufgabe öffnen und „Schritt bewerten“ wählen.
4. **Verbessern.** „Passt“ oder „Ändern“ markieren. Beobachtung und Vorschlag sind freiwillig. „Aufgabe und Ergebnis“ blendet den Vergleich im Bewertungsblatt ein. Dieselbe Wahl noch einmal antippen, um ein Urteil zurückzunehmen. Unter „Alle Schritte“ kann man blättern und nachtragen. Das verändert die geöffnete App nicht.
5. **Wiederholen.** Am Ende zum nächsten Ablauf wechseln oder „Zusammenhang und Gegenprobe“ öffnen. Dort kannst du einen zweiten Durchgang mit einem anderen Weg beginnen. Diese Hilfe erreichst du schon vorher über „Alle Schritte“. Ein Neustart setzt die Beispieldaten zurück. Bei laufendem Ablauf oder eigenen Eingaben folgt vorher eine Rückfrage. Die Auswertung bleibt erhalten.
6. **Auswerten.** „Prototyp“ → „Abläufe“ → „Auswertung“. Einen Eintrag zur Korrektur antippen. „Notizen exportieren“ umfasst alle Einträge. Mit „Nur Änderungen“ und „Änderungen exportieren“ erhältst du ausschließlich die markierten Probleme. Beide Fassungen lassen sich als Markdown kopieren oder speichern. Wenn die Zwischenablage gesperrt ist, den markierten Text von Hand kopieren. „Notizen löschen“ fragt vor dem Leeren nach.

**Anderer Weg.** Nach einer anderen Freigabe in UC3, einer anderen Quelle oder Antwort in UC5 oder einer bereits lokal gesendeten Entscheidung in UC9 bietet das Aufgabenblatt an, das Beispiel neu zu starten. In UC11 lässt sich ein zu früh geschlossenes Update erneut anzeigen. Beim direkten Wechsel nach Z1, Z2 oder Z3 warnt die Prüfhilfe vor dem Verlust deiner Eingaben.

**Wenn GitHub nicht antwortet.** In „Suche verbessern“ auf „PR erstellen“ tippen. Unter „Lagen“ die Option „GitHub antwortet nicht“ einschalten. Entwurf anlegen und nach der Warnung zum Chat zurückkehren. „PR-Status prüfen“ führt zum gesperrten Entwurf. „Prüfen und weiter“ sucht zuerst nach dem vorhandenen PR. In der Session verschwindet „PR erstellen“. Unter „Mehr“ muss der verknüpfte PR erreichbar sein.

**Perspektive wechseln.** In „Alle Schritte“ unter „Zusammenhang und Gegenprobe“ steht eine Prüffrage zum gesamten Weg. Beim Bewerten lässt sich dieselbe Frage unter „Aufgabe und Ergebnis“ aufklappen. Sie geht mit den Notizen in den Export. Die [Produktprüfung](../../specs/zielbild/produktreview.md#jeden-weg-einmal-anders-gehen) schlägt für jeden Weg eine zweite Runde vor.

**Beispiel für einen Durchgang.** Öffne `#UC3`. Prüfe, wie lange „Einmal erlauben“ gilt. Nach dem Tipp wechselt die Aufgabe zu „Nächste Frage“. Unter „1 bewerten“ kannst du etwa notieren, dass die Dauer erst im Verlauf verständlich wurde. Formuliere den Vorschlag getrennt und prüfe beim nächsten Versuch, ob er hilft.

**Datenschutz.** Nur fiktive Beispiele eintragen. Im Tab-Speicher stehen ausschließlich Urteile und die beiden Notizfelder je Schritt. Ein echtes Neuladen startet die Simulation neu. Die Einträge bleiben bei verfügbarem Tab-Speicher erhalten. Bei gesperrtem Speicher bleiben sie im Arbeitsspeicher der Seite. Vor dem Schließen oder Neuladen exportieren. Der Export enthält außerdem die feste Aufgabe, ihre Kennung und das erwartete Ergebnis. Chattexte, Dateien und Projekteingaben werden nicht übernommen.

[Produktprüfung je Weg](../../specs/zielbild/produktreview.md#jeden-weg-einmal-anders-gehen) · [Impeccable-Review](../../specs/zielbild/review.md) · [Gestaltung und Quellen](../../specs/zielbild/recherche.md) · [Schritte je Ablauf](../../specs/zielbild/user-flows.md)

## Zwölf weitere Wege

Die Kennung als Fragment an die Adresse hängen oder unter „Prototyp“ wählen. Zum Beispiel beginnt `#UC3` direkt bei der Freigabe.

| Start | Ausprobieren | Ziel |
| --- | --- | --- |
| `#UC1` | Falschen Code, dann **426813** eingeben, Kennung vergleichen und bestätigen | Die Chats von Website erscheinen |
| `#UC2` | Letzte Stelle fortsetzen, über das Haus Archiv und Website öffnen, in Inbox und Backlog wechseln | „Weiter, wo du warst“ öffnet das richtige Detail mit Rückweg in seine Liste |
| `#UC3` | Befehl lesen, einmal erlauben, „Nächste“ antippen und die Frage beantworten | Die offenen Fragen sind erledigt |
| `#UC4` | Auftrag eingeben, neuen Worktree wählen, senden, Frage beantworten und an einer Antwort abzweigen | Ein neuer Zweig mit Rückweg zum Ursprung |
| `#UC5` | In „Auswahl prüfen“ Ursprung und weitere Quelle ansehen, die zwei Chats zusammenführen, antworten, Entwurf prüfen, Draft-PR anlegen, Autopilot beauftragen und antworten | Die Arbeit steht im Backlog zur Prüfung |
| `#UC6` | Von #42 abzweigen, Titel und Basis prüfen, anlegen, zur Session und über „Mehr“ zum Pfad und zur Karte | Die Karte zeigt die neue Arbeit unter #42. Dreimal zurück führt über Pfad und Chat zum Folge-PR |
| `#UC7` | Epic und Feature anlegen, zwei Tickets wählen, PR planen, sichern, wieder öffnen, übernehmen und ein Ticket erledigen | Lokaler Arbeitsstand mit Fortschritt und Aktivität |
| `#UC8` | „Ticket erstellt“ wählen, Triage und Prompt eintragen, Agent freigeben, Watcher aktivieren und Treffer öffnen | Die gestartete Session verweist zurück zum Watcher |
| `#UC9` | Rabatt wählen, Notiz ergänzen, über „Lokal“ das Teilen einschalten, erneut „Lokal“ antippen und die Vorschau bestätigen | Nur die geprüfte Nachricht ist veröffentlicht |
| `#UC10` | Unter „Mehr“ Feedback geben, prüfen, korrigieren, veröffentlichen und zur Arbeit zurückgehen | Der Entwurf im Projektchat ist noch da |
| `#UC11` | Getrennt senden, unter „Lagen“ die Verbindung wiederherstellen, Text schreiben, „Neu laden“, Zugriff entziehen und neu koppeln | Keine Doppelung, nach Entzug keine alte Stelle |
| `#UC12` | Die drei Aktivitäten von „Produktsuche“ antippen und jeweils zurückgehen | #41, #42 und #43 öffnen ihre eigenen Übersichten |

Weitere Einstiege sind `#H1`, `#C3=suche`, `#C3=filter` (während des Laufs schreiben und dann unterbrechen), `#C3=terminal`, `#C3=fremd`, `#B2=p42`, `#styleguide` und `#design-system`. Unter **Lagen** lassen sich etwa fehlende Projekte, Fehler beim Öffnen, Rechte, Git, GitHub-Konto, fehlende Bereiche, Rechner ohne Fenster, eine geänderte PR-Basis und eine ausbleibende Antwort einstellen. Unter `#C7=p42` lässt sich mit den letzten beiden Schaltern prüfen, wie der Entwurf bei einem neuen Commit und bei einer ausgebliebenen Antwort erhalten bleibt.

## Gegenproben im selben Entwurf

- **Chat aufräumen.** Mit `#C3=ton` im beendeten Chat „Ton der Fehlermeldungen“ beginnen. „Mehr“ → „Archivieren“ → bestätigen. In der Liste fehlt das Gespräch. „Karte“ → „Verlauf lesen“ öffnet dieselbe Quelle. Über „Wiederherstellen“ zurück in die Liste. Bei „Suche verbessern“ verhindern die laufenden Zweige das Archivieren.
- **Einen ganzen Baum archivieren.** Mit `#C3=startseite` beginnen und „Startseite kürzen“ archivieren. „Shop“ öffnen und zu „Website“ zurückkehren. Einen neuen Chat beginnen. Auf der Karte führt „Nächster Baum“ zum archivierten Gespräch. Die Chatliste zeigt nur das neue Gespräch.
- **Großen Baum prüfen.** Unter „Prototyp“ → „Lagen“ → „Karte mit 100 Chats“ oder direkt mit `#C2=archiv` starten. „Navigation“ liegt zwischen dem ursprünglichen Auftrag und seinen Zweigen. 80 der 100 Chats sind archiviert. Dazu kommt PR #7. Die Karte verschieben, verkleinern, „Auswahl zentrieren“ und „Nur Pfad“ ausprobieren. Unter „Verlauf lesen“ → „Wiederherstellen“ den Chat zurückholen. In der Karte müssen sein Platz und seine Verbindungen gleich bleiben. Der Wechsel zu „Shop“ entfernt die Angaben aus „Website“ aus der Ansicht.
- **Kontext mitnehmen.** In `#C3=fremd` „In neuem Chat fortsetzen“ wählen. Die Auszüge vergleichen, eine Angabe abwählen und den Auftrag beginnen. Über Chats eine zweite Idee schreiben. Der erste Entwurf und seine Auswahl bleiben bei „Lager abgleichen“.
- **PR von außen schließen.** In `#B2=p42` unter „Prototyp“ → „Lagen“ die Schließung ohne Merge einspielen. Bei `#B2=p43` steht zusätzlich der Merge in die tatsächliche Basis zur Wahl. In B2 erscheint nur die Rückmeldung. Für rein lokale Arbeitsstände gibt es „Lokal abschließen“.
- **Vorgang unterbrechen.** In `#F1` einen fiktiven Text eingeben und prüfen. Beim Veröffentlichen sofort zurückgehen. „Status prüfen“ zeigt die unveränderten Angaben und klärt, ob ein Issue entstanden ist.

## Prüfen

Nach dem Bau mit dem Playwright des Projekts und installiertem Chromium ausführen. Für einen vorhandenen Systembrowser kann `CHROMIUM` den Pfad zur ausführbaren Datei enthalten.

```sh
node .scratch/remote-control/prototype/zielbild/check.mjs
```

Für die längere Gegenprobe am selben PR zusätzlich `node .scratch/remote-control/prototype/zielbild/check.mjs --seiten` ausführen. Sie bearbeitet der Reihe nach die Einrichtung und jede der 31 Seiten innerhalb von B9, liest die geänderte Überschrift in jeder neuen Fassung und vergleicht den HTML-Export mit den Eingaben. Beide Breiten laufen nacheinander.

Der Test bedient die Einzeldatei ohne Server. Er spielt den Erststart mit beiden Abschlüssen, alle zwölf Wege und Studio bei **320 × 568** und **390 × 844** CSS-Pixeln durch, öffnet jede Ansicht, prüft Überläufe und misst die Ziele gegen **44 × 44 px**. Bei der Karte ist der verschiebbare Ausschnitt beabsichtigt. Zusätzlich prüft er unter anderem den leeren Projektbereich, einen fehlgeschlagenen Start, Gruppen und Filter, die Rückkehr aus „Mehr“, die Übernahme aus einer fremden Session und fehlende Rechte. Mit echten Touchfolgen in Chromium prüft er langen Druck und Wischen auf der Karte, im Chat und im Menü. Die Gegenprobe zur Karte zieht langsam und setzt anschließend mit der Tastatur fort. Der Test misst die Mitte der Zeichen im Feld in Ruhe, mit Text, nach Zeilenumbruch und während eines Laufs (267). Die Prüfung deckt sechs Kontextanzeigen, die Rückkehr aus einem abgeschlossenen PR sowie Berührungs- und Fokusregeln ab (259, 270, 273). Nach einer frischen Kopplung prüft er alle drei Listen und die getrennten Geräteeinstellungen (150). Er gleicht auch die Zusammenhänge und Gegenproben mit der Anleitung ab. Er prüft die 115 Zielbedingungen in der Reihenfolge des jeweiligen Ablaufs und meldet JavaScript-Fehler und unerwartete Netzanforderungen. Weitere Gegenproben betreffen abweichende Entscheidungen, einen zu frühen Updateversuch, den Umweg über einen bestehenden Folge-PR, fehlende Rechte nach einer Auswahl, Dateierhalt, Empfängerwechsel, private Rückfragen, Tastaturfokus, kombinierte Hinweise sowie die Prüfhilfe mit und ohne Tab-Speicher. Alle 32 Ansichten sowie Terminal, Freigabe und Unterbrechung werden pro Breite zusätzlich mit doppelter Chromium-Standardschrift geöffnet.

## Anders als später

**Nachtrag vom 28.12.2026.** [#386 bei `39cea37485`](https://github.com/MichaelKayos/Minimap/tree/39cea37485d5b2090f249b8da03729c4ebf8340d) bringt das Plus-Menü im Eingabefeld mit. Dort bleibt der eigene Menüplatz leer, damit jede Aktion nur einmal erscheint (243). Die folgende Beschreibung bezieht sich auf die ältere Ausgangsfassung dieses Zweigs.

- **Studio und App.** Das Beispiel verwendet die echte Vorlage des Clickdummys. In B9 sind 31 Handyseiten und die Einrichtung erreichbar. B9 selbst bildet den Rahmen. Der Agent setzt sichtbare Vorgaben für die einzelne Seite um. Er kann Überschrift, Hinweis, einen direkten Weg und den Startfilter in C1 ändern. Einrichtung, Zugang und C8 erlauben nur die Überschrift. Schrittbezüge verwenden im Beispiel die feste Reihenfolge dieser Vorlage. Eine geänderte Reihenfolge braucht im Produkt stabile Schrittkennungen. Freier Code, echte KI, ECS-Speicherung, Änderung der laufenden App und Auslieferung über GitHub gehören zur späteren Integration. Das App-Beispiel spielt die festgehaltene Fassung nochmals ab. Ein Haken ist kein echter Testnachweis.
- **Entwürfe und Export.** Änderungen, Rückmeldungen zum Beispiel, Sessions und Abnahmen leben nur in diesem Durchgang. Bei einem Neustart des Beispiels oder beim echten Neuladen gehen sie verloren. Die gebaute Einzeldatei kann die aktuelle Fassung als eigene HTML-Datei sichern. Im Entwicklungsserver mit `--watch` fehlt dieser Export. Er übernimmt weder Anmerkungen noch das Urteil. Die innere Prüfhilfe und eine exportierte Fassung greifen nicht auf Bewertungen des äußeren Tabs zu. Ihre eigenen Notizen gehen beim Neuladen verloren. Die separate Auswertung der ursprünglichen Prüfhilfe folgt den unten beschriebenen Speicherregeln.

- **Erststart.** Das Beispiel setzt ab C3 ein gekoppeltes Gerät, einen freigegebenen Beispielagenten und einen neuen, leeren Ordner voraus. UC1 zeigt die Kopplung separat. Installation, Modell, Gerätewechsel und PR-Ausgang sind simuliert. Nur die unveränderte Leseliste hat einen interaktiven Prüfstand. Bei eigenen Ideen bleibt der Befund deine Angabe. Der Clickdummy greift auf kein echtes Projekt, ECS oder Studio zu.
- **Projektwissen.** Die Kennungen und Verweise im Erststart bestehen im aktuellen Durchgang. Der Prototyp kennt keine Personenidentitäten. Er nennt bei einer Entscheidung Frage, Antwort und Quelle. Ein echter Reload beginnt den Weg von vorne. Das Projekt selbst wird weder im Tab-Speicher noch im Link abgelegt. Prüfeinträge enthalten nur deine freiwilligen Angaben.
- **Archiv und Rechte.** Das Beispiel merkt sich den zuletzt geöffneten Baum je Projekt (248). Für vollständig archivierte Bäume aus diesem Durchgang merken sich die Baumpfeile die Kennung. Vor dem erneuten Öffnen sieht man keine Inhalte. „Kein Projekt freigegeben“ löscht diese Verweise. Ein dauerhafter Abruf nach Neustart, entfernte Arbeitsordner, das helle Design und die Prüfung eines großen Baums am iPhone bleiben offen. Watcher setzen im Entwurf dieselben beiden Rechte voraus wie das Ändern von Agenten. Für Feedback gibt es einen getrennten Entwurf pro Gerät.
- **Eingabefeld.** `PhoneComposer` und `ScreenDock` kommen direkt aus dem älteren Stand von [#386 bei `223eac8ce7`](https://github.com/MichaelKayos/Minimap/tree/223eac8ce77f154088ffb0023537ff58611b4d38). Eigene Stile zeichnen die feine Linie und richten die Zeichen mittig aus (231, 267). Das Menü nutzt den vorhandenen Platz für Aktionen. Beim laufenden Chat zeigt das ältere Feld „Senden“ nur mit Text und Fokus. Nach der Rückkehr mit Entwurf steht dort bis zum Weiterschreiben „Unterbrechen“. Die Komponenten unter `src/` bleiben unverändert. Damit fehlen die neue Tastaturbewegung und das Suchblatt für Referenzen. Der Entwurf zeigt C4 mit beschrifteten Feldern und C5 als eigenen Schritt. #372 platziert die Vorgaben am Composer und wechselt direkt zwischen Gespräch und Entwurf. Aus [#372 bei `a915f23496efa0f7bc1b271bafccaa0d177f6f3e`](https://github.com/MichaelKayos/Minimap/tree/a915f23496efa0f7bc1b271bafccaa0d177f6f3e) wurde kein Code übernommen.
- **Leiste und Feld.** Im Entwurf gilt 222 mit Chats vor Backlog. In #372 steht Backlog vor Chats (271). Anstelle eines Knopfs für einen offenen PR im Feld führt der Weg über „Mehr“ oder „Stand“. „PR erstellen“ zählt die Beispieldateien des eigenen Branches, wenn kein PR offen ist (270, 277). Den echten Git-Vergleich, die Agentenwahl (268) und die bleibende Verknüpfung nach echtem Browser-Neustart (269) gibt es hier noch nicht. In C1, I1 und am PR kannst du eine Session wählen und auf anderen Seiten schreiben. Die Eingabe ruht in C3, C4 und beim getrennten Feedback. Die Terminaleingabe erfolgt nur im Chat. Nach einer frischen Kopplung sind Agenten und Watcher erst im gewählten Projekt verfügbar.
- **QR-Code.** Unter „Lagen“ in Z1 lässt sich die Browserwahl nach einem Scan am iPhone ausprobieren. „In Safari öffnen“ bleibt im Beispiel. Bei der manuellen Adresse brauchst du die sechs Ziffern. Kennung und Bestätigung in Z2 sind geplant.
- **Gerät.** Tastaturhöhe, Einklappen und Bewegung mit der iPhone-Tastatur, Sicherheitsabstände, VoiceOver und die Systemauswahl von Kamera, Fotos und Dateien müssen noch auf einem echten Gerät geprüft werden. Der Entwurf erlaubt die Wischgeste zum Ausprobieren auch ohne Installation. Später gilt sie nur in der installierten iPhone-App.
- **Anhänge.** Einfügen benötigt die Zwischenablage des Browsers. Ohne diese Funktion entfällt der Eintrag. In reinen Textfeldern erklärt das Menü die Einschränkung. Ausgewählte Dateien bleiben im Browser. Der Dummy überträgt sie nicht und prüft keine echten Modellfähigkeiten. Der gelesene Stand von #372 hat „Aus Minimap“ bereits in Stufe 1. Im Zielbild folgt es erst später und nur für Claude, Codex und Ollama (246).
- **Speicherung.** Der Knopf „Neu laden“ spielt den Wiedereinstieg mit Text und der Warnung vor Verlust von Anhängen nach. Ein echtes Neuladen im Browser liest die Kennung, startet aber mit frischen Beispieldaten. Änderungen, Entwürfe und die Warteschlange leben nur in der geöffneten Seite.
- **Rechner und Dienste.** Der laufende Chat „Filter nach Preis“ wartet im Beispiel auf einen manuellen Stopp. Eine wartende Nachricht lässt sich dabei zurücknehmen oder nach dem Stopp senden. Kopplung, Antworten, Rechte, Aktivitätszahlen, Git, Autopilot und Veröffentlichungen sind simuliert. Die Bestätigung am Rechner ist ein Beispielknopf. Es gibt keine echten Issues, Links zu neuen Issues oder GitHub-Aktionen. Die Beispiele zeigen die Wege und wichtige Fehlerfälle, keine konkurrierenden Änderungen in mehreren Arbeitskopien.
- **Prüfhilfe.** Menü, Aufgaben, Urteile, Hinweise zu den Schritten und Export gibt es ausschließlich im Clickdummy. „Erreicht“ bezieht sich auf den beobachteten Beispielweg. Abweichende, ebenfalls sinnvolle Entscheidungen können außerhalb dieses Wegs liegen. „Alle Schritte“ lässt die Prüfung trotzdem zu. Ein Wechsel zu einer Direktansicht beendet die Führung. Die App meldet keine Daten an die Prüfhilfe außerhalb der Seite.
- **Chatangaben.** Im Verlauf stehen ein Beispielbericht und Beispielzahlen. „Bei Änderung wecken“ zeigt einen Auslöser. Die weiteren Weckarten, echte Berichte und ihre dauerhafte Ablage auf dem Rechner sind nicht nachgebaut.
- **Umfang.** Die Oberfläche zeigt Deutsch im dunklen Design. Das freie Anlegen von Querverweisen außerhalb des Zusammenführens, freies Sortieren der Arbeitsstände, das Priorisieren und Archivieren von Features und das Ändern der PR-Stufe aus #387 bleiben außerhalb der zwölf Wege.

## Aufbau

| Datei | Aufgabe |
| --- | --- |
| `Prototype.vue`, `Phone.vue` | Testmenü, Rahmen und Zuordnung der Ansichten |
| `map.ts`, `flows.ts` | Kennungen, Stand, Startdaten und Zielbedingungen für Erststart, UC1–12 und Studio |
| `first-project.ts`, `views/SetupView.vue` | Erstes Projekt, Gespräch, Prüfstand, PR-Ausgang und Übergabe in den Folgechat |
| `review.ts`, `ReviewSheet.vue` | Prüfschritte, Beurteilung, lokale Notizen und Export |
| `studio-model.ts`, `studio.ts`, `edition-file.ts` | Fassungen, Aufträge, Rückmeldungen, gekapselte Vorschau und Export |
| `views/StudioView.vue`, `views/PreviewView.vue` | Studio am PR (B8), Clickdummy und App-Beispiel (B9) |
| [`check-studio.mjs`](check-studio.mjs) | 20 Aufgaben, Abbruch, konkurrierende Entwürfe im selben Tab, Prüfrechte, Rückmeldungen, feste Grundlage und Weiterarbeit am Export |
| `check-flow-docs.mjs` | Vergleicht Namen, Umsetzungsstand, Zustandsangaben, Prüffragen und Aufgaben mit dem Zielbild |
| [`check-product.mjs`](check-product.mjs) | Quellen, Archiv, Rechtewechsel, Veröffentlichungen und Ereignisse |
| `check.mjs`, `check-start.mjs`, `check-states.mjs`, `check-review.mjs` | Hauptwege, Gegenproben und Prüfhilfe in Chromium |
| `data.ts`, `store.ts`, `gestures.ts` | Beispieldaten, Navigation, Wiedereinstieg und Gesten |
| `views/`, `parts/` | Seiten und [wiederverwendbare Komponenten](../../specs/zielbild/design-system.md) |
| `theme.mjs`, `theme.css`, `parts/message-box.css`, `system/` | Theme und Beispiele zum [Styleguide](../../specs/zielbild/styleguide.md) |
