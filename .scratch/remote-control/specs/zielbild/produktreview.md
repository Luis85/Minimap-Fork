# Produktprüfung · Bleibt das Wissen brauchbar?

**27.12.2026 · Entwurf zu [#386](https://github.com/MichaelKayos/Minimap/pull/386)**

Wer das Projekt übernimmt, soll drei Dinge erklären können. **Was war die Idee? Welchen Stand haben wir tatsächlich geprüft? Was kam in den Zielbranch?** Wer danach einen Agenten beauftragt, entscheidet, welche dieser Aussagen der Agent bekommt.

Die [Impeccable-Prüfung](review.md) untersucht Bedienung und Technik. Hier geht es um die Arbeit, die nach dem Tippen weitergeht. Grundlage sind die [Projektkarte](projektkarte.md), die [Entscheidungen](README.md#entscheidungen), die [Quellen](recherche.md) und die durchgespielten Gegenproben. Das ist eine Produktprüfung am Entwurf. Es gab keine Nutzerstudie.

## Drei Stellen mit der größten Wirkung

1. **Eine Quelle muss erreichbar bleiben.** In C6 zeigte die letzte Station zwar auf den richtigen Chat. Nach dem Öffnen sah man aber das Ende des Gesprächs. Beim Archivieren konnte die Spur ganz verschwinden. Der Weg zur Quelle muss an der richtigen Nachricht oder am richtigen Prüfstand ankommen.
2. **Jede Aussage braucht ihren eigenen Beleg.** Ein Merge setzte im Beispiel alle Haken im Ticket. Bei einem neuen PR im anderen Projekt erschienen Änderungen und Kommentare zur Produktsuche. Das hätte ein Agent beim nächsten Auftrag als gesichertes Wissen lesen können.
3. **Eine Übergabe darf keine fremde Arbeit mitnehmen.** Entwürfe aus verschiedenen Einstiegen teilten sich ein Feld. Das Ziel beim Teilen wich vom Ziel des PR ab. Eine unterbrochene Veröffentlichung konnte ungeklärt bleiben. Vor dem Senden müssen Inhalt, Empfänger und Umfang nachvollziehbar sein. Danach braucht es einen eindeutigen Stand.

## Wer braucht welche Antwort?

| Perspektive | Aufgabe im Entwurf | Daran lässt sich der Nutzen beobachten |
| --- | --- | --- |
| Erstes Projekt | Einen Ordner wählen und den ersten Wunsch beschreiben | Die Person erkennt vorab die vorgesehenen Dateien und findet die eigene Nachricht in der Karte wieder. |
| Wiederkehrende Person | Unterwegs an einer offenen Frage weitermachen | Sie nennt das Projekt, liest die Frage in C1 und antwortet ohne Umweg. |
| Produktverantwortung | Einen Wunsch mit der Umsetzung abgleichen | Sie kann die erste Idee, ein präzisiertes Prüfziel und das tatsächliche Ergebnis unterscheiden. |
| Design und Studio | Einen Versuch verwerfen, den nächsten prüfen | Die Anmerkung zu Stand 1 erscheint in seiner Historie. Stand 2 beginnt ohne Bestätigung. |
| Entwicklung | In einem eigenen Arbeitsordner fortsetzen | Der erste Auftrag, der ausgewählte Kontext und der bestehende Arbeitsstand bleiben unterscheidbar. |
| Agent | Im Folgeauftrag mit so wenig Kontext wie nötig arbeiten | Der neue Chat weist jede übernommene Aussage mit Quelle aus. Abgewählte Inhalte fehlen. |
| Modellierung und ECS | Identität und Zustand auseinanderhalten | Speichern und Laden beziehen sich auf dieselbe Artikelkennung. Der neue Prüfstand hat einen eigenen Befund. |
| Team und Dokumentation | Eine Entscheidung später erklären | Umbenennen und Archivieren erhalten die zugängliche Herkunft. Das Team findet auch die zweite Quelle eines Konzepts. |
| Prüfung und Freigabe | „Test gewünscht“, „geprüft“ und „gemergt“ belegen | Der PR-Ausgang setzt kein Häkchen im Ticket. Eine Schließung ohne Merge bleibt ausdrücklich erkennbar. |
| Datenschutz und Betrieb | Mit gesperrtem Zugriff oder unterbrochener Verbindung arbeiten | Eine nicht verfügbare Quelle liefert keine Angaben. Aus einer erneuten Prüfung entsteht keine zweite Nachricht. |
| Betreuung von Agenten | Änderungen am Agenten und Auslöser prüfen | Ein neuer Treffer passt zum Ereignis und zum Projekt. Aktivieren zeigt vorher die Folgen und Rechte. |
| Barrierefreiheit | Einen Zusammenhang ohne Ziehen und Zoomen verstehen | Derselbe Pfad ist mit lesbaren Zeilen, Fokus und Statusworten erreichbar. |
| Support und Qualität | Ein Problem mit einem reproduzierbaren Weg melden | Feedback enthält nur den geprüften Text. Eine Prüfnotiz verweist auf Ablauf, Schritt und erwartetes Ergebnis. |

## Jeden Weg einmal anders gehen

Die Prüffrage steht im Clickdummy unter **Alle Schritte → Zusammenhang und Gegenprobe** und bei den exportierten Notizen. Die ersten Schritte ohne Tipp ausprobieren. Eine Person kann die Aufgabe erreichen und sich dabei über die Folgen irren. Deshalb die Antwort in eigenen Worten festhalten und erst dann den abgewandelten Weg ausprobieren.

| Weg | Prüffrage | Zweiter Durchgang |
| --- | --- | --- |
| Start | Welche Belege erklären, was aus der ersten Idee geworden ist? | Nach dem ersten Versuch das Ziel ändern. Stand 2 bestätigen und den PR ohne Merge schließen. Im Folgechat nur Prüfziel und Ausgang auswählen. Welche Beobachtung bleibt in Stand 1? |
| UC1 | Wie erkennst du, welches Gerät du mit dem Projekt verbindest? | Bei der Kennung einmal abbrechen. Erneut mit dem Beispielcode koppeln und prüfen, wann der erste Projektname erscheint. |
| UC2 | In welches Projekt führt dich „Weiter, wo du warst“? | „Website“ öffnen. Bei #7 erst „Änderungen“, dann „Diskussion“ ansehen. Aus dem Haus zurückkehren. Die Suche aus „Shop“ darf hier nicht auftauchen. |
| UC3 | Welchen Befehl erlaubst du und wie lange gilt das? | Im zweiten Durchgang „Für diese Session erlauben“ wählen. Vor und nach der Freigabe den Geltungsbereich in eigenen Worten erklären. |
| UC4 | Was übernimmt der neue Zweig aus dem bisherigen Gespräch? | Nach einem späteren Beitrag an einer früheren Antwort abzweigen. Im neuen Chat prüfen, welche Beiträge fehlen müssen. Über den Ursprung zurückgehen. |
| UC5 | Welche Quellen erklären den Auftrag und was wurde schon geprüft? | Die Reihenfolge der ausgewählten Chats umkehren. Ursprung und Querverweis vergleichen. Nach der Autopilot-Antwort die Prüfergebnisse getrennt lesen. |
| UC6 | Was ist der Ursprung des Folge-PR und worauf baut er gerade auf? | In der Vorschau die Basis ändern lassen. Erst die aktualisierte Basis prüfen. Anschließend den Weg zur ursprünglichen Idee nachlesen. |
| UC7 | Welche Arbeit bleibt ohne Git im Projekt erhalten? | Die Planung verlassen und dieselbe Auswahl erneut öffnen. Lokal übernehmen und nur ein Kriterium markieren. Ticketstatus und Fortschritt getrennt vergleichen. |
| UC8 | Welche Regel hat diesen Agenten mit welcher Aufgabe gestartet? | „Pull Request geöffnet“ mit „Prüfer“ wählen. Vor der Bestätigung trennen und zurückkehren. Im gestarteten Chat zur bestätigten Regel zurückgehen. |
| UC9 | Wer kann genau diese Nachricht lesen? | Zuerst privat nachfragen. Dann genau eine Antwort nach Vorschau teilen. Während des Sendens trennen. Nach der Rückkehr den Empfängerkreis jeder Nachricht prüfen. |
| UC10 | Welcher Text wird öffentlich und was bleibt beim Projekt? | Die Beschreibung leeren, zurückgehen, erneut prüfen. Während der Veröffentlichung zurückgehen. Den Status desselben Vorgangs abrufen. |
| UC11 | Was wartet noch auf Bestätigung und was darf nach einem Entzug nicht wiederkehren? | Getrennt schreiben, wieder verbinden und die Nachricht zählen. Dann Zugriff entziehen und neu koppeln. Entwurf und letzte Stelle prüfen. |
| UC12 | Welche der drei Arbeiten braucht jetzt deine Entscheidung? | In der gemeinsamen Gruppe #41, #42 und #43 vergleichen. Den unterschiedlichen Stand und die jüngste Aktivität erklären. Aus jedem Detail zurückkehren. |
| Studio | Welche Fassung wird umgesetzt und wie kommst du zur Rückmeldung zurück? | Eine Seite bearbeiten, die geprüfte Fassung abnehmen und das Umsetzungsticket anlegen. Eine Rückmeldung zur App aufgreifen. Eine zweite Seite ändern. Vom ersten Ticket zur unveränderten Grundlage zurückfinden. |

## Was sich im Prototyp geändert hat

Verglichen mit dem [Stand vor der Produktprüfung](https://github.com/Luis85/Minimap-Fork/tree/33b88eeedd0c5c3e319a2e75345682d9e3c6d9c7/.scratch/remote-control/prototype/zielbild). Zuerst wurden falsche Zuordnungen und doppelte Aktionen geprüft, dann die Lesbarkeit und die Wiederverwendung. Die Beispiele enthalten ausschließlich erfundene Daten.

| Stelle | Beobachtung beim Durchgehen | Änderung und Prüfung |
| --- | --- | --- |
| R0 → C3 | Auf einem kleinen Bildschirm musste man für den alternativen Einstieg rollen. | Kürzere Zeitleiste mit den drei Aufgaben. Beide Einstiege sind bei 320 × 568 px mit Standardschrift sofort erreichbar. Beim Schreiben weicht die Vorlage der Frage und dem eigenen Text. |
| C6 → C3 | „Erste Idee“ öffnete das Ende des richtigen Chats. | Die Nachricht, der Prüfstand oder die Entscheidung erhält den Fokus. Der gewöhnliche Aufruf merkt sich seine eigene Position. [Erststart prüfen](../../prototype/zielbild/check-start.mjs). |
| Studio → B2 → B6 | Aus „Ja, als Test aufnehmen“ wurde ohne Ergebnis eine grüne Prüfung. Ein Merge setzte Haken im Ticket. | Entscheidung im PR und im Ticket festhalten. „Noch keine Prüfergebnisse“ bleibt sichtbar, bis ein Ergebnis vorliegt. Eine menschliche Abnahme bleibt eigenständig. |
| B2 → R7 | Ein nummerierter PR ließ sich am Handy lokal abschließen. Das sah wie eine endgültige Entscheidung aus. | Nur die Prüfhilfe spielt die Meldung vom Rechner ein. Bei #43 steht danach „In feature/index gemergt“. #42 lässt sich ohne Merge schließen. „Lokal abschließen“ bleibt lokalen Einträgen vorbehalten. |
| B2 → B6 | Bei „Website“ #7 standen Dateien und ein Kommentar zur Suche aus „Shop“. Im Ordner ohne Git führte ein Ticket zu #41. | Keine erfundenen Änderungen oder Beiträge bei fehlender Quelle. Bei #41 bleiben die passenden Beispiele. Fehlt Git, entfällt der Link. #44 nennt den Blocker #42 vor der Übergabe. |
| C3 → C4 | „Nur Notiz zur Prüfung“ aus „Lager abgleichen“ erschien beim freien Chatstart. Die Auswahl zeigte nur die Namen der Felder. | Entwürfe nach Projekt und Einstieg trennen. Auszüge, Dateien und Aufwand vor der Übergabe prüfen. Im neuen Chat lassen sich die übernommenen Inhalte nachlesen. |
| C8 → C1 → C2 | Ein Chat verschwand mitsamt seiner Herkunft. Eine weitere Bestätigung hätte laufende Zweige aus der Arbeitsliste entfernt. | Laufende Aufträge und offene Fragen schützen. Liste und Zähler aufräumen. Im zugänglichen Baum bleiben Verlauf und Verbindungen erhalten. Die alte Auswahl schließt ihn aus. Zurückholen braucht das Recht aus 248. |
| C7 und I3 | Im Erststart nannte die Vorschau zum Teilen „beispiel/anfang“. Der PR gehörte zur Leseliste. | Beide Ziele leiten sich aus demselben Projekt ab. In I2 blieb auch vor der Änderung die einzelne Veröffentlichung nach einer Unterbrechung erhalten. Eine Gegenprobe schützt dieses Verhalten. |
| E6 → C3 | Die Regel ließ sich getrennt aktivieren. Auch beim Prüfen eines neuen PR erschien eine Frage zu Gutscheinen. | Getrennt bleiben die Angaben lesbar. Fehlende Angaben führen zum betroffenen Feld. Ereignis, Agent und bestätigter Auftrag bestimmen den Treffer. Der gestartete Chat verweist auf die Regel. |
| F1 → F2 | Bei schnellem Zurückgehen stand erneut „Veröffentlichen“ bereit. Der Ausgang des ersten Versuchs war unbekannt. | Bis zur Rückmeldung lässt sich nur der Status des gesperrten Entwurfs prüfen. Die geleerte Beschreibung bleibt leer. Im Beispiel erhält man genau eine Issue-Nummer. |
| C3, I2 und E6 | Nach dem Ausblenden der letzten Aktion konnte eine reine Textfläche den Tastaturfokus verlieren. | Der Lesebereich ist beschriftet und fokussierbar. Der Rahmen liegt innen. Zu den Gegenproben gehören die erste Idee ohne Verbindung, eine veröffentlichte Nachricht und eine gesperrte Regel. |

Die [Produktproben](../../prototype/zielbild/check-product.mjs) und die [weiteren Zustandsprüfungen](../../prototype/zielbild/check-states.mjs) testen Berechtigungen, Wechsel des Projekts, Abbruch, Rückweg und Wiederholung anhand der sichtbaren Oberfläche. Der [Abgleich der Anleitung](../../prototype/zielbild/check-flow-docs.mjs) vergleicht auch die 14 Prüffragen mit dem Text in diesem Dokument.

## Was die Gegenprüfung noch aufgedeckt hat

**27.12.2026 · Zehn Befunde am [zweiten Entwurf](https://github.com/Luis85/Minimap-Fork/tree/b9d39cbe40374584a7b31c2112d611c495239660/.scratch/remote-control/prototype/zielbild).** Zwei unabhängige Durchsichten aus Gestaltung und Technik. Alle zehn ließen sich in Chromium nachstellen. Sechs Befunde hatten hohe Priorität. Dazu gehören die ersten fünf und der fälschlich erreichte Schritt in UC5. Die vier weiteren betrafen die Verständlichkeit der Rückmeldung und den Zugang zu den Aktionen. Die Zahlen ergänzen die [erste Prüfung](review.md). Sie gehen nicht erneut in deren Bewertung ein.

### Rechte, Herkunft und Zugang

1. **C3 · Freigabe und neuer Zweig.** „Alles erlauben“ oder eine Ausnahme galt unbemerkt auch im Zweig. Bereits vor dem Senden gilt dort „Erst fragen“. „Nur lesen“ bleibt erhalten. Der Rückweg zeigt die ursprüngliche Freigabe.
2. **C2 und C6 · Fehlende Zwischenstation.** Ohne Git lagen die erste Idee und der Folgechat übereinander. Im Pfad wirkten die Nachbarn des PR direkt verbunden. Die Karte ordnet die erreichbaren Stationen neu. Der Pfad benennt die Lücke, bis der PR wieder erreichbar ist.
3. **C1 und H1 · Offene Prüfung.** Im Prüfchat stand „frei“, obwohl eine Person noch entscheiden musste. Jetzt zählt der Chat unter „Braucht dich“. Die Frage nennt den Stand und öffnet die Prüfung auch nach einer Überarbeitung direkt.
4. **C2 · Wechsel des Projekts.** „Startseite kürzen“ ließ sich nach dem Archivieren und einem Besuch in „Shop“ nicht mehr öffnen. „Website“ kennt jetzt seinen zuletzt geöffneten Baum. Auch nach einem neuen Chat führt der Baumpfeil zum hier archivierten Gespräch zurück. In „Shop“ bleibt es unsichtbar. Ein Entzug der Projektfreigabe löscht den Verweis.
5. **B2 → C3 · Bereich abgeschaltet.** Der Rückweg aus dem Chat endete an einem nicht erreichbaren PR. Leiste, Verlauf und direkter Einstieg prüfen dieselben Voraussetzungen. Ohne Backlog führt der Weg zur Chatliste.

### Aussagekraft und Bedienung

6. **I2 · Verbindung verloren.** Die Antwort des Agenten erschien, während die Nachricht auf den Versand wartete. „Ausstehend“ bleibt bis zum Abgleich stehen. Nach der Rückkehr erscheint eine einzige Antwort.
7. **UC5 · Falscher Fortschritt.** Ein einzelnes Gespräch reichte für die Aufgabe mit zwei Quellen. Der Prüfweg verlangt jetzt beide und die passende Antwort. Eine andere Wahl bleibt nutzbar und lässt sich gezielt wiederholen.
8. **C5 und Studio · Eigene Idee.** Die eigene Idee versprach dieselbe interaktive Prüfung wie die Leseliste. Die Feldhilfe nennt bereits vor der Übergabe die externe Prüfung. Der Prüfchat nimmt die Beobachtung auf.
9. **Studio, B2, B6 und C6 · Übergabe.** „Von dir bestätigt“ schrieb die Entscheidung auch der später lesenden Person zu. Wo eine Person nicht verlässlich bekannt ist, nennen die Ansichten nur Stand, Frage und Antwort.
10. **C2 · Große Schrift.** Bei 320 px und doppelter Standardschrift verdeckte der verschiebbare Ausschnitt den Weg zum Verlauf. Die vorhandenen Aktionen stehen jetzt gemeinsam im `ScreenDock`. Die erste Aktion und „Pfad lesen“ bleiben über der Leiste erreichbar.

**So lässt es sich nachprüfen.** Die [Produktproben](../../prototype/zielbild/check-product.mjs) öffnen Zweig, Archiv und Inbox und wechseln Projekt und Berechtigungen. Der [Erststart](../../prototype/zielbild/check-start.mjs) vergleicht zwei Ziele, zwei Prüfstände und beide PR-Ausgänge. Der [Test der Prüfhilfe](../../prototype/zielbild/check-review.mjs) wählt in UC5 absichtlich den anderen Weg.

## Den PR als Arbeitsplatz prüfen

**27.12.2026 · [Studio am PR](studio-am-pr.md).** Die wichtigste Gegenprobe besteht aus zwei gleichzeitigen Aufgaben. Die erste Person prüft die abgenommene Fassung der Chatliste. Eine andere ändert inzwischen den Einstieg ins Haus. Beim erneuten Öffnen muss die erste Person sagen können, welche Fassung sie geprüft hat und wohin ihr nächster Auftrag geht. Der [Browser-Test](../../prototype/zielbild/check-studio.mjs) stellt diese Abfolge in einem Tab nach.

| Blickwinkel | Was leicht schiefgeht | Gegenprobe nach der Änderung |
| --- | --- | --- |
| Produkt und Planung | Die neueste Fassung erscheint ungefragt im laufenden Ticket. | Ein Ticket zu Fassung 3 beginnen, Fassung 4 erstellen und die Planung über „Fassungen“ wieder öffnen. Titel und Prüfziel bleiben bei 3. |
| Design und Forschung | Der zweite Schritt verändert alle Vorkommen derselben Seite. | In UC3 nach der ersten Freigabe den Weg zur nächsten Frage erklären. Der Hinweis erscheint nur bei Schritt 2. |
| Agent und Entwicklung | Das Leeren eines Felds ist im Auftrag unsichtbar. | Einen Hinweis entfernen. „Auftrag ansehen“, Fassung, Änderungsvergleich und Prüfziel benennen „Ohne Hinweis“. |
| Redaktion und Dokumentation | Ein unfertiger Kommentar wirkt wie eine Freigabe. | Die Prüfnotiz ohne Entscheidung stehen lassen. Die nächste Fassung beginnt ohne Urteil. Unter „Fassungen“ bleibt der alte Text lesbar. |
| Support und Qualität | Eine Beobachtung gilt versehentlich als bestandener Test. | App-Beispiel am Ticket öffnen und Feedback festhalten. Das Kriterium bleibt offen. Beim Folgeauftrag stehen die damalige Seite und Breite dabei. |
| Zusammenarbeit und ECS | Eine spätere Antwort verschluckt die eigene Eingabe. | Während der Lieferung an derselben Stelle weiterschreiben. Den alten Entwurf am neuen Stand ausdrücklich übernehmen. Bereits ausgefüllte Felder bleiben geschützt. |
| Betrieb und Rechte | Die jüngste Session verdeckt die ursprüngliche Frage. | Am bestehenden PR #41 einen Entwurf ergänzen. Die Übergabe an den Autopiloten führt zur offenen Freigabe. Beim Schließen erhält eine verspätete Lieferung keine neue Fassung. |
| Datenschutz und Übergabe | Die gesicherte HTML-Datei enthält Notizen oder private Probeeingaben. | Einen Entwurf mit einer internen Beobachtung sichern. Die neuen sichtbaren Texte mit der erneut geöffneten Datei vergleichen. Die Notiz und die im Beispiel getippten Nachrichten fehlen. |

## Welche Bausteine reichen?

Die folgende Zählung beschreibt den Vergleich vor und nach der ersten Produktprüfung. Die Erweiterungen für die Sitzungswahl und das Studio kamen danach hinzu.

Das [Design-System](design-system.md#was-aus-dem-bestand-kommt) unterscheidet die vorhandenen Handykomponenten, Nuxt UI und die begründeten Ausnahmen. Gezählt sind die öffnenden Tags im Quelltext von `Phone.vue` sowie unter `parts/` und `views/`, inklusive bedingter Alternativen. Die Prüfhilfe, ihre Werkbank und die beiden Musterseiten zählen hier nicht. Die Zahlen sagen, wo dieselbe Lösung wiederkehrt. Sie messen keine Bedienqualität.

| Baustein | Vorher | Nachher | Beispiel |
| --- | ---: | ---: | --- |
| Vue-Dateien im betrachteten Bereich | 45 | 45 | Die Durchsicht erforderte keine weitere Komponente. |
| Unterschiedliche Nuxt-UI-Komponenten | 16 | 16 | UTimeline übernimmt auch die Einrichtung. |
| `ScreenDock` aus #386 | 1 | 14 | Bestätigungen, PR-Übersicht, Karte, Archiv, Agent, Watcher und Feedback verwenden denselben Rand. |
| `RowButton` | 27 | 30 | Letzte Stelle, Zweig und Station im Pfad. |
| UButton | 169 | 174 | Navigation, Übernahmen und Aktionen. |
| Direkt geschriebene `button`-Elemente | 11 | 6 | Sie bleiben in Zeile, Leiste, Anhangmenü und verschiebbarer Karte. |

**Mit Sitzungswahl und Studio.** Jetzt sind es 54 Vue-Dateien und weiterhin 16 Nuxt-UI-Komponenten. Die neue Oberfläche setzt vorhandene Bausteine zusammen. Es gibt 15 Verwendungen von `ScreenDock`, 47 von `RowButton`, 46 von `NativeField`, 17 von `BottomSheet` und 227 von UButton. Die Zahl der direkt geschriebenen Knöpfe bleibt bei sechs. B9 spielt denselben Clickdummy mit eigenen Beispieldaten. Die vier Artefakte greifen auf die vorhandenen Listen, die Vorlage und die Musterseiten zu.

**Stilvergleich.** Die Regeln für das ältere Eingabefeld und seine Slots stehen jetzt in [message-box.css](../../prototype/zielbild/parts/message-box.css), direkt beim Baustein. Die Handykomponenten selbst bleiben unverändert. Vorher und nachher wurden in Chromium die berechneten Stile von 2.684 Elementen in 37 Vergleichen geprüft. Bei 320, 390, 1.030 und 1.280 px gab es keine Abweichungen. Bei 320 px war auch doppelte Standardschrift dabei. Die Prüfleiste blendet einen Teil der Aufgabe nur bei Platzmangel visuell aus. Die Statusansage des Eingabefelds bleibt dauerhaft für Vorleser erhalten. Die beiden Regeln haben deshalb unterschiedliche Einsatzorte.

Die nächste neue Oberfläche sollte zuerst die vorhandene Seite mit anderen Beispieldaten zeigen. Reicht eine Zeile, eine andere Beschriftung oder ein eigener Leerzustand, bleibt die Bedienung dieselbe. Das hilft beim Wechsel vom Rechner aufs Handy.

## Was sich am Wert des Produkts prüfen lässt

Der erste Erfolg ist ein eigener, wiederauffindbarer Gedanke mit einem überprüfbaren Ziel. Für die spätere Zusammenarbeit zählt, ob jemand anderes die Entscheidung erklären und einen passenden Folgeauftrag erteilen kann. Diese drei Versuche lassen sich am eigenen Gerät durchführen.

1. **Einstieg ohne Einweisung.** Den ersten Wunsch frei formulieren. Beobachten, ob die Person weiß, was im Ordner angelegt werden soll und ob sie das Prüfziel in eigenen Worten ändern kann. Ein bloßer Klick auf die Vorlage reicht als Nachweis nicht aus.
2. **Übernahme durch eine zweite Person.** Am Folgechat beginnen. Die zweite Person sucht die ursprüngliche Idee, den bestätigten Stand und den PR-Ausgang. Die Stelle notieren, an der sie raten oder nachfragen muss. Danach denselben Versuch mit einem geschlossenen PR ohne Merge machen.
3. **Aufwand für den nächsten Auftrag.** Vor dem Senden jede ausgewählte Aussage begründen. Dann eine weglassen. Festhalten, welche Rückfrage nötig wird und ob private oder überholte Angaben mitgehen würden. Der Clickdummy misst keine Modellkosten und trifft keine Aussage über die Qualität eines echten Agenten.

**Großer Baum (248).** [Das Beispiel mit 100 Chats](../../prototype/zielbild/README.md#gegenproben-im-selben-entwurf) enthält einen Auftrag, neun Bereiche und je zehn Prüfungen. Bei acht Bereichen sind der Chat selbst und je neun Prüfungen archiviert. So liegt „Navigation“ zwischen dem ersten Auftrag und einem weiterhin aktiven Zweig. Beim Wiederherstellen muss die Liste wachsen, während die Karte ihre Verbindungen behält.

**Zweite Probe mit einem breiten Baum.** In Chromium im Projekt „Website“ aus „Startseite kürzen“ 99 Zweige über „Abzweigen“ anlegen und die ersten 80 archivieren. Der Baum hatte bei 320 und 390 px 100 Gespräche und 99 Verbindungen. PR #7 stand in diesem Versuch separat. Tastaturauswahl, langsames Ziehen, „Nur Pfad“, Lesen und Wiederherstellen funktionierten. Beim kleinsten Maßstab blieben die Ziele rund 66 × 46,6 px groß. Nach der Wiederherstellung zählte der Baum 79 archivierte Chats und weiterhin 99 Verbindungen. Nach dem Wechsel in „Shop“ war keine der Notizen sichtbar.

**Noch zu erproben.** Die echte Einrichtung muss vorhandene Projekte und wechselnde Rechte schützen. Das ECS muss Identitäten beim Speichern und Laden behalten. Ein neuer Prüfstand muss eine nachvollziehbare Fassung haben. Bei konkurrierenden Änderungen müssen Rechner und Handy dieselbe Bestätigung genau einmal verarbeiten. Für 248 bleiben ein Neustart, ein entfernter Worktree und der große Baum mit 100 Gesprächen, davon 80 archiviert, am iPhone zu prüfen. Kontrast im hellen Design und Bedienung mit VoiceOver gehören zur Geräteprüfung.

## Im Team durchgehen

Öffnet einen Weg im [Clickdummy](../../prototype/zielbild/README.md#schritt-für-schritt-prüfen). Eine Person bedient das Handy, die andere beobachtet. Erst die Aufgabe lesen und die erwartete Folge aussprechen. Nach der Aktion zeigt die Hilfe automatisch die nächste Aufgabe. Mit „Bewerten“ zum vorigen Ergebnis gehen. Wer stecken bleibt, kann die aktuelle Aufgabe direkt bewerten.

**Beispiel für Schritt 20 im Erststart**

- **Beobachtung** · „Ich sehe den richtigen Titel. Auf dem Bildschirm steht nur die letzte Antwort.“
- **Vorschlag** · „Öffne den Pfad an der Nachricht, mit der die Idee begann.“
- **Gegenprobe** · Im ersten Chat noch mehrere Beiträge schreiben. Über den Pfad erneut zur Idee gehen. Jetzt muss die erste Nachricht sichtbar sein. Beim gewöhnlichen Zurückgehen bleibt die Lesestelle erhalten.

Für die nächste Runde die Änderungswünsche exportieren und genau die betroffene Stelle mit einer anderen Eingabe prüfen. Eine automatisch erreichte Aufgabe sagt nichts darüber aus, ob der Weg verständlich war.
