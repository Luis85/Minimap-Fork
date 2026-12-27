# Styleguide

**Entwurf vom 27.12.2026.** Projekte zuerst, die aktuelle Frage direkt in der Chatliste, kurze Wege im Detail. Das [Design-System](design-system.md) zeigt den Einsatz der Komponenten. Die [Entscheidungen](README.md#entscheidungen) nennen Datum und Tickets. Der [Clickdummy](../../prototype/zielbild/README.md) zeigt Schrift, Farben und Kontraste unter `#styleguide`.

## Rahmen

- **Erster Einstieg.** R0 zeigt „Am Rechner · Beispiel“, die aktuelle Nummer von drei und jeweils eine Hauptaktion. Dateinamen lassen sich aufklappen. Die Handy-Leiste beginnt erst im ersten Chat. Der erste Chat nennt das Projekt, zeigt die Frage in 24 px und bietet ein bearbeitbares Beispiel an. Erst beim Senden wird aus dem Entwurf ein Beitrag.
- **Kopf.** Im Haus heißt die Seite „Projekte“. Kopf und Inhalt haben denselben Hintergrund. Unter dem Titel steht keine Linie (266 vom 27.12.). Hinweise und Reiter behalten ihre eigene Abgrenzung. Im Projekt steht der Name kleiner vor dem Bereich, etwa „Shop › Chats“. Details haben einen Rückweg, den Titel und höchstens zwei Aktionen. Ein langer Titel darf umbrechen. Der Kopf hat einen eigenen Rollbereich, wenn er sonst mehr als ein Drittel des Bildschirms einnähme.
- **Inhalt.** Ein zusammenhängender Lesebereich rollt zwischen Kopf und Aktionen. Beim Zurückgehen bleibt die Stelle erhalten. Eine freie Fläche trennt Abschnitte. Eine feine Linie innerhalb der Liste verbindet zugehörige Zeilen.
- **Untere Leiste n2** (222 vom 26.12., 232 vom 27.12.). Haus, Chats, Backlog, Inbox, Einstellungen. Nur Zeichen und bei Bedarf Zahlen, ohne Trennlinie und ohne Kasten. Die aktive Kapsel wirkt durch ihre eigene Fläche. Jeder Reiter behält einen Namen für Screenreader und der aktive trägt `aria-current`. Im Hochformat sind die Ziele 48 px hoch. Die Leiste belegt 56 px zuzüglich des sicheren Gerätebereichs. Bei sehr wenig Höhe sind es 44 px. Im Kontrastmodus zeigt eine Kontur die aktive Kapsel. Entfällt ein Bereich, teilen sich die übrigen Ziele den Platz.
- **Unterbrechungen.** Getrennte Verbindung und verfügbare Aktualisierung stehen über dem Kopf. Der Hinweis ist schließbar. Bei wenig Höhe kann man die Hinweise innerhalb ihrer Fläche lesen. Der Inhalt bleibt erreichbar.

## Seiten

| Ort | Was ins Auge fällt | Was danach kommt |
| --- | --- | --- |
| H1 Projekte | Geöffnete Projekte mit gut lesbaren Namen. Am aktiven Projekt steht „zuletzt gewählt“. | „Weiter, wo du warst“ ist ein kurzer Link über der ersten Gruppe. Geschlossene Projekte folgen weiter unten. |
| C1 Chats | Die vollständige offene Frage steht direkt nach dem Titel, warm hinterlegt. | Statuswort, Zeit, Worktree und PR bleiben beim Chat. „Braucht dich“ filtert auf Wunsch. Der Status verschiebt die Zeile nie. |
| C2 Karte | Im ersten Projekt sind bis zu vier Stationen eines einzelnen Pfads nebeneinander sichtbar, etwa Idee, Studio, PR und Chat. Bei größeren Bäumen steht die Auswahl im Mittelpunkt. | Durchgezogene Linien zeigen die Herkunft. Gepunktete Linien zur Auswahl bedeuten weitere Quellen. Die Vorschau nennt den vollen Titel und bietet „Pfad lesen“. „Beendet“ und „archiviert“ behalten Ort, Umriss und lesbares Statuswort. Nur die gedämpfte Farbe zu ändern reicht nicht (248). |
| C3 Chat | Verlauf und anstehende Entscheidung. Sobald das Gespräch beginnt, stehen im Kopf ein Kreis für den belegten Kontext und „⋯“. | Der Kreis öffnet „Stand“ mit dem genauen Wert (273). „⋯“ öffnet die Aktionen unter „Mehr“, mit einem verknüpften PR an erster Stelle (260). |
| C3 Studio | „Studio · Stand 1“ benennt die Fassung. Prüfziel und ausprobierbare Handlung stehen vor der Bewertung. | Bestätigung nennt die prüfende Person und die Beobachtung. Bei „Nachbessern“ bleibt die bisherige Fassung lesbar. |
| C4 Folgeauftrag | „Was soll Minimap übernehmen?“ steht vor Modell und Arbeitsordner. | Jede Angabe hat einen eigenen Haken mit Beschriftung. Die Quellen lassen sich vor dem Senden nachlesen. |
| C6 Pfad | „Auf Karte zeigen“ steht oben neben der Zahl der Stationen und bei großer Schrift in einer eigenen Zeile. Lange Querverweise nutzen mehrere Zeilen. | Die zeitliche Herkunft bleibt von der aktuellen Git-Basis getrennt. |
| C8 Angaben | Unter „Stand“ sind Kontext und Kontingent ohne Rollen lesbar. Die Höhe bleibt beim Reiterwechsel gleich. | „Verlauf“ mit „Erstellt“, Aktivität und Verbrauch entfällt ohne Inhalt. „Umgebung“ nennt Modell, Projekt und Berechtigung (237, 242, 254, 255, 257, 261). |
| B1 Backlog | „Arbeitsstände“ steht zuerst. Name und Anzahl halten mehrere PRs zusammen. | Nummer oder „lokal“, Titel, Zeit, Stand und letzte Aktivität gehören zur einzelnen Zeile. Bei wenig Breite rückt die Zeit unter den Titel. |
| B8 Studio | Fassung und Stand bekommen eine gemeinsame Überschrift. | „Vorher“ und „Öffnen“ nennen jeweils die Nummer. Die Abnahme braucht eine Bestätigung. |
| B9 Clickdummy | Im schmalen Kopf bleiben Rückweg, Seitenkennung, Fassung und Seitenauswahl. | „Bearbeiten“ öffnet ein Blatt. Die Referenz trägt „Nur lesen“, das App-Beispiel „Beispiel“ und „Feedback“. Die innere Leiste gilt nur für die Vorschau. |
| B2 Pull Request | Die Übersicht beginnt mit dem nächsten Schritt oder dem Hindernis. | Die vier Bereiche stehen bei 320 px in zwei Reihen, bei 390 px in einer. Der gewählte Bereich hat eine eigene Fläche. Eine einzige Aktion am unteren Rand nutzt die volle Breite. |
| I1 und I2 Inbox | Die Frage führt zur Wahl und einer optionalen Notiz. | „Lokal“ ist die Vorgabe. Vor dem Veröffentlichen stehen genauer Text, Ziel und Leserkreis beieinander. |
| E1 Einstellungen | Projekt und Gerät stehen in getrennten Abschnitten. | Feedback zu Minimap ist auch im Chat unter „Mehr“ erreichbar. Die Prüfansicht zeigt, was öffentlich wird. |

**Kontext** (273 vom 27.12.). Der Kreis misst 20 px in einem Ziel von 44 × 44 px. Ein leerer Kreis steht für 0 %, ein gestrichelter für „nicht gemessen“. Ab 85 % kommt ein Punkt hinzu, ab 95 % ein Ausrufezeichen. Ein dünner Ring zeigt den zuletzt bekannten Stand. Der Name für Screenreader und der Text unter „Stand“ nennen auch Schätzung und Warnstufe, etwa „ca. 88 % belegt · wird voll“.

**Berührung** (259 vom 27.12.). Weder Berühren noch Darüberfahren färbt ein Element ein. Sichtbar bleiben das offene Menü oder Blatt am Auslöser, gewählte Reiter, Filter und Einträge sowie Sperren. Eine Aktion wechselt die Ansicht oder gibt unmittelbar Rückmeldung. Mit der Tastatur bleibt der Fokus sichtbar.

Beim Senden rollt der Chat direkt zur eigenen Nachricht. Solange man unten bleibt, folgt die Ansicht der Antwort. Wer oben liest, behält die Stelle, bis er selbst wieder sendet (263).

## Komponenten am unteren Rand

**Feld a** (134, 231 vom 27.12.). Eine feine Linie von 1 px in `#69788d` umfasst Text und Aktionen. Der Radius beträgt 26 px. Jedes Zeichen sitzt mittig mit höchstens 0,5 px Abweichung. Plus, „PR erstellen“ und Senden messen 20 px, das Quadrat zum Unterbrechen 14 px. Die beiden rechten Flächen bleiben auch bei mehrzeiligem Text auf einer Höhe (267 vom 27.12.). Die Linie erreicht auf dem Feld 3,68 zu 1 Kontrast. 16 px Abstand zum Rand in Ruhe werden beim Schreiben zu 8 px. Die Berechtigung bleibt beim Schreiben im Blick. Die Fokusmarkierung einer externen Tastatur ist sichtbar. Bei laufendem Auftrag und leerem Feld nimmt „Unterbrechen“ denselben Platz ein wie „Senden“. Die einzige Zusatzaktion daneben ist „PR erstellen“. Bei offenem PR oder ungeklärter Zuordnung bleibt sie ausgeblendet. Sie erscheint nur bei Änderungen am eigenen Branch (270, 277). Der Zähler über dem Zeichen verwendet UBadge wie in der Leiste. Er wächst von 12 bis 16 px und reicht bis „99+“. Vorleser hören die genaue Zahl. Die beiden Zeilen eines verknüpften Ziels stehen über dem Feld (269). Der Kopf hat ab zwei Chats Platz für ein Kartenzeichen mit gesprochenem Namen und Anzahl (274).

**Plus** (243). Das Menü öffnet über dem Plus mit „Einfügen“ und „Foto oder Datei“, jeweils als Zeile mit Zeichen und Wort. Der Verlauf bleibt am Platz. „Aus Minimap“ folgt in dieser Fassung später, nur für Claude, Codex und Ollama (246). [#372 enthält schon Stufe 1](sitemap.md#abgleich-mit-dem-code).

**Freigabe C** (235 vom 27.12.). Der Kasten ersetzt das Feld. Oben fragt Minimap in einem Satz um Erlaubnis. Der genaue Inhalt des Agenten steht darunter in einer eigenen dunklen Fläche. Befehl und Änderung bleiben vollständig lesbar. Bei langen Inhalten rollt dieser Teil. Jede Antwort steht offen in einer eigenen Zeile. „Einmal erlauben“ erhält die Akzentfarbe. „Alles erlauben“ bleibt zurückhaltend und erfordert eine Bestätigung. „Lauf anhalten“ steht am Ende. Eine gewöhnliche Rückfrage erlaubt dagegen auch eine eigene Antwort.

## Maße und Bewegung

| Maß | Verwendung |
| --- | --- |
| 4 / 8 / 12 / 16 / 20 px | Zeichen und Wort, benachbarte Aktionen, Innenrand, Seitenrand, Abschnittsabstand |
| mindestens 44 × 44 px | Jedes Ziel, auch bei kleineren Zeichen, Schaltern und Haken. Die Zielflächen überlappen sich nicht. |
| mindestens 44 × 52 px | Jedes der sechs Codefelder in Z1, auch bei 320 px Breite |
| 24 px, fett | Zugang und Titel der Bereiche |
| 18 px, fett | Projektnamen, Detailtitel und Abschnitte |
| 16 px | Native Felder und Eingabefeld, damit iOS beim Tippen den Maßstab hält |
| 15 px | Lesetext, Frage, Hauptaktionen |
| 14 px | Zeit, Hilfe und Nebenzeile |
| 12 px | Zähler, kurze Nebenaktionen und Zusatzangaben auf der Karte |

Inter mit Systemschrift als Ersatz, Festbreitenschrift für Befehle und Kennungen. Überschriften verteilen Wörter möglichst gleichmäßig auf die Zeilen. Absätze vermeiden einzelne Schlusswörter, soweit der Browser das unterstützt. Das angenommene mobile Zielbild weicht bei Inter, der Leseschrift von 15 px, den 18 px für die Titel und der 26-px-Kapsel des Eingabefelds vom Desktop-Raster ab. Die Schriftgrößen sind Ausgangswerte für 16 px Standardschrift. Lucide-Zeichen messen in Zeilen 16 px, an Knöpfen meist 20 px, in n2 22 px. Ein Zeichenknopf hat immer einen zugänglichen Namen. Oben und unten bleibt der von iOS gemeldete sichere Rand frei.

Beim Ordnen hebt sich die Zeile nach 450 ms ab. „Ordnen“ bietet dieselben Schritte ohne Ziehen (224). In der installierten iPhone-App führt ein klar waagerechter Wisch zurück oder vor (225). Ein Wisch nach rechts im offenen Blatt schließt nur das Blatt. Eingabe, Textauswahl und Ziehen behalten Vorrang. Auf Karte und Terminal gilt der Rand. Safari und Android behalten ihre eigenen Gesten. Bei reduzierter Bewegung entfällt der sichtbare Übergang.

## Bei wenig Platz

Bei Standardschrift bleibt die erste Frage in der kompakten Liste über dem leeren Eingabefeld lesbar. Mit doppelter Standardschrift rollen auf dem Handy auch Kopf und Aktionen mit dem Inhalt. Die Navigation bleibt erreichbar. Reiter dürfen untereinander stehen. Eine lange Berechtigung und ihr Wert passen in zwei Zeilen. Der Zugangscode hat weiterhin sechs gleich große Ziele. Ein langer Entwurf bekommt einen eigenen Rollbereich.

Das Auge folgt nach einem Wechsel der neuen Frage oder dem Titel. Nur bedienbare Elemente und Texteingaben tragen beim Navigieren mit der Tastatur einen sichtbaren Fokusring. Bei reduziertem Bewegungsumfang wechseln Auswahl und Text ohne Fahrt oder Größenanimation. [Begründung und Quellen](recherche.md).

**Vorschau.** Bei langen Nachrichten kürzt der Entwurf die automatisch vergebenen Titel mit „…“. Ein sichtbares Zeichen bleibt zusammen, auch wenn es aus mehreren Teilen besteht. Der vollständige Beitrag bleibt im Gespräch. Beim Abzweigen markieren wir die gewählte Antwort und zeigen ihren Anfang über dem Feld.

**Lesestelle.** „Pfad“ führt zur gewählten Quelle. Beim ursprünglichen Wunsch steht die erste Nachricht im Blick, bei einer Entscheidung die zugehörige Antwort. Zurück führt wieder zur Station. Der gewöhnliche Aufruf merkt sich die eigene Position separat. Auch ein langer, rein lesbarer Verlauf und ein gesperrtes Formular müssen mit der Tastatur erreichbar sein. Der Fokusrahmen liegt dann innen.

## Farben und Kontrast

Die Farben stammen aus [DESIGN.md](../../../../DESIGN.md). [Das Theme](../../prototype/zielbild/theme.mjs) verbindet die Rollen von Nuxt UI mit den [Farbwerten](../../prototype/zielbild/theme.css). Im dunklen Design gilt Stufe 400 der jeweiligen Reihe. Ein Stand besteht immer aus Wort und Zeichen. Die Farbe hilft zusätzlich.

| Rolle | Wert | Bedeutung |
| --- | --- | --- |
| primary | `#b7ceff` | Hauptaktion, Link oder Auswahl |
| warning | `#f0bf78` | braucht dich, öffentlich oder unklar |
| info | `#a2bfff` | läuft gerade |
| success | `#83d6af` | frei, erledigt oder erlaubt |
| error | `#ffa9ac` | Fehler oder folgenreiche Aktion |
| neutral | `#a4afbf` | Nebenzeile oder weitere Wahl |

Die Seite nutzt `#111419`, Karte und Code `#15191f`, Eingabefeld und Freigabe `#1a1f27`, die aktive Kapsel und eigene Nachrichten `#242c36`. Titel sind weiß. Text braucht mindestens 4,5 zu 1 Kontrast. Aus den Farbwerten am 27.12.2026 ergeben sich folgende Verhältnisse.

| Paar | Vordergrund auf Hintergrund | Kontrast |
| --- | --- | --- |
| Text auf der Seite | `#ebeff5` auf `#111419` | 16,0 zu 1 |
| Offene Frage | `#ffe2b8` auf `#251f18` | 13,1 zu 1 |
| Nebenzeile | `#a4afbf` auf `#1a1f27` | 7,5 zu 1 |
| „beendet“ und „archiviert“ auf der Karte | `#a4afbf` auf `#15191f` | 7,9 zu 1 |
| Gedimmter Text | `#8d98a9` auf `#1a1f27` | 5,7 zu 1 |
| Hauptaktion | `#17233a` auf `#b7ceff` | 9,9 zu 1 |
| Feldkante | `#69788d` auf `#1a1f27` | 3,7 zu 1 für den Umriss |

## Wörter und Rückmeldung

**Arbeit am PR · 27.12.2026, #386 und #394.** Die Aktion benennt ihr Ergebnis. „Änderung beauftragen“ öffnet die Session. „Fassung abnehmen“ verlangt Bestätigung. „App-Beispiel prüfen“ hat keine Wirkung auf die echte App. „Am Ticket festhalten“ sichert die Beobachtung nur in diesem Beispiel. Eine Freigabe, ein App-Test und der Ausgang des PR bleiben getrennt lesbar.

| Gegenstand | Wörter |
| --- | --- |
| Chat | braucht dich, läuft, frei, beendet. Ein archivierter Verlauf heißt „archiviert“. |
| Ticket | offen, in Arbeit, zur Prüfung, erledigt. Ein Merge ändert keinen Haken. |
| Pull Request | braucht dich, Autopilot arbeitet, zur Prüfung, offen, abgeschlossen. Bei bekanntem Ausgang „gemergt“ oder „geschlossen“. Der Pfad nennt ausdrücklich „Ohne Merge geschlossen“. |
| Prüfungen | Prüfungen grün, Prüfung rot, Prüfungen laufen, keine Prüfungen |
| Agent | freigegeben, nicht freigegeben |
| Watcher | aktiv, pausiert, gesperrt |
| Nachricht in der Inbox | Lokal, Ausstehend, Veröffentlicht |

Eine Zahl am Reiter zählt, was dich im aktiven Projekt braucht. Im Backlog zählt ein Arbeitsstand einmal. Fehlende Messwerte heißen „unbekannt“, beim Kontext „nicht gemessen“. Die [Wortliste](../../prototype/zielbild/parts/words.ts) und die Beispiele unter `#styleguide` zeigen die Zuordnung.

Sprich die Person mit „du“ an. Verwende kurze Sätze und benenne die Folge vor einer Aktion. „Draft-PR anlegen“ nennt das Ergebnis. „Unklar, ob es ankam“ lässt den Ausgang offen. Ein Hinweis nennt auch den Weg weiter, etwa „Erlaube am Rechner Freigaben und Terminaleingaben.“ Vor dem Neuladen erfährt die Person, was erhalten bleibt und was sie verlieren könnte.
