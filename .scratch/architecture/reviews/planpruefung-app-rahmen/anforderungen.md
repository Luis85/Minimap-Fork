# Planprüfung App-Rahmen, Sicht „anforderungen“

Geprüft: `cb93f93a13ae558fa1bb66c23389668cbaf2995e`, 25. Dezember 2026. Ein Prüfer, ein Gegenprüfer. Die Stufe ist die nach der Gegenprüfung. Eine Empfehlung, kein Gate-Urteil; G2, G3 und G5 urteilt der Nutzer.

## Empfehlung des Prüfers (vor der Gegenprüfung)

G3: nicht erfüllt. Die Muss-Anforderungen A10, A15 und A21 lassen sich nicht zugleich erfüllen. Bestehende expect-Zeilen verlangen genau das Verhalten, das A10 abschafft, und prüfen Bausteine, die nach den Entscheidungen 37 und 57 entfallen. Eine benannte Ausnahme in A21 löst das. Danach bleiben zehn P1 vor Stufe 1; der Rest der Menge trägt.

## Befunde

### F1 · P0

**Stelle:** Plan A21: „keine expect(-Zeile in bestehenden Tests entfernt oder geändert … außer für die Gruppe ‚Immer an‘ … Einmalig ausgenommen sind zwei Texte in check-push.test.ts“ gegen A10: „Ein unbekannter Bereich in sidebarTabs und ribbonOrder bleibt im gespeicherten Wert“ und gegen die Entscheidungen 37 und 57 („use-terminal-slots entfällt“)

**Befund:** A21 ist mit zwei anderen Muss-Anforderungen nicht vereinbar. (a) A10: Bestehende Tests verlangen, dass ein unbekannter Bereich beim Lesen wegfällt; A10 und Ticket 29 verlangen, dass er bleibt. (b) A15 und Ticket 48: EnvironmentTerminals.vue und use-terminal-slots müssen entfallen, ihre Tests bestehen aber aus expect-Zeilen über genau diese Bausteine. Die Tickets 29 und 48 tragen beide Kriterien zugleich.

**Folge:** Ticket 29 (Stufe 2) und Ticket 48 (Stufe 5) können nie alle Kriterien erfüllen. Wer baut, bricht entweder die Testregel oder lässt das Muss liegen. A21 verliert als einzige Prüfung für A6 ihren Wert, wenn sie stillschweigend gebrochen wird.

**Beleg:** tests/unit/main/settings/settings.test.ts:149: sidebarTabs mit '/b': 'unbekannt' wird zu { '/a': 'sessions' }. tests/unit/shared/settings.test.ts:246: ribbonOrder ['studio','fremd'] wird zu ['studio']. Ebenda :278, Test „ein Bereich einer entfernten Erweiterung fällt still auf die Vorgabe zurück“, erwartet ribbonOrder ['studio'] und sidebarTabs ohne 'probe'. use-terminal-slots.node.test.ts hat 5 Zeilen mit expect(, EnvironmentTerminals.test.ts 9 und EnvironmentTerminals.tabs.test.ts 21. Ticket 12, Kommentar vom 25.12.: „9 Unit-Testdateien sind rot, weil sie den alten Aufbau prüfen … Ticket 48 muss sie umschreiben“.

**Vorschlag:** Frage an Luis: Darf eine bestehende expect-Zeile fallen oder sich ändern, wenn sie genau das Verhalten oder den Baustein prüft, den eine Anforderung ausdrücklich ändert? Empfehlung: ja, als geschlossene Liste in A21. Darauf stehen die drei Zeilen zu sidebarTabs und ribbonOrder (A10, Ticket 29) und die Tests von EnvironmentTerminals und use-terminal-slots (Ticket 48), dort mit der Pflicht, das geprüfte Verhalten über den Vertrag neu zu prüfen. Jede weitere Zeile braucht eine eigene Entscheidung.

**Gegenprüfung:** Hält. (a) tests/unit/shared/settings.test.ts:246 erwartet aus ribbonOrder ['studio','fremd'] genau ['studio']. A10 und Ticket 29, Kriterium 1, verlangen, dass das Schema Unbekanntes „unverändert zurück“ gibt. Dasselbe Ticket verbietet, die Zeile zu ändern. (b) A15, Entscheidungen 37 und 57 und Ticket 48 streichen EnvironmentTerminals.vue und use-terminal-slots; deren Tests haben 21, 9 und 5 Zeilen mit expect(. Ticket 12 sagt selbst „Ticket 48 muss sie umschreiben“.

Gesuchte Gegenbelege: Entscheidung 55 erlaubt nur Importpfade, Mocks und den Umzug mit der Datei, nicht das Entfallen. Entscheidung 92 nennt eine einmalige Ausnahme, „sonst gilt die Testregel unverändert“. Die Quellregel (erweiterungen/spec.md:145) kennt zeilengenaue Ausnahmen in Tickets, aber weder 29 noch 48 nennt eine. Auch das Verschieben von sidebarTabs durch #369 hilft nicht: ribbonOrder bleibt, und auf 9f02c1e28 stehen die Zeilen weiter.

Zwei Muss-Anforderungen schließen sich aus, also P0. Die Lösung ist klein, braucht aber den Nutzer.

Ergänzung: Die „drei Zeilen“ reichen für die Liste nicht. Betroffen sind auch :261 (Fixture sidebar-tabs-2026-12.json mit '/projekte/fremd': 'board' fällt weg) und :288 ('fremd', 'a.b.c'). :255 (altes „sessions“) ist zu klären. Ticket 12 zählt 9 rote Testdateien, nicht nur die drei der entfallenden Bausteine.

### F2 · P1

**Stelle:** Ticket 23, Kriterium 2: „Das Register lehnt ein zweites Zuhause für denselben Inhalt ab und führt zum ersten“ gegen Plan „Ansichts-Vertrag“: „Ein Inhalt, mehrere Plätze: rechte Leiste vor Feld vor eingebettetem Platz“; A15: „ob sie ohne Neuaufbau zwischen Regionen umzieht“

**Befund:** Zwei verschiedene Umsetzungen von „ein Zuhause je Inhalt“. Nach Ticket 23 wird der zweite Platz abgelehnt, nach Entwurf und Versuch dürfen sich mehrere Plätze melden, und der beste bekommt die Instanz. Außerdem hat der zweite Teil von A15, der Umzug ohne Neuaufbau, in Ticket 23 kein Kriterium, obwohl „What to build“ ihn nennt. Erst Ticket 48 (Stufe 5) prüft ihn und führt A15 nicht.

**Folge:** Nach dem Wortlaut von Ticket 23 bleibt das Terminal in der Kachel hängen, wenn es in ein Feld oder die rechte Leiste soll. Und Ticket 39 (weiter oder parken) urteilt, ohne dass der härteste Fall der Hypothese im bleibenden Code geprüft ist; es gibt nur den verworfenen Versuch.

**Beleg:** Ticket 12, „Was der Vertrag braucht“, Punkt 3: „Mehrere Plätze dürfen sich melden, genau einer bekommt die Instanz“. Die fünf Kriterien von Ticket 23 enthalten keines zu moves oder Umzug. Ticket 48 ist blockiert von 39.

**Vorschlag:** Ticket 23 an den Entwurf angleichen: genau eine Instanz, Vorrang der Plätze, verdeckter Tab meldet sich ab. Den Test mit der Probe-Ansicht aus dem Versuch (ViewStage.test.ts: zieht um, behält ihren Zustand) als Kriterium aufnehmen. A15 in Ticket 48 nachtragen.

**Gegenprüfung:** Zitate stimmen. Ticket 23, Kriterium 2, „lehnt ein zweites Zuhause … ab“ steht gegen den Entwurf „Ein Inhalt, mehrere Plätze: rechte Leiste vor Feld vor eingebettetem Platz“ und Ticket 12, Punkt 3. Wohlwollend gelesen meint Ticket 23 das zweite Öffnen in einem Tab; das steht dort aber nicht. „What to build“ nennt den Umzug ohne Neuaufbau, kein Kriterium prüft ihn. Ticket 48 prüft ihn erst in Stufe 5 und führt A15 nicht. Abgemildert: Ticket 22 misst das Umhängen, und der Versuch aus Ticket 12 ist als Beleg vor dem Einfrieren gewollt (Entscheidung 37).

### F3 · P1

**Stelle:** A16: „Ein Wechsel des Tabs fragt nie; erst Schließen fragt. Eine Ansicht beantwortet die Rückfrage über den Vertrag“; Entwurf ViewExposed: „was der Rahmen an ihr ruft (expose) … leave() … nur beim Schließen“

**Befund:** Ungeregelt ist die Rückfrage für einen Tab, der nicht gezeichnet ist. leave() lebt an der montierten Komponente, nach ADR 0049 sind aber höchstens zwei Tabs gezeichnet. Titel und Status liegen aus genau diesem Grund in describe, die Rückfrage nicht. Offen ist auch, was „Schließen“ umfasst: Heute fragen auch Navigation im selben Tab, Zurück und Vor, Fenster schließen und App beenden.

**Folge:** Ein verdeckter Tab mit Entwurf schließt ohne Rückfrage, oder die Umsetzung fragt nur bei ✕. Beides kann ungespeicherte Arbeit verlieren und bricht A6.

**Beleg:** stores/leave-guards.ts: „Auch Fenster schließen und App beenden fragen die Canvas“ (editing.addLeaveCheck), dazu confirm „etwa bei Zurück und Vor“ und hasUnsaved ohne Rückfrage. .scratch/app-rahmen/specs/tabs.md:66: „Ungespeichertes in Datei oder Canvas bleibt je Pfad erhalten, wenn das Feld abgehängt wird“, Schließen fragt „einmal für alle“. Ticket 23 prüft nur Wechsel und Schließen.

**Vorschlag:** A16 ergänzen: Gefragt wird auf jedem Weg, der den Inhalt endgültig verlässt (Liste der heutigen Wege), auch wenn ihn niemand zeichnet. Den Teil „hat Ungespeichertes“ und die Rückfrage in den Renderer-Teil neben describe legen. Kriterium in Ticket 23: verdeckter Tab mit Entwurf wird geschlossen, die App wird beendet.

**Gegenprüfung:** Hält. leave() steht in ViewExposed, also an der montierten Komponente. Dass nicht gezeichnete Inhalte Auskunft geben müssen, löst der Entwurf nur für Titel und Status (describe). tabs.md, Entscheidung 21, verlangt, dass Schließen „einmal für alle seine ungespeicherten Dateien“ fragt, auch wenn das Feld abgehängt ist. stores/leave-guards.ts fragt zusätzlich bei Fenster schließen und App beenden und kennt hasUnsaved ohne Rückfrage. Weder der Vertrag noch Ticket 23 führt diese Wege. A6 verlangt gleiches Verhalten, sagt dem Vertrag aber nicht, wie.

### F4 · P1

**Stelle:** A3: „zwei gleiche IDs lassen den Start der zweiten Erweiterung scheitern … die Erweiterung nennt, welchen Namen ihre Ansicht trägt“; Entwurf: „stored?: string // der Name, den die App heute speichert“; Ticket 36, Kriterium 1: „rightContent nimmt die Typ-ID einer Ansicht; ‚standard‘ und ‚git‘ lesen sich weiter“

**Befund:** Was gespeichert wird, ist nicht eindeutig. (a) Welche Ansichten überhaupt gemerkt werden, sagt keine Anforderung; das ist seit der ersten Prüfung offen („welche Arten gespeichert werden“). stored ist wahlweise: Heißt „ohne stored“ nicht gemerkt, oder wird dann die Typ-ID geschrieben? (b) Zwei Ansichten mit gleichem stored-Namen sind nicht verboten. Gleiche Typ-IDs können dagegen kaum entstehen, weil die ID die Kennung der Erweiterung trägt. (c) Ticket 36 will einen gespeicherten Stand von rightContent lesen und die Typ-ID hineinschreiben; rightContent wird aber nirgends gespeichert. Gemerkt ist StoredSidebarContent in right-sidebar.json.

**Folge:** Diffs und Kopien würden nach einem Neustart plötzlich gemerkt, oder die Probe-Ansicht aus A14 würde es nicht. Ein gemerkter Tab kann die falsche Ansicht öffnen. Das kritische Kriterium von Ticket 36 prüft einen Stand, den es nicht gibt, und die wirklich gespeicherte Wahl der rechten Leiste bleibt eine geschlossene Menge.

**Beleg:** frame/layout-memory.ts, storable: sechs von neun Arten werden bewusst nie gemerkt. stores/drawer.ts:24: rightContent ist ein ref<'standard' | 'git'>; die Suche in src zeigt keine Stelle, die es speichert. stored-layout.ts: storedSidebarContent kennt nur session und shell. Ticket 36 nennt stored-layout.ts nicht unter „Geteilte Dateien“, Ticket 34 spricht nur von Feldern.

**Vorschlag:** In A3 und A10 festlegen: Gemerkt wird nur, was einen gespeicherten Namen nennt; der Name ist eindeutig, sonst scheitert der Start; eine neue Ansicht vergibt ihn selbst. Ticket 21 um den Test auf doppelte gespeicherte Namen ergänzen. Ticket 36, Kriterium 1, auf storedSidebarContent umschreiben, mit einem Stand aus right-sidebar.json.

**Gegenprüfung:** Teil (c) ist klar belegt: drawer.ts:24 hält rightContent als ref<'standard' | 'git'>, das nirgends gespeichert wird. Gemerkt wird StoredSidebarContent (stored-layout.ts:85, nur Session oder Shell). Ticket 36, Kriterium 1, prüft also als critical einen Stand, den es nicht gibt, und nennt stored-layout.ts nicht. Entscheidung 51 (alte Namen schreiben) widerspricht dort außerdem „nimmt die Typ-ID“. Teil (a) bleibt offen: `stored?` ist wahlweise, die Bedeutung des Fehlens steht nirgends, und storable schließt heute sechs Arten bewusst aus. Teil (b) ist eine echte, aber kleinere Lücke.

### F5 · P1

**Stelle:** A17: „Lesen und navigate gehen über eine schmale API … Dieselbe Prüfung gilt für jeden Store, den die Liste aus A13 als Rahmen führt“; Stufe 5, je Ticket: „Die Dateien des Bereichs, die einen Rahmen-Store importieren, nutzen die schmale API und sind von der Liste … gestrichen“

**Befund:** Das Kriterium der Stufe 5 gilt für alle Rahmen-Stores, die schmale API deckt nur einen Teil. FrameApi hat navigate, showRight, shown und announce. Für environment, settings, dialogs, notices und startup nennt weder A17 noch Ticket 25 einen Weg. Die API ist zudem nur eine Prop der gezeigten Ansicht; Stores und Composables der Bereiche erreicht sie nicht. Für die schon bestehenden Kern-Erweiterungen schneidet keine Stufe den Umstieg. Einen Endzustand nennt der Plan nicht („nur weniger“).

**Folge:** Die Umzüge der Stufe 5 scheitern an diesem Kriterium, oder jeder Bereich erfindet einen eigenen Weg zu Ordner, Einstellungen und Dialogen. Bestehende Erweiterungen behalten ihre Importe, obwohl A17 „nie“ sagt.

**Beleg:** Listen unter scripts/quality/app-frame/store-importers/, 499 Zeilen: environment 80, settings 50, dialogs 47, notices 40, startup 22, zusammen 239. 99 Zeilen gehören zu 13 Bereichen ohne Umzugs-Ticket (agent-inbox, browser, canvas, git-bar, git-review, github-center, harness-details, interactions, pull-requests, studio, studio-assistants, system-monitor, extension-development). Ticket 63 verlangt nur die leere Importliste, nicht die leere Liste der Importeure.

**Vorschlag:** In A17 trennen: verboten ist der Zugriff auf Stores für Fokus, Esc, Verlauf und Tabs (namentlich genannt); für environment, settings, dialogs, notices und startup steht je der erlaubte Weg fest (API oder Dienst des Hosts). Dazu ein Zielwert am Ende der Stufe 7 und ein Ticket für die bestehenden Erweiterungen. Vor Ticket 25 klären.

**Gegenprüfung:** Die Zahlen stimmen: environment 80, settings 50, dialogs 47, notices 40, startup 22, zusammen 239; die 13 Bereiche haben 99 Zeilen. FrameApi bietet navigate, showRight, shown und announce. Ticket 25 nennt nur Lesen und navigate. Das Kriterium der Stufe 5 verlangt aber, alle Dateien mit Rahmen-Store auf „die schmale API“ umzustellen und zu streichen. Einschränkung: Ohne Endzustand ist der Plan nicht aus Versehen, „nur weniger“ ist gewählt (Tabelle „Ziel“, Entscheidungen 31 und 53). Ein Zielwert ist also eine Frage an den Nutzer, kein Fehler. Ticket 60 könnte Teile von git-bar und git-review decken. Der Kern, der fehlende Weg für die fünf Stores, trägt.

### F6 · P1

**Stelle:** A18: „Ausfall ist eine geschlossene Menge von Gründen: Der Lader scheitert, die Ansicht wirft beim Zeichnen, die Erweiterung ist fehlgeschlagen oder abgeschaltet, abgesicherter Start“ gegen A10: „ein Feld mit unbekannter Art oder ungültigen Angaben … steht als ‚nicht verfügbar‘“

**Befund:** A10 schafft zwei Fälle von „nicht verfügbar“, für die A18 keinen Grund kennt: Niemand meldet die Art an, oder die Angaben sind ungültig. A18 verlangt aber immer „den Grund als Wort“ aus der geschlossenen Menge. Auch der Typ ViewFailure im Entwurf hat nur die vier. Nicht geregelt ist ferner, was gilt, wenn describe, kept oder candidates wirft; diese ruft der Rahmen auch für nicht gezeichnete Inhalte.

**Folge:** Die Tickets 24 und 34 bauen je eine eigene Anzeige, oder der Nutzer liest einen falschen Grund wie „Erweiterung abgeschaltet“ bei kaputten Angaben. Ein Fehler in describe kann Tableiste oder Workspace-Liste leeren.

**Beleg:** Entwurf: type ViewFailure = 'load-failed' | 'render-failed' | 'extension-off' | 'safe-start'. Ticket 24, Kriterium 1: „Typ mit genau diesen Gründen“. Ticket 34, Kriterium 3: „Ein Feld mit unbekannter Art oder ungültigen Angaben zeigt ‚nicht verfügbar‘“, ohne Grund.

**Vorschlag:** A18 um „nicht angemeldet“ und „Angaben ungültig“ ergänzen, mit der Angabe, bei welchen Gründen „Erneut versuchen“ sinnvoll ist. Das ändert Entscheidung 15 („vier Gründe“) und braucht das Ja des Nutzers. Dazu ein Satz: Wirft describe, zeigt der Rahmen den Namen der Art und meldet den Ausfall.

**Gegenprüfung:** Hält. ViewFailure hat vier Gründe, und Ticket 24 verlangt „Typ mit genau diesen Gründen“. A10 und Ticket 34 verlangen „nicht verfügbar“ auch bei ungültigen Angaben und unbekannter Art. „Nicht angemeldet“ ließe sich notfalls unter 'extension-off' fassen, ungültige Angaben passen zu keinem Grund. Ticket 22 sagt dazu nur „ungültige Angaben zeigen keine Ansicht“. Was bei einem Fehler in describe, kept oder candidates gilt, steht nirgends. Entscheidung 15 nennt „vier Gründe“, die Änderung braucht also das Ja des Nutzers.

### F7 · P1

**Stelle:** A14: „keine der Host-API (plugins/define.ts, src/shared/plugins/, src/shared/capabilities/, src/shared/core-ribbon-areas.ts, src/shared/ribbon-areas.ts, src/shared/settings.ts)“ und „Ein zweiter Test scheitert, wenn eine Datei des Rahmens oder der Host-API die ID der Probe … nennt“

**Befund:** Die Pfadliste in A14 lässt src/shared/contract/stored-layout.ts aus, eine der zwei Host-API-Dateien, aus denen der Ausgangswert 11 besteht. Ticket 33 verlangt eine Liste mit allen elf. Der zweite Test ist in A14 und Ticket 33 verschieden beschrieben: dort sucht er die ID der Probe in Rahmen und Host-API, hier „scheitert [er], wenn der Commit der Probe eine Datei … ändert“. Ein Unit-Test kennt keinen Commit.

**Folge:** Nach dem Wortlaut von A14 zeigt das Ergebnis 0, obwohl stored-layout.ts für die Probe geändert wurde, also genau die Datei, die A10 öffnen soll. Der Test aus Ticket 33 ist so nicht baubar oder nach dem nächsten Merge wirkungslos. Ticket 39 entscheidet auf diesem Wert.

**Beleg:** Plan, „Ausgangswert“: „9 Dateien des Rahmens und 2 der Host-API (stored-layout.ts, core-ribbon-areas.ts)“. scripts/quality/app-frame/classes.json führt stored-layout.ts unter neutralShared, nicht unter frame; über die Liste aus A13 kommt sie also auch nicht hinein.

**Vorschlag:** stored-layout.ts in die Pfadliste von A14 aufnehmen. In Ticket 33 den Test wie in A14 beschreiben (sucht ID und Dateien der Probe) und den Diff des Commits als eigenes, einmaliges Kriterium mit Befehl und Hash im Kommentar führen.

**Gegenprüfung:** Hält. Die Pfadliste in A14 nennt stored-layout.ts nicht, und classes.json:150 führt sie unter neutralShared; sie kommt also auch nicht über die Liste aus A13 hinein. Der Ausgangswert 11 zählt sie mit. Ticket 33 fängt das halb auf, weil seine Pfadliste die elf Dateien nennen muss, widerspricht damit aber A14. Der zweite Test ist verschieden beschrieben: A14 sucht die ID der Probe, Ticket 33 prüft den Diff eines Commits, was ein bleibender Unit-Test nicht kann. An diesem Wert hängt das Urteil in Ticket 39.

### F8 · P1

**Stelle:** A2: „Überlagerungen (Dialoge über den bestehenden Behälter), Stapel des Fensters (… die Freigabe-Anfragen und der leise Vorschlag eines Agenten)“ gegen ADR 0060: „Behälter für den Stapel des Fensters | nur die Freigabe-Anfragen“

**Befund:** Die geschlossene Menge aus A2 steht in den Quellen verschieden. Entscheidung 93 ist in A2 und Ticket 72 nachgeführt, nicht in ADR 0060, im Glossar und in architecture.md. Umgekehrt fehlen in A2 bei den Überlagerungen die Quellen der Suche und das Whiteboard ohne Umgebung (Entscheidung 83); architecture.md und die Tabelle „Ziel je Art“ führen sie dort.

**Folge:** Das ADR gilt mit dem Urteil zu G5 und schlösse dann einen Beitrag aus, den die App schon zeigt; laut seinen „Folgen“ bräuchte er eine neue Entscheidung. Nach A2 wäre das Whiteboard als Überlagerung nicht erlaubt.

**Beleg:** docs/adr/0060-app-rahmen-als-reine-huelle.md, Tabelle der Ausnahmen. GLOSSARY.md:789: „im Stapel die Freigabe-Anfragen“. docs/architecture.md, Tabelle je Region: „Stapel des Fensters | Freigabe-Anfragen“ und „Überlagerungen | Dialoge, Quellen der Suche; ohne Umgebung das Whiteboard“. A2 nennt Entscheidung 83 nicht als Quelle. Ticket 72 führt Architektur und Glossar nach, nicht das ADR.

**Vorschlag:** Vor G5 Entscheidung 93 in ADR, Glossar und architecture.md eintragen. In A2 die Überlagerungen um Quellen der Suche und windowParts (nur Kern-Erweiterungen) ergänzen, Quelle Entscheidungen 28 und 83.

**Gegenprüfung:** Hält. ADR 0060 („nur die Freigabe-Anfragen“), GLOSSARY.md (Region) und docs/architecture.md:130 kennen Entscheidung 93 nicht. Ticket 72 führt nur Architektur und Glossar nach, das ADR führt kein Ticket nach. Da das ADR mit dem Urteil zu G5 gilt, gehört die Korrektur davor. Der Teil zu den Überlagerungen ist schwächer: Entwurf, architecture.md:129, Ticket 42 und Entscheidung 83 geben die Antwort, nur der Wortlaut von A2 („Dialoge über den bestehenden Behälter“) hinkt nach.

### F9 · P2 (Prüfer: P1)

**Stelle:** A9: „Eine geladene Ansicht erscheint in höchstens 100 ms, beim Zeigen und beim Umhängen (Entscheidung 89)“

**Befund:** Das Muss nennt eine Grenze, aber keine Bedingung: welcher Rechner, wie viele Messungen, Median oder schlechtester Wert, welche Ansichten. Die Messweise ist laut Entscheidung 89 „noch nicht entschieden“, der heutige Wert unbekannt. Ticket 22 misst „auf demselben Rechner“, ohne ihn zu nennen.

**Folge:** Dieselbe Umsetzung besteht oder scheitert je nach Rechner und Last. Ticket 39 stützt „weiter oder parken“ unter anderem auf diesen Wert.

**Beleg:** Plan, „Offene Fragen“: „Offen bleiben die Messweise und der heutige Wert (Ticket 22)“. Ticket 22, Kriterium 4 und Ticket 39, Kriterium 1 nennen Grenze und Werkzeug, keine Zahl der Läufe und keine Ansichten.

**Vorschlag:** Vorschlag für Luis: gemessen wird der Median aus zehn Läufen je Fall, Auslösen bis erstes gezeichnetes Bild, auf einem genannten Rechner ohne andere Last, für Terminal, Board und Kosten beim Zeigen und für das Terminal beim Umhängen. Den Ausgangswert vor Ticket 22 messen.

**Gegenprüfung:** Der Sache nach richtig, die Stufe ist zu hoch. Der Plan führt die Lücke selbst als offen (Entscheidung 89, „Offene Fragen“) und macht einen Vorschlag: vom Auslösen bis zum ersten gezeichneten Bild, Ansicht schon geladen, echte App, ohne Sperre in der CI. Ticket 22 misst vor dem Umbau auf demselben Rechner und legt einen Wert über 100 ms dem Nutzer vor; auch in Ticket 39 entscheidet er. Ein stilles Bestehen oder Scheitern ist damit unwahrscheinlich. Es fehlen Rechner, Zahl der Läufe und Ansichten; das vor Ticket 22 mit festzulegen, ist ein guter Hinweis.

### F10 · P2 (Prüfer: P1)

**Stelle:** A20: „Jede neue Art von Beitrag (views, replaces, Regionen) ist als Daten in einem Manifest ausdrückbar“; A22: „genau einen Wirt für Dialoge, Hinweise und Fehler“; Ticket 43, Kriterium 3: „Eine Kern-Erweiterung meldet eine neue Art von Hinweis über ihre Daten an“

**Befund:** Drei Lücken. (a) A20 nennt als Ausnahme nur neue Fähigkeiten. Der Entwurf und ADR 0060 nehmen auch Titelzeile, Stapel und windowParts aus, und Ticket 41 und 72 prüfen sogar, dass ein Manifest damit abgelehnt wird. (b) Ticket 43 führt eine weitere Art von Beitrag ein, die Art eines Hinweises. Sie steht in keiner Zeile von „Ziel je Art“, in keiner Skizze und ohne Manifest-Test nach A20. (c) A22 verlangt den Wirt auch für Fehler; kein Kriterium von Ticket 43 prüft Fehler oder sagt, was damit gemeint ist.

**Folge:** A20 gilt nach seinem Wortlaut als verletzt, sobald die Tickets 41 und 72 fertig sind. Die Art „Hinweis“ kommt unbemerkt in die Host-API, und der dritte Teil von A22 wird nie abgenommen.

**Beleg:** Entwurf, „Behälter nur für Kern-Erweiterungen“: „die benannte Ausnahme von A20“; im Text von A20 fehlt sie. Die Tabelle mit 25 Arten enthält keinen Hinweis. Ticket 43 führt A21 und A22, nicht A20; seine Kriterien nennen nur Dialoge und Hinweise.

**Vorschlag:** A20 um die drei Behälter als benannte Ausnahmen ergänzen (Entscheidungen 40, 66, 83). Die Art „Hinweis“ in Tabelle und Skizze aufnehmen und in Ticket 43 A20 mit Manifest-Test verlangen oder sie als Ausnahme benennen. In A22 sagen, was der Wirt für Fehler ist, mit einem Kriterium in Ticket 43.

**Gegenprüfung:** Teil (a) ist widerlegt: Der Entwurf nennt die drei Behälter ausdrücklich „die benannte Ausnahme von A20“, ADR 0060 führt sie in der Tabelle der Ausnahmen; es fehlt nur der Querverweis in A20. (b) und (c) bestehen: Die Art „Hinweis“ aus Ticket 43 steht weder in „Ziel je Art“ noch in der Skizze, Ticket 43 führt A20 nicht, und kein Kriterium nennt den Wirt für Fehler. Fehler sind heute ein Ton der Hinweise (stores/notices.ts, NoticeTone 'error'), die Auslegung liegt also nahe. Betroffen ist allein Ticket 43 in Stufe 4 nach dem Halt in 39, darum P2.

### F11 · P2 (Prüfer: P1)

**Stelle:** A7: „Ein Beitrag ‚nach Maß‘ ist einer, den genau ein Bereich liest … Für jede Art von Beitrag aus define.ts nennt der Entwurf zu G5 das Ziel“

**Befund:** Das Merkmal deckt nicht, was der Entwurf daraus macht: ticketHints, terminalSession und panes.devBrowserEntry haben je zwei Leser und werden trotzdem Fähigkeiten. Für ticketHints hat das schon die zweite Prüfung gemeldet (anforderungen 14); A7 ist nicht angepasst. Außerdem bringt main mit #79 die Art boardEditor mit, für die der Entwurf kein Ziel nennt.

**Folge:** Nach A7 wäre für Beiträge mit zwei Lesern kein Ziel bestimmt. boardEditor fällt durch Ticket 62: Dessen Kriterium streicht nur Arten, die in der Tabelle das Ziel „Fähigkeit“ oder „entfällt“ haben. Das Ziel „11 → 0“ wäre verfehlt, ohne dass ein Kriterium rot wird.

**Beleg:** Plan, „Ziel je Art von Beitrag“, Zeilen 14 und 18 und die Tabelle zu panes („zwei Bereiche lesen“, „ohne Namensraum“). git show 9f02c1e28:src/renderer/src/plugins/define.ts:93: readonly boardEditor?: BoardEditor; im Baum g5 kommt der Name nicht vor. Gelesen wird er in components/whiteboard/WhiteboardHost.vue und use-whiteboard-to-editor.ts. In .scratch/oberflaechen-architektur steht weder boardEditor noch #79.

**Vorschlag:** A7 umformulieren: „den nur Bereiche lesen, nicht der Rahmen“. Nach dem Abgleich mit main eine Zeile für boardEditor ergänzen (Vorschlag: Fähigkeit whiteboard.editor, einer; gelesen vom Whiteboard) und Ticket 62 zuordnen. Ticket 62, Kriterium 2, um „jede Art in define.ts steht in der Tabelle“ ergänzen.

**Gegenprüfung:** Die Belege stimmen: ticketHints, terminalSession und devBrowserEntry haben je zwei Leser, und boardEditor steht auf 9f02c1e28 in define.ts:93, nicht im Plan. Die Folge ist überzeichnet. Für jede der drei Arten nennt der Entwurf Ziel, Namensregel und Ticket. Entscheidung 94 verlangt „jede Art aus define.ts“ und zählt beim Bau. Ticket 62, Kriterium 2, beginnt mit „enthält keinen Beitrag nach Maß mehr“, was boardEditor einschließt; nur der Nachsatz hängt an der Tabelle. Das wirkt in Stufe 6. Den Wortlaut von A7 angleichen und nach dem Merge von main eine Zeile für boardEditor ergänzen.

### F12 · P2

**Stelle:** Tabelle „Stufen“; A10: „sidebarTabs und ribbonOrder“; A11: „Eine Ansicht spricht eine andere nie direkt an“

**Befund:** Drei kleinere Lücken. (a) A5 steht in keiner Zeile der Tabelle „Stufen“, obwohl die Tickets 30 und 32 es in Stufe 2 bauen; auch A10 (Ticket 29) und A18 (Tickets 30, 33) fehlen bei Stufe 2. (b) A10 nennt ribbonHidden nicht, das heute genauso liest wie ribbonOrder. (c) In Stufe 5 soll „Diff der Liste zeigt die Streichungen“ auch belegen, dass keine Ansicht eine andere direkt anspricht; die Liste führt aber nur Importe von Rahmen-Stores.

**Folge:** (a) Wer nach der Tabelle abnimmt, vergisst A5. (b) Ein ausgeblendeter Bereich, dessen Erweiterung fehlte, kommt sichtbar zurück. (c) A11 gilt als geprüft, ohne geprüft zu sein.

**Beleg:** Plan, Tabelle „Stufen“, Zeile 2: „A4, A6, A8, A14, A15, A21“. tests/unit/shared/settings.test.ts:278: ribbonHidden ['probe'] wird zu []. Ticket 45, Kriterium 2 mit seiner Prüfung, gleichlautend in den übrigen gelesenen Umzügen der Stufe 5.

**Vorschlag:** Tabelle nach den Tickets nachführen. ribbonHidden in A10 und Ticket 29 aufnehmen. In Stufe 5 für A11 eine eigene Prüfung nennen (Importe zwischen Ansichten verschiedener Erweiterungen) oder sie als Sichtprüfung kennzeichnen.

**Gegenprüfung:** Alle drei Punkte stimmen. Zeile 2 der Tabelle „Stufen“ nennt A5, A10 und A18 nicht, obwohl die Tickets 29, 30 und 33 sie dort führen. ribbonHidden nutzt in src/shared/settings.ts:197 dieselbe Liste wie ribbonOrder und fehlt in A10 und Ticket 29. Die Liste der Store-Importeure kann nicht zeigen, ob eine Ansicht eine andere direkt anspricht. P2 ist richtig.

## Geprüft und nicht geprüft

Gelesen auf cb93f93a1: Plan mit den Entscheidungen 1 bis 94, beide früheren Berichte, ADR 0060 und 0049, Glossar „Region“, architecture.md „App-Rahmen und Ansichten“. Vollständig gelesen: die Tickets 12 bis 15, 21 bis 45, 48, 53, 58, 59, 61 bis 63, 66, 72 und 78. Von 46, 47, 49 und 60 nur die Kriterien, von den übrigen nur die Kopfzeilen. Den Code habe ich gelesen, keinen Test ausgeführt.

JE ANFORDERUNG (nötig, eindeutig, prüfbar, lösungsfrei, belegt; tragende Tickets)
A1: in Ordnung. Tickets 17, 19, 20, 61, 63 bis 66. Der Umweg über src/shared ist Ticket 78 (needs-triage), kein neuer Befund.
A2: nicht eindeutig bei Überlagerungen und Stapel → F8. Tickets 28, 35, 40, 41, 63, 66, 72.
A3: das Verbot doppelter IDs trifft den falschen Schlüssel, der gespeicherte Name ist offen → F4. Tickets 21, 27, 35, 36.
A4: in Ordnung. Tickets 26 bis 28, 31, 32, 40, 42, 45 bis 61.
A5: in Ordnung. Tickets 30, 32; fehlt in der Tabelle „Stufen“ → F12.
A6: in Ordnung, die Prüfung hängt an A21 → F1. Tickets 26 bis 28, 31, 32, 35, 45 bis 60.
A7: Merkmal „genau ein Bereich“ und eine neue Art auf main → F11. Tickets 13, 62, 79 bis 82.
A8: in Ordnung; das Verhalten von Esc beantwortet der Entwurf (escape). Tickets 22, 37.
A9: Budget und „gleich geladen“ in Ordnung, 100 ms ohne Messweise → F9. Tickets 21, 22.
A10: Widerspruch zu A21 → F1; gespeicherte Arten und rechte Leiste → F4. Tickets 29, 34, 36, dazu 27 für die Seite im Tab.
A11 (soll): nötig und eindeutig; die genannte Prüfung misst es nicht → F12. Ticket 22 und Stufe 5.
A12 (soll): in Ordnung. Ticket 63.
A13: in Ordnung. Tickets 16, 78.
A14: Pfadliste und zweiter Test → F7. Tickets 33, 38.
A15: Widerspruch zum Entwurf, „Umzug ohne Neuaufbau“ ohne Kriterium vor Stufe 5 → F2. Tickets 12, 23, 44; Ticket 48 prüft es, nennt A15 aber nicht.
A16: Rückfrage eines nicht gezeichneten Tabs → F3. Tickets 23, 37.
A17: kein Endzustand, der API fehlen Wege → F5. Tickets 18, 25, Stufe 5.
A18: vier Gründe decken A10 nicht → F6. Tickets 24, 30, 33; der Ausfall von settings steht in 53, das A18 nicht nennt.
A19: gestrichen und an den Plan der Nutzer-Erweiterungen übergeben, in Ordnung.
A20: Ausnahmen und neue Art aus Ticket 43 → F10. Tickets 21, 30.
A21: nicht erfüllbar → F1. Steht in fast allen Bau-Tickets.
A22: „Fehler“ ohne Kriterium → F10. Ticket 43.

MENGE
Jedes Muss außer dem gestrichenen A19 hat mindestens ein Ticket mit prüfbarem Kriterium. Ausnahmen in Teilen: Umzug ohne Neuaufbau (F2), zweiter Test aus A14 (F7), Fehler-Wirt (F10).
Widersprüche: F1, F2, F4, F6, F7, F8, F10.
Lücken: Fehler F6, Abbruch F3, Gleichzeitigkeit F2 (ein Inhalt, mehrere Plätze). Rechte sind über „nur Kern-Erweiterungen“, OFFERED_BY und „nicht ersetzbar“ geregelt, dazu F10.
Qualität ohne Grenze: F9.
Umfang über die Hypothese hinaus: kein Befund, Entscheidung 33 hat ihn gekürzt.

FRÜHERE BERICHTE
Offen geblieben: „welche Arten gespeichert werden“ (F4) und „ticketHints hat zwei Leser“ in A7 (F11). Weitere frühere Befunde sind mir nicht als offen aufgefallen; einzeln abgeglichen habe ich sie nicht.

ENTSCHEIDUNGEN 91 BIS 94
91, 92 und 94 sind im Plan und in den genannten Tickets nachgeführt. 93 steht in A2 und Ticket 72, nicht in ADR 0060, Glossar und architecture.md (F8). Ticket 72 nennt nur den Import von AccessRequests.vue; das reicht nach 8ca2230b5, weil AccessSuggestion.vue dort in AccessRequests.vue steckt.

NICHT GEPRÜFT
Budget und 100 ms (nicht gemessen); Zahlen der Tabelle „Ziel“ außer den Listen der Store-Importeure; G2, G5 und die übrigen Qualitätsmerkmale; Tickets 01 bis 11 und 67 bis 71 inhaltlich, 73 und 74 nur am Anfang.
