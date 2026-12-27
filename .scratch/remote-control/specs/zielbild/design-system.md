# Design-System

**Stand 27.12.2026 · Tickets 132 und 137.** Die 32 Ansichten verwenden Vue, Nuxt UI, Tailwind und Lucide. Zuerst eine Komponente von Nuxt UI wählen, dann ihr Theme anpassen. Eigene Elemente sind unten mit ihrem Grund festgehalten. Der [Clickdummy](../../prototype/zielbild/README.md) zeigt sie unter `#design-system`. Die [Gestaltung](styleguide.md) und die [Regeln für jede Ansicht](informationsarchitektur.md#einstieg-und-rückkehr-für-alle-32-ansichten) gehören dazu.

## Rahmen

| Teil | Aufbau | Verhalten |
| --- | --- | --- |
| `ScreenTop` | Überschrift, optional Projekt, UButton | H1 heißt „Projekte“. Der Kopf hat keine Abschlusslinie (266). C1, B1 und I1 zeigen das Projekt vor dem Bereich. Ein Detail bietet „Zurück“ und höchstens zwei Aktionen. |
| `ScreenBody` | Rollbereich für den Inhalt | Listen merken sich ihre Stelle je Projekt und Ansicht. Ein Gespräch beginnt beim ersten Öffnen am Ende. Die eigene Nachricht bringt den Chat ans Ende. Beim Lesen weiter oben bleibt die Stelle erhalten (263). |
| `TabBar` | Navigation mit UIcon, UBadge und benannten Knöpfen | n2 zeigt Haus, Chats, Backlog, Inbox, Einstellungen als Zeichen. Keine Linie, kein Kasten. Nur der aktive Reiter hat eine ruhige Kapsel. Ein Tipp öffnet die Liste des zuletzt benutzten Projekts. Ist es nicht verfügbar, erklärt H1 die Wahl. E1 bleibt erreichbar (150). B1 startet mit „Arbeitsstände“ (222, 232). |
| `GroupTitle` und `StateWord` | Überschrift, UBadge oder UIcon mit Wort | Das Wort folgt [der Liste der Stände](../../prototype/zielbild/parts/words.ts). Nur die Zahl am Reiter zählt, was dich im aktiven Projekt braucht. Bei Arbeitsständen zählt die Gruppe einmal. |
| Hinweise | UAlert über dem Kopf oder neben der betroffenen Stelle | Verbindung und Update lassen sich schließen. Vor dem Neuladen warnt die Seite bei Anhängen. Bei Entzug ersetzt Z3 die ganze Ansicht einschließlich der Navigation. |

Eine Detailseite behält den Reiter, über den sie betreten wurde. Wird ein Bereich abgeschaltet, fallen seine Ansichten aus beiden Richtungen des Verlaufs. Ein offener Chat bleibt erreichbar. Der Rückweg führt dann zur Chatliste. Eine Prüfansicht nennt vor der Aktion Ziel, Leserkreis, Inhalt und gegebenenfalls Basis. Das gilt für C7, I2 und F2. Schließen und Abbrechen führen zur Quelle. Bei unklarem Ausgang prüft die Seite den Stand vor einem weiteren Versuch.

**Berührung.** Nur offene Menüs und Blätter, ausgewählte Reiter, Filter und Einträge sowie Sperren werden hervorgehoben (259). Auch die Bausteine von Nuxt UI und das ältere Eingabefeld bleiben beim Darüberfahren und Drücken ruhig. Der Prototyp entfernt diese Regeln beim Bauen und beim lokalen Start.

**Fokus und Rückmeldung.** Nach der Antwort führt der Fokus zur nächsten offenen Frage oder zum letzten Ergebnis. Beim Rückweg wartet er an der vorherigen Zeile. Ist sie aus dem Filter gefallen, übernimmt die Überschrift. Eine Änderung am öffentlichen Ziel oder eine ausgebliebene Bestätigung bekommt den Fokus im sichtbaren Teil des Formulars. Kurzmeldungen belegen eine eigene Zeile zwischen Inhalt und Navigation. Sie liegen nie auf einem Knopf.

## Was aus dem Bestand kommt

**27.12.2026 · 132, 137, 248.** Im [Stand von #386](https://github.com/MichaelKayos/Minimap/tree/223eac8ce77f154088ffb0023537ff58611b4d38/src/renderer/src/phone) nachsehen, ob der betreffende Baustein die Aufgabe schon löst. Bei einem neuen Zustand zuerst Text, Daten und vorhandene Slots prüfen. Ein anderer Inhalt allein braucht keine zweite Komponente.

| Aufgabe | Bereits vorhanden | Verwendung im Clickdummy |
| --- | --- | --- |
| Schreiben und Handlungen am unteren Rand | [`PhoneComposer`](../../../../src/renderer/src/phone/components/composer/PhoneComposer.vue), [`ScreenDock`](../../../../src/renderer/src/phone/components/frame/ScreenDock.vue) | Direkte Importe. `MessageBox` bindet das Feld ein. Die [gemeinsamen Stile](../../prototype/zielbild/parts/message-box.css) gelten unter dem Rand des Felds. Auch Bestätigungen, der Lesezugriff und die Aktionen von C2, B2, E3, E6 und F2 benutzen denselben unteren Rand. Ein einzelner Knopf füllt die Zeile. |
| Bilder, Kopieren und Schutz vor einem zweiten Tipp | [`useImages`](../../../../src/renderer/src/phone/composables/use-images.ts), [`copyText`](../../../../src/renderer/src/phone/clipboard.ts), [`useTapGuard`](../../../../src/renderer/src/phone/composables/use-tap-guard.ts) | Jeweils die Funktion aus dem Basisbranch aufrufen. Das gilt auch für das Kopieren der Prüfauswertung. |
| Einstieg, Rückkehr und Herkunft | `RowButton`, `StateWord`, UTimeline | „Weiter, wo du warst“, die Zweige im Chat und die Stationen in C6 verwenden dieselbe Zeile. Nummer, Zustand und Zusatz gehören zur Zeile. Die Einrichtung und C6 verwenden dieselbe Zeitleiste. |
| Öffentliche Angaben und fehlende Daten | `dl` mit gemeinsamem Stil, UEmpty und UAlert | C7, B2, I3 und F2 ordnen Begriff und Wert gleich an. Liegt keine Dateivorschau vor, sagt B2 das ausdrücklich. Bei einer offenen Statusabfrage bleibt der Text lesbar. |
| Bestätigung und Entscheidung | `BottomSheet`, UButton, UCheckbox und `NativeField` | Beim Fortsetzen steht unter jeder Wahl der tatsächlich übergebene Text. Die Quelle lässt sich aus dem Folgeauftrag wieder öffnen. Die Rückmeldung vom Rechner liegt außerhalb der Produktoberfläche. |

**Rahmen des Prototyps.** `ScreenTop` setzt Projekt, Titel, Status und bis zu zwei Ziele ohne Trennlinie zusammen. `ScreenBody` trennt Lesestellen nach Projekt, Ansicht, Quelle und Reiter. Beide gehören zur Simulation. Die [Produktprüfung](produktreview.md) nennt die verbleibenden Unterschiede. Der [Abgleich mit #372](sitemap.md#abgleich-mit-dem-code) liefert Belege für den Stand der Umsetzung.

## Begründete Ausnahmen von Nuxt UI

Diese Elemente bleiben eigenständig (137). Sie beziehen ihre Farben, Schrift und Abstände aus demselben Theme wie die Standardkomponenten. Sie liegen im [Ordner der Bausteine](../../prototype/zielbild/parts/).

| Eigenes Element | Warum es eigen bleibt | Woran man es prüft |
| --- | --- | --- |
| Blatt · `BottomSheet` | Ein nativer Dialog hält den Fokus im Blatt und den Hintergrund inaktiv. Die App muss Rückweg, sicheren unteren Rand und den eigenen Rollbereich gemeinsam steuern. | „Mehr“ in C8, Enter am Terminal und Veröffentlichung in I2. Höhe bis 88 % des sichtbaren Fensters. Schließen, Esc oder ein Tipp daneben führen zurück. Nie ein zweites Blatt darüber. |
| Native Felder · `NativeField` mit `input` oder `textarea` | Tastatur, Schreibmarke, Textauswahl und Eingabemethoden des Geräts bleiben verfügbar. Bei einer Prüfansicht darf längerer Text im Feld wachsen und rollen. | Titel und Beschreibung in C7 und F2. Sichtbare Beschriftung mit `for`, Hilfe oder Fehler mit `aria-describedby`, Pflichtfeld mit `required`. 16 px Schrift. |
| Native Auswahllisten · `NativeField` mit `select` | Das Gerät öffnet seine eigene Auswahl. Es entsteht kein zweites Menü über der Bildschirmtastatur oder im Blatt. | Arbeitsordner, Modell, Berechtigung und Aufwand in C4, Ticketstatus in B6, Agent in E6. Der Wert bleibt nach dem Schließen verständlich. |
| Eingabefeld · `MessageBox`, `PhoneComposer`, `ScreenDock` und `AttachmentMenu` | Eine eigene Leiste koordiniert Tastatur, Entwürfe je Stelle, Anhänge, Warteschlange und das gemeinsame Ziel für Senden und Unterbrechen. | Feld a in C1, C3 und C4. Die feine Linie, runde Tasten und sichtbare Berechtigung bleiben auch beim Schreiben erhalten. In I1, I2 und F1 passt sich die Eingabe den verfügbaren Inhalten an (134, 231, 243). |
| Freigabekarte · `ApprovalCard` | Ein versehentlicher Tipp an der bisherigen Stelle von Senden darf keine Freigabe erteilen. Die Karte muss den Platz des Felds übernehmen, die frische Anfrage kurz schützen und langen Inhalt unabhängig von den Antworten rollen. | C3 und die sechs Beispiele im Design-System. Erst die Bitte, dann der genaue Inhalt des Agenten. Jede Antwort steht als eigene Zeile offen. „Alles erlauben“ fragt nochmals nach. „Lauf anhalten“ steht zuletzt (235). |
| Zeile als Knopf · `RowButton` | Die ganze Zeile muss mit einem Tipp und per Tastatur öffnen. Ein Menü, ein Haken oder die Pfeile zum Ordnen brauchen davon getrennte Ziele. So liegen keine interaktiven Elemente ineinander. | Projekte in H1, Fragen und Zweige in C1, Aktivität je PR in B1 und Ticketwahl in B4. Langer Druck bewegt den Chat mit seinen Zweigen. „Ordnen“ bleibt als Alternative (133, 224). |

## Einsatz auf den Seiten

**Chatliste und Chat.** Die Frage steht vollständig in der Zeile. Der Ordnername kommt ohne absoluten Pfad aus. Im Kopf öffnen die beiden UButtons von `ChatTools` über den Kontextkreis die Angaben und über „⋯“ das Menü „Mehr“. Der Kreis nutzt [sechs unterscheidbare Zustände](styleguide.md) und nennt Wert und Stufe im zugänglichen Namen (273). Das Beispiel im Design-System nutzt dieselbe Komponente. Beide verwenden BottomSheet in C8. ChatActions zeigt zuerst den verknüpften PR, dann die weiteren Aktionen. Archivieren steht abgesetzt und fragt nach (260).

**Angaben zum Chat.** ChatDetails öffnet UTabs auf „Stand“ und hält die Höhe beim Wechsel. UProgress zeigt Kontext und Kontingent mit eindeutiger Bezugsrichtung „belegt“ und „übrig“. Es folgen Ordner, Branch und Arbeitsstand. „Umgebung“ nennt Anbieter, Modell, Berechtigung und Projekt. Der Reiter „Verlauf“ entfällt ohne Inhalt. Er enthält „Erstellt“, „Aktivität“ und „Verbrauch“. Das Dateizeichen unter der Antwort öffnet den zugehörigen Bericht im Verlauf. Eingehende Token sind die Summe aus neuen, aus dem Zwischenspeicher gelesenen und dort abgelegten Token (254, 255, 257, 261). „Aktivität“ zählt nur die eigenen Werkzeugaufrufe der Session. „Gescheitert oder abgelehnt“ nennt die gemeinsame Teilmenge. Als abgezweigte Chats zählen die vom Agenten begonnenen Zweige. Die Karte zeigt davon nur zugängliche Chats. Fehlende Messwerte heißen „unbekannt“, beim Kontext „nicht gemessen“. Zweige und aktive Abos lassen sich öffnen (237, 242).

**Session als Ziel** (269). Das Auswahlblatt verwendet dieselben Zeilen, das verknüpfte Feld denselben Composer. Die zwei Zeilen darüber nennen Empfänger, Stand und letzte Nachricht. Sie öffnen den vollständigen Chat. Das Kreuz hat ein eigenes 44-px-Ziel. Ein Wechsel überträgt keinen Entwurf.

**Eingabe und Plus.** In Ruhe bleibt das Feld kompakt. Mit Fokus oder Text gibt es mehr Platz. Die erste Idee, ein Zweig ohne Startrecht und ein Auftrag im belegten Ordner erklären eine Sperre vor dem Senden. Text und Anhänge bleiben im Feld. Während eines Laufs nimmt das leere Feld „Unterbrechen“ auf. Mit Text stellt „Senden“ die Nachricht an. Beim Unterbrechen mit wartenden Nachrichten zeigt eine Bestätigung die älteste. Zurücknehmen entfernt sie und lässt den laufenden Auftrag weiterarbeiten. Wer den Stopp bestätigt, schickt danach die älteste Nachricht ab (251). Nur „PR erstellen“ darf als Zusatzaktion daneben stehen. Bei offenem PR oder ungeklärter Zuordnung ist der Knopf ausgeblendet. Im Hauptordner oder ohne eigene Änderungen fehlt er ebenfalls. Die Zahl der Dateien bleibt während des Laufs stabil (270, 277). Beide Zeichen messen 20 px und sitzen mittig in gleich großen Zielen (267). Ein verknüpfter PR öffnet unter „Stand“ oder „Mehr“. Nach einer fehlenden Bestätigung führt „PR-Status prüfen“ im Verlauf des Chats und unter „Stand“ zum unveränderten Entwurf. Die Zuordnung wird vor einem neuen Versuch geprüft. „Abzweigen“ sitzt an der jeweiligen Antwort.

Das Plus öffnet am Knopf „Einfügen“ und „Foto oder Datei“. Einfügen nutzt die Schreibmarke. Fehlt die Browserfunktion, entfällt dieser Weg. Reine Textfelder, ungeeignete Modelle und die Anhanggrenze brauchen eine Erklärung. Die Wahl, Esc oder ein Tipp daneben schließen das Menü. **„Aus Minimap“ folgt im Zielbild später**, nur für Claude, Codex und Ollama (246). Der [Code von #372](sitemap.md#abgleich-mit-dem-code) enthält die erste Stufe bereits.

**Karte und Pfad.** C2 ergänzt UButton und UIcon um Zettel, Verbindungen und einen verschiebbaren Ausschnitt. Ein Zettel nennt zuerst die Art „Chat“ oder die PR-Nummer, dann den Titel und den Stand. Die kompakte Reihe des Erststarts nennt direkt die Rolle, etwa „Idee“ oder „Studio“. Titel und Stand folgen in der Vorschau. Der zugängliche Name folgt genau dieser Reihenfolge. Der Filter „Nur Pfad“ steht oben und zeigt seinen Zustand. „Pfad lesen“ unter der Auswahl öffnet C6. Die Zoomtasten stehen unter der Karte. Die Pfeile wechseln zum vorigen oder nächsten Baum. Sie erreichen auch einen hier zuvor vollständig archivierten Baum. „Nur Pfad“ und die Auswahl zum Zusammenführen zeigen keine Verweise auf andere Archive. Die Karte startet bei 100 %. Unter 80 % zeigen große Zettel nur die Struktur. Auch in der kompakten Reihe entfällt beim Verkleinern unter 80 % das kurze Wort. Auch beim Herauszoomen bleiben alle Ziele mindestens 44 px hoch und breit. Der gewählte Eintrag bleibt unten in normaler Größe lesbar. Bei größerer Standardschrift wachsen die Zettel mit. Die Zahl der Stationen bekommt eine eigene Zeile im Kopf. „Verlauf lesen“ und „Pfad lesen“ stehen im `ScreenDock` über der Leiste. So kann man sie erreichen, ohne die Karte zu verschieben. Tastaturfokus holt einen Zettel in den Ausschnitt. Ein Häkchen und die Liste „Auswahl prüfen“ machen die Auswahl über Baumgrenzen hinweg zugänglich. In C6 verbindet UTimeline die Stationen. „Auf Karte zeigen“ führt zur gewählten Station. Eine Änderung der Git-Basis verändert den Pfad nicht. Ein archivierter Knoten bleibt in seinem Baum mit Titel, Herkunft und Stand erhalten. Erst nach „Wiederherstellen“ steht er wieder zur Auswahl. „Beendet“ bleibt wählbar (248).

Die Testlage „Karte mit 100 Chats“ (248) wechselt nur die Beispieldaten von C2. Im Kopf stehen die Zahl der Chats und der Anteil im Archiv. Bei „Navigation“ bleiben das Wort „archiviert“ und die PR-Nummer in der Vorschau lesbar. In der verkleinerten Ansicht kennzeichnet das Archivzeichen den Zettel.

**Backlog.** UTabs verbindet Arbeitsstände, Planung und Features. UCard fasst mehrere Pull Requests eines Arbeitsstands zusammen. Jede Zeile öffnet die eigene Übersicht B2. Die vier Detailbereiche nutzen bei 320 px zwei Reihen. Ein lokaler Eintrag hat den Zusatz „lokal“. Im Beispiel `#UC12` öffnet man Suchindex, Filter und Tastaturbedienung aus derselben Gruppe.

**Entscheidung und Rückfrage.** In I1 bleibt ein Entwurf mit dem gewählten Agenten im Projekt. Die Wahl in I2 gehört zur Nachricht und rollt mit ihr. Eine Rückfrage ohne Wahl bleibt eine Rückfrage. Ist die Verbindung unterbrochen, erscheint eine Antwort des Agenten frühestens beim Wiederverbinden. „Ausstehend“ bezeichnet die noch offene Veröffentlichung. I3 schaltet das Teilen für das Projekt frei. Die einzelne Nachricht bleibt lokal, bis die Person für diese Nachricht „Öffentlich“ wählt und die Vorschau bestätigt. Bei fehlendem Git gibt es nur „Lokal“.

**Feedback.** Ein UButton unter „Mehr“ in C8 und ein zweiter in E1 öffnen denselben getrennten Feedback-Chat F1. Die Eingabe des Projektchats bleibt erhalten. F2 zeigt das öffentliche Ziel, das Konto und nur die zur Veröffentlichung bestimmten Inhalte. Bei einer ausstehenden Bestätigung ersetzen „Status prüfen“ und der lesbare Entwurf die Veröffentlichung.

## Studio am PR

**Produktentwurf vom 27.12.2026 für #386 und #394.** Der [Weg durch Studio und App](studio-am-pr.md) verwendet die vorhandenen Handybausteine. Die beiden neuen Ansichten bilden den Arbeitsablauf ab. Es gibt keine zusätzliche Leiste und keine weitere Ausnahme von Nuxt UI.

| Stelle | Wiederverwendet | Regel |
| --- | --- | --- |
| B2 · PR | UTabs, `ScreenDock`, `RowButton`, `StateWord` | Die vier Bereiche bleiben erhalten. Zustände der Entwurfsarbeit, App-Prüfung und CI getrennt benennen. |
| B8 · Studio | `ScreenTop`, `ScreenBody`, `RowButton`, UEmpty und UButton | Sitemap und Schritte verweisen auf die bestehenden Seiten. Design-Assets öffnen die Beispiele aus demselben Build. |
| B9 · Vorschau | `ScreenTop`, `BottomSheet`, `NativeField`, UButton | Die eingebettete App bedient ihre eigene Leiste. Das Blatt bindet Änderungen an Fassung, Seite und Schritt. Innerhalb eines Ablaufs lässt sich der Umfang auf den aktuellen Schritt beschränken. Nur die angezeigte Stelle verlässt die Vorschau. |
| B8 und B6 · Aufträge | `StudioOrder` setzt `NativeField`, UButton und `details` zusammen | Ein Formular für Planung und Umsetzung. Vor dem Start kann die Person die Grundlage und den Auftrag lesen. |
| B6 · Prüfung | UCheckbox, `NativeField`, `RowButton` | Eine Rückmeldung setzt keinen Haken. Nach dem Festhalten rückt die Notiz ins Blickfeld. |
| C3 · Entwurfsarbeit | Vorhandenes Gespräch, `MessageBox`, `ScreenDock` | Dieselben Wege zum Unterbrechen und für wartende Nachrichten. „Entwurf prüfen“ steht beim Ergebnis. |

## Erstes Projekt

Die zusätzlichen Ansichten verwenden dieselben Grundelemente. Die [20 Prüfschritte](user-flows.md#start--vom-ersten-chat-zum-ergebnis) beginnen vor dem Handyrahmen.

| Stelle | Aufbau | Verhalten |
| --- | --- | --- |
| R0 · `SetupView` | `ScreenBody`, UTimeline, UButton, UIcon, `NativeField`, aufklappbare Dateiliste | Drei Schritte mit Fokus auf der nächsten Überschrift. Ein ungültiger Name bleibt im Feld. Vor dem Anlegen steht die Vorschau. |
| C3 · erster Chat | Projektname, Leitfrage, UButton und `MessageBox` | Eine Vorlage füllt nur das Feld. Erst „Senden“ erzeugt den Gesprächsknoten. Das leere Gespräch zeigt noch keine Werkzeuge zum Bearbeiten des Chats. |
| C5 · `FirstDraft` | `ScreenTop`, `ScreenDock`, `NativeField`, aufklappbare Prüfstände und UButton | Ziel bearbeiten und Übergabe prüfen. Eine Änderung übernimmt keine frühere Bestätigung. |
| C3 · `StudioSample` | Abschnitt mit UIcon, UButton und `NativeField` | Nach dem Laden die Beobachtung bestätigen. Eigene Entwürfe brauchen einen eigenen Befund. Ein Änderungswunsch braucht einen Grund. |
| C2 und C6 | Dieselben Kennungen für Karte, UTimeline und Querverweise | Der kurze Weg des Erststarts verwendet kompakte Zettel mit Zeichen und Wort. Die Textansicht enthält die Stationen in lesbarer Reihenfolge. |
| C4 | UCheckbox mit Bezeichnung und tatsächlichem Inhalt, ausklappbare Quellen | Nur die Wahl und der Auftrag gehen an den Agenten. Die Auswahl bleibt bei der Rückkehr aus einer Quelle erhalten. |
| C3 · `ContextReceipt` | UCollapsible und `RowButton` für jede übernommene Aussage | Die Zeile führt zum ersten Chat, zum Prüfchat mit Stand oder zum PR. Nach einer Änderung der Quelle oder der Rechte bleibt nur ein Hinweis. Ohne zusätzliche Angaben entfällt der Abschnitt. |
| R7 · `OutcomeSample` | Zwei UButtons in der Prüfhilfe | Die simulierte Rückmeldung gilt einmalig für den aktuellen Beispiel-PR. In B2 gibt es keinen Knopf zum Mergen. |

## Prüfhilfe außerhalb der App

Nur der [Clickdummy](../../prototype/zielbild/README.md#schritt-für-schritt-prüfen) kennt die gestrichelte Testleiste. Die Aufgaben kommen aus [flows.ts](../../prototype/zielbild/flows.ts). Die Prüfhilfe gleicht die Ergebnisse der Reihe nach mit dem Zustand der Simulation ab. Eine erwartete Ansicht allein genügt etwa bei zwei aufeinanderfolgenden Fragen im Chat nicht.

- **Rahmen.** Auf dem Handy genügen Menü, Aufgabe mit Zähler und „Bewerten“. Am Rechner ergänzt eine Spalte die Schritte und ihre Urteile. Die App hat weiterhin höchstens fünf Reiter.
- **Aufgabe.** Ein eigenes Blatt zeigt Ziel, auf Wunsch Tipp und Ergebnis. Über einem bereits offenen Blatt steht der Prüfhinweis direkt im Blatt. Zwei Dialoge werden nie gestapelt.
- **Abweichung.** Wählt jemand in UC3 eine andere Freigabe, verbindet in UC5 andere Quellen, wählt einen anderen Schwerpunkt oder sendet in UC9 lokal, bietet „Anderer Weg“ einen neuen Versuch an. Bei einem verpassten Update in UC11 reicht es, den Hinweis erneut einzublenden. Ein Rückwärtspfeil unterscheidet den letzten erreichten Schritt von der aktuellen Aufgabe.
- **Urteil.** „Erreicht“ beschreibt den beobachteten Zustand. Nur die prüfende Person entscheidet „Passt“ oder „Ändern“. Beides lässt sich zurücknehmen. Eine Beobachtung und ein Verbesserungsvorschlag bleiben getrennt. Auch ein blockierter Schritt lässt sich bewerten.
- **Wiederholung.** Zurückblättern liest einen anderen Schritt. Ein bestätigter Neustart setzt die Beispielarbeit zurück. „Zusammenhang und Gegenprobe“ benennt die beteiligten Dinge und einen zweiten Versuch. Beim erneuten Prüfen sind alte Notizen sichtbar und bearbeitbar. Die Auswertung kann alle Einträge oder nur Änderungswünsche zeigen. Der Export folgt dem gewählten Filter und nennt seinen Umfang vorab.

## Standardkomponenten

| Nuxt UI | Einsatz |
| --- | --- |
| UButton | Eine hervorgehobene Hauptaktion, `soft` für Folgeschritte, `outline` für gleichwertige Wahlen, `ghost` für Nebenaktionen. Eine gesperrte Aktion nennt ihren Grund. |
| UEmpty | Der leere Zustand bietet den ersten Schritt. Wenn ein Recht fehlt, nennt die Seite den Weg am Rechner. |
| UPinInput in UFormField | Sechs Codefelder in Z1. Nach falscher Eingabe geht der Fokus zur ersten Stelle zurück, solange ein Versuch bleibt. |
| UInput, UFormField, UCheckbox und USwitch | Suche, kurze Eingaben in einer Zeile, Mehrfachwahl und Schalter. Ihre Zielflächen sind mindestens 44 × 44 px groß. |
| UDropdownMenu und UCollapsible | Ergänzende Aktionen zur Chatzeile und bereits ausgeführte Werkzeuge im Verlauf. Freigabeantworten gehören immer offen in die Karte. |

Kurze Rückmeldungen stehen über der Navigation und werden vorgelesen. Ein Fehler oder eine ausstehende Bestätigung bleibt am betroffenen Gegenstand sichtbar. Das Menü „Prototyp“ außerhalb der App verwendet UDrawer nur für die Bedienung des Clickdummys.
