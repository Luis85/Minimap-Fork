Method: dual-agent (A: designreview · B: technikreview)

# Impeccable-Review des mobilen Clickdummys

**27.12.2026 · Ausgangsstand [060ff18095](https://github.com/Luis85/Minimap-Fork/commit/060ff18095fa55f87801b83a6611152d093a28fb)**

Der stärkste Teil ist der Weg vom Projekt über eine konkrete Frage zur passenden Entscheidung. Die größte Schwäche zeigt sich nach Unterbrechungen. Die Oberfläche kann eine andere Wirkung anzeigen als beabsichtigt, etwa einen anderen Empfänger oder ein versehentliches Ja im Terminal. Die Prüfhilfe verliert die genaue Stelle.

**23/40 für die Bedienung, 10/20 für die technische Umsetzung.** Alle zwölf Hauptwege waren auf beiden Breiten vollständig spielbar. Die 40 Befunde stammen überwiegend aus Gegenproben. Kein P0 blockierte einen Hauptweg. 18 P1 betreffen erhebliche Schwierigkeiten, 19 P2 eine Hürde mit Ausweg, 3 P3 die Politur. Die Wertung beschreibt den Ausgangsstand. Für die spätere Fassung zählen die [Nachprüfungen](#nachprüfung).

- [Fünf Schwerpunkte](#fünf-schwerpunkte)
- [Bewertung im Einzelnen](#bewertung-im-einzelnen)
- [Alle Befunde](#alle-befunde) nach Bereich
- [Was nach der Überarbeitung geprüft wurde](#nachprüfung)
- [Recherche und Belege für die Gestaltung](recherche.md)

## Fünf Schwerpunkte

1. **Versehentliches Ja verhindern** (P1, F2, F11, F35). Esc und Pfeile bereiten im Terminal ein Ja vor. Bei einem begonnenen Zweig kann ein entzogenes Recht wirkungslos bleiben. Aktion und Berechtigung vor der Ausführung prüfen. `$impeccable harden`
2. **Empfänger und Wirkung erkennbar halten** (P1, F4–7, F36–37). Eine Frage ist noch keine Entscheidung. Die aktuelle Nachricht braucht eine sichtbare Reichweite. Öffentliches Ziel und Basis gehören an den letzten Knopf. `$impeccable clarify`
3. **Eingaben bei Unterbrechung schützen** (P1, F8–9). Ein abgewiesener Start darf keinen Anhang verbrauchen. Ein Vorschlag darf keinen Text ersetzen. `$impeccable harden`
4. **Platz zum Lesen sichern** (P1, F3, F31–34). Wenn die Entscheidung angezeigt wird, müssen Frage und Folgen erreichbar bleiben. Dafür Hinweise, Eingabefeld und Blätter bei geringer Höhe anders anordnen. `$impeccable adapt`
5. **Jeden Schritt prüfbar machen** (P1, F1). Beim Wechsel von einer Freigabe zur nächsten Frage bleibt die Kennung C3. Die Anleitung braucht ein eigenes Ziel, einen Nachweis des Ergebnisses und eine Verbesserung je Handlung. `$impeccable onboard`

## Bewertung im Einzelnen

### Eigenständigkeit

**Hoch im Arbeitsablauf, mittel im Formular.** Die eingerückten Chats, die warme Fragefläche, der Worktree und die Aktivitäten eines Arbeitsstands gehören klar zu Minimap. Die nüchterne Schrift und die ruhige Navigation halten Platz für Inhalte frei. In Formularen konkurrieren dagegen Meldungen, Felder und Knöpfe um dieselbe Fläche. In der Karte verliert die pauschale Verkleinerung der Zettel an Lesbarkeit.

**Fünf Stärken bleiben erhalten.** In H1 passen bei 320 px vier Projekte über die Leiste. In C3 sind die vollständige Bitte, der Befehl und die fünf Antwortzeilen gleichzeitig lesbar. In UC8 bleibt der Prompt beim Wechsel zum Agenten erhalten. In UC10 führt der Rückweg wieder zum angefangenen Text. In UC12 bleibt die Gruppierung nach drei Abstechern verständlich.

### Bedienung nach Nielsen

| Nr. | Heuristik | Punkte | Was den nächsten Punkt bringt |
| --- | --- | --- | --- |
| H1 | Systemstatus | 2 | Wirkung sichtbar machen, auch nach Fehler oder Trennung. F1, F3, F7, F10 |
| H2 | Vertraute Sprache und Wirkung | 3 | Esc, Reichweite und Übergabe präzise abbilden. F2, F13, F20 |
| H3 | Kontrolle und Ausstieg | 2 | Eingaben und Auswahl erhalten. F8, F9, F15, F16 |
| H4 | Konsistenz | 2 | Gleiche Aktionen gleich benennen und Ziele kenntlich machen. F2, F6, F12, F23 |
| H5 | Fehlervermeidung | 2 | Ausführung und Wirkung nochmals prüfen. F2, F4–6, F8, F11 |
| H6 | Wiedererkennen | 2 | Aktuellen Schritt, Frage und gewählte Chats wiederfinden. F1, F10, F14, F17 |
| H7 | Effizienz und alternative Bedienung | 3 | Karte, Sortierung und Tastatur verbessern. F18, F19, F21 |
| H8 | Ästhetik und Reduktion | 3 | Platz für Inhalt schaffen. F3, F17, F22, F24, F25 |
| H9 | Fehlerbehebung | 2 | Nach Unterbrechung sicher weiterarbeiten. F7, F8, F15, F22 |
| H10 | Aufgabenbezogene Hilfe | 2 | Ziel, Prüfschritt und Folgen des Neustarts benennen. F1, F13, F14, F26 |
| | **Gesamt** | **23/40** | **57,5 % · akzeptabel mit erheblichem Korrekturbedarf** |

### Technische Prüfung

| Dimension | Punkte | Befund im Ausgangsstand |
| --- | --- | --- |
| Zugänglichkeit | 2/4 | Aussagekräftige Reiter und bedienbare Dialoge. Bei Navigation und längeren Fehlermeldungen fehlt der Fokus. |
| Leistung | 3/4 | Die Einzeldatei umfasst 1,33 MB einschließlich Schrift und Zeichen, ohne Nachladen. Beim Schreiben verändert sich noch der Innenabstand per Übergang. Eine Messung auf dem Zielgerät fehlt. |
| Gestaltungssystem | 3/4 | Gemeinsames Nuxt-Theme. Einzelne Farbwerte stehen direkt in Chat und Karte. Die Linie des Felds hebt sich zu wenig ab. |
| Anpassung an die Größe | 1/4 | Standardwege passen. Zwei Hinweise, ein langer Text oder 200 % Standardschrift können den Lesebereich völlig verdrängen. |
| Verlässlichkeit des Verhaltens | 1/4 | Mehrere Aktionen prüfen ihre Voraussetzungen beim Öffnen, zu selten nochmals beim Ausführen. Esc gibt im Terminal versehentlich ein Ja vor. |
| **Gesamt** | **10/20** | **Akzeptabel mit erheblichem Korrekturbedarf.** |

**Technisches Urteil.** Das System ist als Minimap erkennbar. Für eine belastbare Abnahme scheitert der Ausgangsstand an Zustandswechseln. Beim zweiten Durchgang müssen wir zusätzlich zur Zielgröße die nutzbare Höhe des Inhalts und das Resultat der einzelnen Aktionen messen.

### Aufwand beim Lesen und Entscheiden

Vier von acht Kriterien tragen bereits. Der Fokus je Seite ist klar, Zugehöriges gruppiert, die Hierarchie lesbar und die einzelne Freigabe von der Eingabe getrennt. Vier Kriterien fallen auf.

- **Portionen.** Der alte dritte Punkt von UC7 bündelt sechs Handlungen. C8 reiht Messwerte und Aktionen aneinander.
- **Anzahl der Möglichkeiten.** C3 hat fünf Antworten, das Terminal fünf Tasten und C2 fünf Steuerungen plus drei Folgeaktionen. Auch n2 hat fünf Ziele. Die fünf Freigaben bleiben offen, die fünf Bereiche stabil. Die Zahl ist ein Prüfhinweis, keine allgemeine Obergrenze.
- **Gedächtnis.** Die Prüfhilfe unterbricht, C2 verbirgt gewählte Chats beim Baumwechsel und I3 setzt einen zweiten Tipp auf „Lokal“ voraus.
- **Schrittweise Hilfe.** Alle zwölf Anleitungen stehen im Wähler. Bei 320 px sind nur zwei vollständig zu sehen.

**Verlauf des Erlebens.** Der Kennungsvergleich und das eigene Projekt geben Orientierung. „Einmal erlauben“ gefolgt von genau der nächsten Frage ist der Höhepunkt. Unsicherheit entsteht bei einer öffentlichen Handlung, deren Reichweite unter dem Rand steht. Ein verlorener Anhang untergräbt das Vertrauen. „1 von 2 erledigt“ und ein erhaltener Entwurf geben einen guten Abschluss. Der Prüfer sieht trotzdem die alte Aufgabenliste, selbst wenn alles gelungen ist.

### Fünf Blickwinkel

Die folgenden Rollen sind Gedankenexperimente aus dem Durchgang. Sie ersetzen keine Beobachtung realer Personen.

- **Einhändig unterwegs.** Shop öffnen, Freigabe erteilen und zur nächsten Frage gehen gelingt. Beim Watcher kann eine Meldung eine Antwort verdecken. F3, F5, F22.
- **Tastatur und schwächeres Sehen.** Die Bereiche haben Namen. Nach „Nächste“ fehlt ein verlässlicher Fokus. Kleine Kartentexte und reine Farbcodes erschweren den Wechsel. F17, F18, F21.
- **Häufige Nutzung.** „Weiter“ spart Schritte. Beim Testwechsel und Ordnen kosten unnötige Wege Zeit. F1, F19, F23, F25.
- **Entwicklung mit mehreren Agenten.** Worktree, Session-Freigabe, lokales Ergebnis und CI müssen unterscheidbar bleiben. F2, F10, F11, F27.
- **Team mit eigener Arbeitskopie.** Planung ist lokal. Wer eine Entscheidung teilen will, muss Empfänger und Sichtbarkeit vorab sicher kennen. F4, F5, F6, F13, F15.

## Alle Befunde

Dateien und Zeilen beziehen sich auf den [geprüften Stand](https://github.com/Luis85/Minimap-Fork/tree/060ff18095fa55f87801b83a6611152d093a28fb/.scratch/remote-control/prototype/zielbild). F1–30 stammen aus der gestalterischen Prüfung, F31–38 ergänzen technische Gegenproben. Beide fanden F1, F2, F8, F10 und F21 unabhängig voneinander. F39 und F40 folgen aus dem Abgleich von Farben und Bewegung. Die jeweilige Impeccable-Aktion steht bei der Änderung.

- [Rahmen und gemeinsame Prüfung](#rahmen-und-gemeinsame-prüfung) · 10
- [Projekte und Chats](#projekte-und-chats) · 13
- [Planung und Pull Requests](#planung-und-pull-requests) · 7
- [Inbox und Veröffentlichen](#inbox-und-veröffentlichen) · 7
- [Zugang, Einstellungen und Feedback](#zugang-einstellungen-und-feedback) · 3

### Rahmen und gemeinsame Prüfung

<details>
<summary>F1 · P1 · Trotz gleicher Ansicht die nächste Aufgabe erkennen</summary>

**Prüfhilfe · Prototype.vue 133–138, flows.ts** · H1, H10

UC3 meldet dreimal C3. UC7 fasst mehrere Entscheidungen zusammen.

**Änderung.** Ziel, erwartetes Ergebnis und Urteil je Schritt trennen. `$impeccable onboard`

</details>

<details>
<summary>F3 · P1 · Eine Meldung verdeckt die nächste Aktion</summary>

**Phone.vue, store.ts · UC6–9** · H1

Ein 3,2 Sekunden sichtbarer Hinweis verdeckt die nächste Aktion. Ein Tipp löst sie trotzdem aus.

**Änderung.** Rückmeldung im Layout anzeigen und beim Weitergehen ausblenden. `$impeccable layout`

</details>

<details>
<summary>F33 · P1 · Große Schrift im Testrahmen verdeckt die App</summary>

**Rahmen · Prototype.vue 103–131, theme.css** · H7, H8

Doppelte Schrift braucht in H1 456 px für die Testleiste. Mehrere Seiten verschwinden.

**Änderung.** Testmenü verdichten und bei Platzmangel einen lesbaren Rollbereich erlauben. `$impeccable adapt`

</details>

<details>
<summary>F34 · P1 · Große Schrift sprengt Codezeile und PR-Reiter</summary>

**Z1 · PairingView.vue, B2 · PullView.vue** · H7

Bei doppelter Schrift braucht die Codezeile 600 px und die PR-Ansicht mehr als 390 px.

**Änderung.** Ziffern und Reiter der Breite anpassen. `$impeccable adapt`

</details>

<details>
<summary>F14 · P2 · Kein Schritt hinter einem geöffneten Blatt</summary>

**BottomSheet.vue · UC6/8/9/10** · H10

Bei offenem Blatt ist die Prüfhilfe unerreichbar.

**Änderung.** Kurze Aufgabe und Hinweis auch im Dialog erreichbar machen. `$impeccable onboard`

</details>

<details>
<summary>F21 · P2 · Der Fokus landet im Dokument</summary>

**UC3 · Phone.vue, ChatView.vue** · H3, H7

Nach Antwort, nächster Frage und Rückweg landet der Fokus auf dem Dokument.

**Änderung.** Zur Aufgabe, neuen Überschrift oder Ursprungszeile führen. `$impeccable harden`

</details>

<details>
<summary>F25 · P2 · Alle Anleitungen stehen in der Auswahl</summary>

**Prototype.vue · Abläufe** · H8

Zwölf vollständige Anleitungen machen die Auswahl länger als nötig.

**Änderung.** Pro Weg eine kompakte Zeile mit Ziel und Bearbeitungsstand. `$impeccable distill`

</details>

<details>
<summary>F26 · P2 · Ein Neustart löscht Entwürfe ohne Warnung</summary>

**Prototype.vue · Neustart** · H10

Der Pfeil setzt Beispieldaten ohne Vorwarnung zurück.

**Änderung.** Vor dem Verlust eigener Eingaben nachfragen. Urteile vom Neustart trennen. `$impeccable onboard`

</details>

<details>
<summary>F39 · P2 · Feldkante hat zu wenig Kontrast</summary>

**theme.css, NativeField.vue, MessageBox.vue** · H4, H8

Die Feldkante #414c5f erreicht auf #1a1f27 nur 1,91∶1. Für ein sonst leeres Feld ist die Kontur wichtig.

**Änderung.** Eine eigene Feldfarbe mit mindestens 3∶1 verwenden. Trennlinien dezent lassen. `$impeccable colorize`

</details>

<details>
<summary>F40 · P3 · Bewegungsreduktion ist ungenau</summary>

**theme.css, MessageBox.vue** · H7

Die Bewegungsreduktion verkürzt pauschal jede Bewegung auf 0,01 ms. Der seitliche Abstand beim Schreiben wird animiert.

**Änderung.** Bewegte Elemente gezielt beruhigen. Zustandswechsel in Text und Form erhalten. `$impeccable polish`

</details>

### Projekte und Chats

<details>
<summary>F2 · P1 · Im Terminal bleibt ein Nein ein Nein</summary>

**C3 · ChatView.vue 157–164** · H2, H5

Esc und Pfeile tippen ein j. Enter meldet anschließend eine Übertragung.

**Änderung.** Aktuellen Puffer prüfen und die Wirkung vorab zeigen. `$impeccable harden`

</details>

<details>
<summary>F8 · P1 · Ein belegter Ordner kostet den Anhang</summary>

**C4 · MessageBox.vue 27–33, NewChat.vue 46–54** · H3, H9

Abgewiesener Start im belegten Ordner löscht die Datei.

**Änderung.** Erst nach erfolgreichem Start leeren. `$impeccable harden`

</details>

<details>
<summary>F10 · P1 · Wartende Chats ohne lesbare Frage</summary>

**C1 · ChatList.vue 208, 251** · H1, H6

Ohne Freigaberecht verschwinden beide Fragen. Beim Terminal fehlt auch mit Recht der Grund für „braucht dich“.

**Änderung.** Fragetext bzw. Terminalfrage zeigen. Entscheidung bei fehlendem Recht sperren und Recht benennen. `$impeccable clarify`

</details>

<details>
<summary>F11 · P1 · Dauer der Erlaubnis bleibt unklar</summary>

**ApprovalCard.vue, ChatView.vue · C3** · H5

Nach einer Session-Freigabe steht weiter nur „Erst fragen“. Der Umfang bleibt im zugeklappten Text.

**Änderung.** Reichweite vorab nennen. Ausnahme und Resultat sichtbar lassen. `$impeccable clarify`

</details>

<details>
<summary>F32 · P1 · Ein langer Entwurf verdrängt alle Nachrichten</summary>

**UC11 · MessageBox.vue, Phone.vue** · H1, H7

Nach dem Senden verdrängen 660 eingegebene Zeichen den Verlauf bei 320 px vollständig.

**Änderung.** Eingabe begrenzen und dem Verlauf Platz lassen. `$impeccable adapt`

</details>

<details>
<summary>F35 · P1 · Ein Zweig startet trotz fehlender Erlaubnis</summary>

**C3 · ChatView.vue 61–75, 238** · H5

Nach Entzug von „Sessions starten“ startet ein begonnener Zweig dennoch.

**Änderung.** Recht beim Absenden prüfen und den Entwurf behalten. `$impeccable harden`

</details>

<details>
<summary>F17 · P2 · Auswahl nach Baumwechsel nicht erkennbar</summary>

**ChatMap.vue · C2** · H6

Beim Baumwechsel sind gewählte Chats außer Sicht. Nur Farbe und Anzahl bleiben.

**Änderung.** Namen und Entfernen in einer Auswahlliste anbieten. Markierung um Häkchen ergänzen. `$impeccable clarify`

</details>

<details>
<summary>F18 · P2 · Kartenübersicht wird unlesbar</summary>

**ChatMap.vue · C2** · H7

Im Überblick schrumpft die Beschriftung bis auf rund 5 px.

**Änderung.** Lesbar starten. Typ, Titel und Status der Auswahl in Originalgröße wiederholen. `$impeccable adapt`

</details>

<details>
<summary>F19 · P2 · Sortieren ohne mögliche Bewegung</summary>

**ChatList.vue · C1** · H7

Das Menü bietet dem einzigen Favoriten wirkungslose Sortierbefehle.

**Änderung.** Am Listenende und bei aktivem Filter dieselben Regeln für Menü und Pfeile anwenden. `$impeccable harden`

</details>

<details>
<summary>F23 · P2 · Öffnen führt zu verschiedenen Zielen</summary>

**ChatMap.vue, ChatPath.vue · C2/C6** · H4

„Öffnen“ an einem PR führt je nach Verknüpfung in den Chat oder zum PR.

**Änderung.** Ziel im Knopf nennen. `$impeccable clarify`

</details>

<details>
<summary>F27 · P2 · Lokal grün und im PR rot</summary>

**ChatView.vue · UC3/12** · H1

Grüne lokale Tests und rote Prüfung bei #41 wirken widersprüchlich.

**Änderung.** Lokal und CI beim Ergebnis nennen. `$impeccable clarify`

</details>

<details>
<summary>F28 · P2 · Dem letzten Ziel fehlen Art und Nummer</summary>

**HomeView.vue · H1** · H6

Beim Wiedereinstieg fehlen Typ und gegebenenfalls PR-Nummer.

**Änderung.** Ziel anhand von Art, Nummer und Projekt kenntlich machen. `$impeccable clarify`

</details>

<details>
<summary>F38 · P2 · Archivierter Chat bleibt ausgewählt</summary>

**C2 · ChatMap.vue 147–150, 202** · H9

Eine veraltete Auswahl nach dem Archivieren verursacht einen Konsolenfehler.

**Änderung.** Nur noch vorhandene Chats zusammenführen. `$impeccable harden`

</details>

### Planung und Pull Requests

<details>
<summary>F6 · P1 · Das öffentliche Ziel fehlt am letzten Knopf</summary>

**IdeaDraft.vue, DraftPull.vue · C5/C7** · H5

Gleiche Beschriftung für Prüfen und Anlegen. Auf 320 px ist die Anlage schon erreichbar, der Leserkreis außerhalb.

**Änderung.** C5 kündigt die Prüfung an. In C7 stehen Ziel, Öffentlichkeit und Basis an der Aktion. `$impeccable clarify`

</details>

<details>
<summary>F7 · P1 · Autopilot startet bei Trennung</summary>

**PullView.vue · B2** · H1, H5

Getrennt startet der Autopilot und nimmt eine Antwort an.

**Änderung.** Verbindung vor Übergabe und Antwort prüfen. Laufende Arbeit erst nach Wiederverbindung abgleichen. `$impeccable harden`

</details>

<details>
<summary>F37 · P1 · Basiswarnung bleibt außerhalb des Bildschirms</summary>

**C7 · DraftPull.vue 124–149** · H1, H9

Bei nach unten gerolltem Formular liegen Basiswarnung und fehlende Bestätigung über 190 px oberhalb des Bildschirms.

**Änderung.** Meldung in den sichtbaren Bereich holen und fokussieren. `$impeccable harden`

</details>

<details>
<summary>F15 · P2 · Ein Plan verliert Titel und Tickets</summary>

**PlanPull.vue · B7** · H3

Zurück verwirft den ungesicherten Titel und die Ticketauswahl.

**Änderung.** Entwurf je Projekt und Plan bis zum Sichern oder Verwerfen behalten. `$impeccable harden`

</details>

<details>
<summary>F16 · P2 · Unberührte Einträge bleiben in der Liste</summary>

**BacklogView.vue, FeatureView.vue · B3/B4** · H3

Zweimal „Epic“ und zurück erzeugt zwei gleichnamige leere Einträge.

**Änderung.** Ganz leere neue Epics und Features beim Verlassen entfernen. `$impeccable harden`

</details>

<details>
<summary>F20 · P2 · Die angekündigte Rücknahme gibt es nicht</summary>

**PullView.vue · B2** · H2

Rücknahme versprochen, im Beispiel beginnt die Arbeit sofort.

**Änderung.** Den sofortigen Beginn im Beispiel ankündigen. `$impeccable clarify`

</details>

<details>
<summary>F30 · P3 · Zwei Einstiege in denselben leeren Plan</summary>

**BacklogView.vue · B5** · H8

„PR planen“ ist im leeren Bereich doppelt vorhanden.

**Änderung.** Nur den Einstieg im leeren Bereich zeigen. `$impeccable distill`

</details>

### Inbox und Veröffentlichen

<details>
<summary>F4 · P1 · Eine Rückfrage beendet die Entscheidung</summary>

**InboxThread.vue · UC9** · H5

Eine reine Rückfrage schließt die Entscheidung und reduziert den Zähler.

**Änderung.** Die Wahl separat prüfen. Rückfragen als solche senden und die Entscheidung offen lassen. `$impeccable harden`

</details>

<details>
<summary>F5 · P1 · Ein Entwurf wechselt den Empfänger</summary>

**InboxList.vue · I1** · H5

Nach einem Besuch im Haus steht der Text für „Prüfer“ neben dem Empfänger „Planer“.

**Änderung.** Empfänger-ID und Text je Projekt zusammenhalten. Ungültige Ziele blockieren. `$impeccable harden`

</details>

<details>
<summary>F31 · P1 · Wahl und zwei Hinweise verdrängen den Verlauf</summary>

**I2 · InboxThread.vue 55–82, Phone.vue** · H1, H7

Zwei Hinweise und eine Wahl lassen bei 320 px 0 px Lesefläche. Die Navigation reicht 46 px über den Rahmen.

**Änderung.** Wahl mit der Frage scrollen und Hinweise verdichten. `$impeccable adapt`

</details>

<details>
<summary>F36 · P1 · Ohne Git erscheint eine Veröffentlichung</summary>

**I2 · InboxThread.vue 16–44, 78** · H5

Nach Umschalten auf einen Ordner ohne Git erscheint „Veröffentlicht“.

**Änderung.** Reichweite zurücksetzen und unmittelbar vor Veröffentlichung prüfen. `$impeccable harden`

</details>

<details>
<summary>F12 · P2 · Teilen und Lokal stehen nebeneinander</summary>

**InboxShare.vue, InboxThread.vue · I3/I2** · H4

„Teilen ist eingeschaltet“ neben „Lokal“ verschleiert die Reichweite der aktuellen Nachricht.

**Änderung.** Freigabe des Projekts von der einzelnen Nachricht unterscheiden. `$impeccable clarify`

</details>

<details>
<summary>F13 · P2 · Leserkreis zu eng beschrieben</summary>

**InboxThread.vue · I2** · H2

„Alle mit Zugriff“ klingt nach einem eingeschränkten Leserkreis.

**Änderung.** Direkt neben dem Text „Öffentlich für alle“ und das Ziel nennen. `$impeccable clarify`

</details>

<details>
<summary>F24 · P2 · Letzter Buchstabe von Veröffentlichen allein</summary>

**InboxThread.vue · I2** · H8

„Veröffentlichen“ trennt auf 320 px das letzte n ab.

**Änderung.** Aktionen mit langen Namen untereinander setzen. `$impeccable adapt`

</details>

### Zugang, Einstellungen und Feedback

<details>
<summary>F9 · P1 · Ein Satzanfang verdrängt eigenen Text</summary>

**FeedbackChat.vue · F1** · H3

Ein Satzanfang verdrängt bereits geschriebenen Text.

**Änderung.** Satzanfänge nur bei leerer Eingabe anbieten. `$impeccable harden`

</details>

<details>
<summary>F22 · P2 · Dateiwarnung zerfällt auf schmalen Geräten</summary>

**Phone.vue · UC11** · H9

Dateiwarnung und Knopf stehen in einer schmalen Zeile. Der Text zerfällt auf 320 px.

**Änderung.** Neuladen mit drohendem Dateiverlust in einem eigenen Blatt bestätigen. `$impeccable adapt`

</details>

<details>
<summary>F29 · P3 · Geräterecht bricht mitten im Wort um</summary>

**SettingsView.vue · E1** · H8

„Terminaleingaben“ endet bei 320 px mit isoliertem Buchstaben.

**Änderung.** Bei Platzmangel den Wert unter das Recht stellen. `$impeccable typeset`

</details>

## Prüfverfahren und Grenzen

Zwei unabhängige Durchgänge in getrennten Browserkontexten, ohne gegenseitige Einsicht. A bewertete die Gestaltung und die zehn Heuristiken. B prüfte Quelltext, Verhalten, Maße und Randfälle. Beide liefen in Chromium mit Touch bei 320 × 568 und 390 × 844 CSS-Pixeln. Jede Prüfung umfasste zwölf Wege je Breite sowie 30 Direktansichten. B öffnete acht zusätzliche Varianten je Größe. Alle 13 damaligen Textfarbpaare erfüllten 4,5∶1. Die Kontrolllinie F39 wurde separat berechnet.

Die ursprünglichen Tests meldeten keine zu kleinen Ziele, Überläufe oder Browserfehler. Erst die Kombinationen aus langen Eingaben, Verbindungswechsel, Entzug von Rechten und doppelter Standardschrift zeigten die Grenzen. Eine archivierte Kartenauswahl löste einen Konsolenfehler aus. Die Tests simulieren Dienste. Sie sagen nichts über reale Freigaben aus.

### Impeccable und ergänzende Messungen

Die getrennten Prüfungen wurden vor der gemeinsamen Auswertung abgeschlossen. Der zunächst fehlende lokale Starter ließ sich mit der passenden offiziellen CLI **4.13.8** in einem getrennten Prüfverzeichnis ersetzen. Ziel war `.scratch/remote-control/prototype/zielbild/` mit der Kennung `scratch-remote-control-prototype-zielbild`. Es gab keine zusätzliche Ausschlussliste. Für die beiden Stände gilt dieselbe [Gestaltungsgrundlage](../../../../DESIGN.md).

- **Quelltext am Ausgangsstand.** 19 Hinweise beim Scan von `060ff18095` mit dessen Gestaltungsgrundlage. Neun betreffen Schriftgrößen, vier Rundungen, drei Farben, einer einen starken Rand an einer gerundeten Fläche und zwei die Schriftfamilie.
- **Überarbeitung.** Der Testrahmen bekam eine dünnere gestrichelte Abgrenzung. Auswahl und Hintergrund eines Blatts verwenden Farben des bestehenden Systems. Menü, Häkchen und Fragefläche orientieren sich an den vorhandenen Radien. Die mobile Leseschrift verwendet eine gemeinsame, mit der Standardschrift wachsende Größe. Dadurch kann der Detektor feste Größen seltener beanstanden. Für die Lesbarkeit zählen die visuellen Prüfungen.
- **Im Quelltext verbleibend.** Drei Hinweise, alle geprüft. Inter ist weit verbreitet und im Desktop-Schriftraster nicht eingetragen. Beide Meldungen beschreiben dieselbe bewusste Wahl. Die Rundung des Eingabefelds von 26 px sichert seine Form. Alle drei gehören bereits zum [angenommenen mobilen Styleguide](https://github.com/MichaelKayos/Minimap/blob/223eac8ce77f154088ffb0023537ff58611b4d38/.scratch/remote-control/specs/zielbild/styleguide.md). Es wurde keine Regel abgeschaltet.
- **Im Browser.** Zusätzlich zum Quelltext lief der Impeccable-Detektor in der gerenderten Seite. In der ersten Prüfung waren es pro Breite 30 Ansichten, vier weitere Chats, „Mehr“, die beiden weiteren Reiter in C8, drei Ansichten der Prüfhilfe, C7 mit #42, UC11 und die beiden Musterseiten. Die 88 Aufrufe prüfen dieselben Gestaltungsregeln an vielen Stellen. Wiederholte Meldungen zählen deshalb nicht als neue Schweregrade.
- **Schrift und Bewegung.** Die Empfehlung für einen Größensprung von mindestens 1,25 betrifft etwa die Chatansicht. Die Detailtitel mit 18 px liegen beim 1,2-Fachen der 15 px für Lesetext. Gewicht, Farbe, Abstand und Position trennen die Ebenen. Das kompakte [Schriftraster](styleguide.md) und Inter bleiben. Im gebündelten CSS erkennt der Detektor außerdem eine vorbereitete Sprungbewegung (`bounce`). Bei erlaubter Bewegung lief sie in keiner geprüften Ansicht.
- **Musterseite.** Um die beiden Eingabefelder im Design-System lag jeweils eine zweite gerundete Fläche. Der äußere Rahmen entfällt. Überschriften kennzeichnen die Beispiele für Bereitschaft und laufende Arbeit. Die Reiter sind dort einzeln wählbar, ohne den begonnenen Ablauf umzulenken.
- **Grenzen.** Der Browser lief ohne sichtbares Benutzerfenster. Bildschirmaufnahmen, Messungen und Eingaben stammen aus Chromium. Die lokale Aufzeichnung der Prüfung liegt in diesem Dokument. Es gibt keine ältere Bewertung in der Impeccable-Historie und keine belastbare Zeitreihe.

## Nachprüfung

Die Bewertung oben gilt für den Ausgangsstand. Für die Überarbeitung zählen beobachtete Ergebnisse. Die folgende Übersicht benennt die Gegenproben und ordnet jedem der 40 Befunde eine Handlung zu. Die beiden Prüfer haben den Zwischenstand erneut durchgesehen. Für die Korrekturen wurde keine neue Punktzahl vergeben.

| Befunde | Ausprobieren | Ergebnis im überarbeiteten Clickdummy |
| --- | --- | --- |
| F1, F14, F25, F26 | UC3 durchspielen, in UC10 das Blatt öffnen, zwischen Abläufen wechseln | Die zwölf Wege umfassen 75 einzeln prüfbare Aufgaben. Eine erledigte Aufgabe zählt weiter. Der Tipp ist auch im offenen Blatt zugänglich. Ein Wechsel lässt sich abbrechen. Die Notizen bleiben erhalten. |
| F2 | Terminal mit J, Esc, beiden Pfeilen und Enter bedienen. Dann J und Enter wiederholen | Der erste Weg bestätigt N. Nur der zweite führt im Beispiel zur Übertragung. |
| F3, F21 | In UC3 „Nächste“ öffnen und zurückgehen. In UC8 den Agenten freigeben | Der Fokus erreicht Aktion, Frage und Ursprungszeile. Fehlt die Zeile im Filter, erreicht er die Überschrift. Ein Status hat seinen eigenen Platz vor der Navigation. |
| F4, F5 | In I1 mit Entwurf zum Haus und zurück. In I2 nachfragen, ohne eine Wahl zu treffen | Der Empfänger bleibt „Prüfer“. Eine Rückfrage lässt Wahl und Entscheidungsbedarf bestehen. |
| F6, F37 | In C5 zur Prüfung gehen, C7 bis unten lesen, Basiswechsel und fehlende Bestätigung simulieren | C5 öffnet „PR-Entwurf prüfen“. Ziel und Basis stehen an der eigentlichen Aktion in C7. Die Warnung springt in den sichtbaren Bereich. Titel und Beschreibung bleiben zum Prüfen erhalten. |
| F7, F20 | In B2 vor der Übergabe trennen und erneut verbinden | Ohne Verbindung ist der Start gesperrt. Die Bestätigung nennt den sofortigen Beginn im Beispiel. Arbeit wird bei einer Unterbrechung erst nach dem Abgleich fortgeschrieben. |
| F8, F9, F22 | Im belegten Ordner mit Datei starten, in F1 schreiben und beim Update eine Datei anhängen | Ein abgewiesener Start behält Text und Anhang. Bei eigenem Text verschwinden die Satzanfänge. Eine mögliche Löschung wird getrennt bestätigt. |
| F10, F11, F27, F35 | Fragen ohne Recht lesen, einen Befehl für die Session erlauben und nach dem Abzweigen das Startrecht entziehen | Drei Fragen bleiben lesbar. Die Ausnahme steht am Befehl. Das Ergebnis unterscheidet lokale Tests und CI. Ohne Startrecht bleibt der Zweig ein Entwurf. |
| F12, F13, F24, F36 | UC9 durchspielen. Auf einem zweiten Weg vor dem Senden Git abschalten | Erst die Nachricht umschalten, dann das öffentliche Ziel samt Text bestätigen. Die Aktion hat eine eigene Zeile. Nach dem Git-Wechsel bleibt die Nachricht lokal. |
| F15, F16, F30 | Leere Einträge verlassen. In der Planung einen Titel und ein Ticket wählen, zurückgehen und wieder öffnen | Keine leeren Doppelgänger. Der leere Bereich hat einen Einstieg. Der Plan behält Titel und Auswahl. |
| F17, F18, F23, F38 | Mit 100 % einsteigen, verkleinern, eine Auswahl prüfen, den Baum archivieren und zurückkehren | Bei kleinem Maßstab bleibt der gewählte Titel im Detail lesbar. Haken und Namen ergänzen die Farbe. „Chat öffnen“ und „PR öffnen“ nennen das Ziel. Archivierte Chats verschwinden aus der Auswahl. |
| F19, F28, F29 | Den einzelnen Favoriten ordnen, von #7 ins Haus gehen und die Rechte lesen | Unmögliche Richtungen sind gesperrt. Das Haus nennt Typ, Projekt und Nummer. Der lange Name des Rechts bekommt genug Platz. |
| F31, F32 | In I2 zwei Hinweise und eine Wahl kombinieren. In UC11 660 Zeichen eingeben | Navigation und Lesebereich bleiben erreichbar. Der Entwurf rollt im Feld. |
| F33, F34 | Die Standardschrift in Chromium auf 32 px verdoppeln | Der Rahmen gibt dem Inhalt Platz. Sechs Codefelder und die Reiter der PR-Ansicht passen auch bei 320 px. |
| F39, F40 | Feldkante nachrechnen und reduzierte Bewegung einschalten | Die Kante erreicht 3,68 zu 1 auf der erhöhten Fläche. Die Zeile, das Blatt und der Schreibbereich wechseln ohne zusätzliche Bewegung. |

### Zehn Gegenproben aus der zweiten Durchsicht

Die unabhängige Nachsicht fand fünf weitere Hürden in der Gestaltung und fünf im Verhalten. Sie beziehen sich auf die überarbeitete Prüfhilfe und die simulierten Abläufe. Der erste Bericht oben bleibt unverändert nachvollziehbar.

| Ablauf | Gegenprobe im überarbeiteten Stand |
| --- | --- |
| UC3 | „Ablehnen“ verbraucht die Frage. Die Prüfhilfe bietet die einmalige Freigabe mit einem frischen Beispiel an. |
| UC8 | Triage zuerst freigeben, danach den Prompt eintragen. Das Freigeben schließt Schritt 3 auch in dieser Reihenfolge ab. |
| UC11 | Das Update gleich am Anfang laden. Für den neuen Entwurf erscheint „Update erneut zeigen“. Erst der richtige Entwurf zählt. |
| Alle Wege | Nach der ersten Aufgabe steht die nächste im Fokus. Der Pfeil bei „1 bewerten“ verweist auf den zuletzt erreichten Schritt. |
| UC6 | Von der Karte über Pfad und Chat zurück zum Folge-PR. Die drei Rückwege sind jetzt eigene Prüfschritte. |
| Z1 bis Z3 | Mit einem Entwurf die jeweilige Direktansicht wählen und abbrechen. Text, Anhänge und Aufgabe bleiben erhalten. Ein tatsächlicher Zugriffsentzug löscht die Beispieldaten sofort. |
| C3 | Eine Antwort erst nach einem Verbindungsabriss zustellen und dazwischen weiteren Text senden. Nach Rückkehr kommt jede Antwort einmal, der Chat ist wieder frei. |
| I2 | Mit gewähltem Rabatt die Verbindung trennen. Die Auswahl bleibt stehen. Senden, Starten und Stoppen warten auf die Verbindung. |
| UC9 | Die Entscheidung lokal senden und anschließend einen anderen Text veröffentlichen. Die erste Nachricht bleibt lokal, das Prüfziel offen. |
| UC6 | Die Vorschau abbrechen und #44 öffnen. Dessen Basis ist ebenfalls #42. Nur der im Beispiel neu angelegte Entwurf zählt. |

**Ergänzung nach dem Codeabgleich.** Die Aufteilung von C8 folgt der Entscheidung für „Stand“, „Verlauf“ und „Umgebung“ am 27.12.2026 (260, 261). Ein verknüpfter PR steht unter „Stand“ und im Aktionsmenü. Die Gegenprobe wechselt den Reiter, öffnet den Beispielbericht und prüft beim nächsten Aufruf wieder „Stand“.

**Nach dem Codeabgleich.** Ohne Projekt führen alle drei Listen zurück zur Projektwahl (150). Der Titel hat keine Trennlinie (266). Der Test prüft die Ausrichtung der Zeichen am Eingabefeld (267), die Rückkehr aus einem abgeschlossenen PR mit Entwurf (270) und sechs Beispiele für den Kontextkreis samt zugänglichem Namen und Messwert unter „Stand“ (273). Auch nach einer fehlenden Bestätigung bleiben Titel und Beschreibung gesperrt. Der Rückweg führt zur Statusprüfung. Für 259 prüft der Test, ob die CSS-Regeln den Tastaturfokus erhalten und Berührungen keine Taste einfärben. Beim Griff des Menüs misst er dazu die tatsächliche Deckkraft. Die Reihenfolge der Leiste folgt dem Auftrag zu #386 (222). [Der gelesene Code weicht bei 271 ab](sitemap.md#abgleich-mit-dem-code).

**Korrekturen aus der Browserprüfung.** Auf der Karte fand axe eine Abweichung zwischen sichtbarer Beschriftung und vorgelesenem Namen. Solange der Text zu sehen ist, bilden Art, Titel und Status den Namen direkt aus der Beschriftung. Beim Herauszoomen behalten auch die reinen Zeichen diesen Namen. Oben filtert „Nur Pfad“, unten öffnet „Pfad lesen“ die Stationen. Eine langsame Bewegung darf keinen Chat öffnen. Im neuen Chat heißt die erste Ordnerwahl „Hauptordner“. In I2 bleibt „Entscheidung senden“ nach der Wahl erreichbar. In C3 prüft eine verzögerte Antwort, dass die eigene Nachricht zuerst ans Ende führt und die Lesestelle beim anschließenden Hochrollen erhalten bleibt (263).

### Erststart und gemeinsame Produktprüfung

**27.12.2026 · Nach der zweiten Durchsicht.** Zum ersten Mal lässt sich ein eigener Wunsch bis zum Folgeauftrag verfolgen. Für die [Produktprüfung](produktreview.md) haben wir die Perspektive gewechselt. Wer im Folgechat beginnt, soll die Idee, den geprüften Stand und das Ergebnis eines PR auch ohne Wissen aus der ersten Sitzung verstehen können. Das gilt ebenso für einen Agenten, der nur ausgewählte Angaben erhält.

Die 75 Aufgaben in UC1 bis UC12 bleiben erhalten. Der [Erststart](../../prototype/zielbild/check-start.mjs) ergänzt 20 Aufgaben. Die [Arbeit am PR](../../prototype/zielbild/check-studio.mjs) ergänzt weitere 20. Die Prüfhilfe zeigt zu jedem der 14 Wege eine Frage und eine Gegenprobe. „Beobachtung“ und „Vorschlag“ lassen sich für denselben Schritt getrennt aufschreiben. Der [Dokumentabgleich](../../prototype/zielbild/check-flow-docs.mjs) vergleicht alle Aufgaben mit Ziel und Ergebnis, die Prüffragen, die Namen und den Stand der Handyansichten. Für 32 Ansichten und neun Stationen am Rechner prüft er, ob jeweils alle fünf Zustandsangaben vorliegen. Die Prüfung ihrer Bedeutung bleibt redaktionelle Arbeit.

| Gegenprobe | Was im überarbeiteten Entwurf zu sehen ist |
| --- | --- |
| Ein Projekt anlegen, den ersten Chat vor dem Senden verlassen | Die Karte ist leer. Erst der eigene Wunsch erzeugt einen Knoten. Der Rückweg führt wieder zur Einstiegsfrage. |
| Im Studio eine Änderung verlangen und erneut prüfen | Das Gespräch bleibt dasselbe. Die Beobachtung gehört zum ersten Stand. Der nächste Stand braucht eine eigene Bestätigung. |
| Dem Autopiloten einen Test auftragen und anschließend beide PR-Ausgänge vergleichen | Der Auftrag bleibt nachlesbar. Der Merge nennt den Zielbranch. Auch jetzt ist kein Prüfergebnis erfunden. Ohne Merge bleibt im Beispiel die Umsetzung offen. |
| Für den Folgeauftrag nur eine Entscheidung übernehmen und die Quelle öffnen | B2 zeigt die konkrete Antwort. Beim Prüfziel führt der Weg zum richtigen Stand. Der Pfad zur Idee öffnet den ursprünglichen Beitrag. Fehlen die Rechte, zeigt der Folgechat die gesperrten Angaben nicht an. |
| Beim Zweig auf einen langen Satz mit einem mehrteiligen Emoji antworten | Die Markierung benennt die gewählte Antwort. Alle automatisch vergebenen Titel kürzen an einer Zeichengrenze. Der vollständige Text bleibt im Gespräch. |
| Einen Chat aus der Arbeitsliste entfernen | Der berechtigte Leser findet den Verlauf über die Karte. „Archiviert“ hat im dunklen Design 7,9 zu 1 Kontrast. Bei fehlendem Recht entfällt „Wiederherstellen“. |
| Dem Erststart die Verbindung nehmen, eine Veröffentlichung abschließen oder den Watcher sperren | In C3, I2 und E6 kann die letzte Aktion entfallen. Dort meldete axe einen Rollbereich ohne Tastaturzugang. Jetzt sind die Lesebereiche benannt und mit der Tastatur erreichbar. |

**Karte mit vielen Gesprächen.** Im [Prüfbeispiel](produktreview.md#was-sich-am-wert-des-produkts-prüfen-lässt) wirken beim Herauszoomen alle Sprechblasen gleich. Für archivierte und beendete Chats zeigen wir dort die Zeichen ihrer Statuswörter. Im Kopf eines einzelnen Baums mit Archiv stehen der Umfang und die Zahl der archivierten Chats. Der lesbare Pfad und die Vorschau bleiben bei jeder Vergrößerung zugänglich.

Die [Produktproben](../../prototype/zielbild/check-product.mjs) ergänzen die zwölf ursprünglichen Wege um Fehler bei Berechtigungen, falsche Projektbezüge und unterbrochene Veröffentlichungen. Die Änderungen an der Oberfläche verwenden die vorhandenen Bausteine. [Welche Komponenten wiederkehren](produktreview.md#welche-bausteine-reichen) lässt sich getrennt von den Ergebnissen der Bedienprüfung nachvollziehen.

**[Zehn weitere Gegenproben](produktreview.md#was-die-gegenprüfung-noch-aufgedeckt-hat).** Die unabhängige Nachprüfung fand unter anderem eine übernommene Session-Freigabe im neuen Zweig, eine unsichtbare Studio-Aufgabe und einen falschen Erfolg in UC5. Der Bericht enthält die Auslöser, die jeweiligen Korrekturen und die wiederholbaren Prüfwege.

### Arbeit am PR

**27.12.2026 · [Gegenproben zum Studio](produktreview.md#den-pr-als-arbeitsplatz-prüfen).** B8 und B9 ergänzen die Arbeit am Entwurf. Die zugehörigen Prüfungen gehen über die erste Abnahme hinaus.

- **Orientierung.** Der Einstieg am PR benennt die Fassung. Die feste Grundlage aus dem Ticket zeigt „Nur lesen“. Bei einem laufenden Auftrag führt „Zum Auftrag“ zur richtigen Session. In der Vorschau gehört der obere Pfeil zum PR oder Studio. Die untere Leiste bedient die ausprobierte Seite.
- **Kontrolle.** Der vollständige Agentenauftrag nennt auch einen zurückgenommenen Hinweis. Ein Versuchsaufbau in UC3 gilt zunächst nur am aktuellen Schritt. Ein neues Ticket wartet bis zur persönlichen Abnahme. Ein neuer Entwurf lässt die bereits geprüfte Grundlage des Auftrags bestehen.
- **Fehler und Rückkehr.** Nach einer weiteren Änderung waren angefangene Prüfnotizen und der Ticketentwurf schwer oder gar nicht wiederzufinden. Sie liegen jetzt bei ihrer Fassung. Eine angefangene Seitenänderung kann gezielt in ein leeres Formular übernommen werden. Bei einer verspäteten Lieferung nach Abschluss bleibt die letzte Fassung erhalten.
- **Lesbarkeit.** Impeccable meldete beim Zähler aus 277 eine Schrift von 11 px. UBadge verwendet jetzt 12 bis 16 px. Erst die Probe mit „99+“ und doppelter Standardschrift zeigte, dass das Plus das Zeichen verdecken konnte. Der [Browsertest](../../prototype/zielbild/check-current.mjs) misst die Breite und den Abstand zum Zeichen mit dem längsten Zähler. Der Name enthält die ungekürzte Dateizahl.

[Prüfung wiederholen](../../prototype/zielbild/README.md#prüfen) · [Jeden Ablauf einzeln durchgehen](user-flows.md) · [Quellen für die Gestaltung](recherche.md)

**Offen für die Abnahme.** Auf einem iPhone mit VoiceOver, Systemtastatur und Datei- bzw. Kameraauswahl testen. Die ersten Tipps bei n2 ohne Anleitung beobachten. Eine echte Person die Wirkung von „Für diese Session erlauben“ und „Öffentlich“ vor dem Tippen erklären lassen. Die Simulation bestätigt weder eine echte Veröffentlichung noch die Ausführung eines Befehls.

### Abschlussprüfung am 28.12.2026

Der vollständige Durchgang bei 320 und 390 px umfasste je 307 Messungen mit 5.532 Touch-Zielen. Die kürzeste Kante maß 44 px. Alle 14 Wege ließen sich in einem Tab durchspielen. Beim Durchgang durch das Studio blieben alle 32 bearbeiteten Seiten in der exportierten HTML-Datei erhalten.

Bei Standardschrift meldete axe in 92 Aufrufen keinen Verstoß. Der zusätzliche Durchgang mit doppelter Schrift zeigte bei beiden Breiten eine per Tastatur unerreichbare Terminalausgabe. Sie hat jetzt einen eigenen Fokus und den Namen „Terminalausgabe“. Die Nachprüfung mit axe und der Tastaturtest mit Pfeil nach rechts, Enter und Abbrechen bestanden auf beiden Breiten. Die Geräteprüfung bleibt offen.
