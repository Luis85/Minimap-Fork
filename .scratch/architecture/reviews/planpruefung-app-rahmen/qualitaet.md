# Planprüfung App-Rahmen, Sicht „qualitaet“

Geprüft: `cb93f93a13ae558fa1bb66c23389668cbaf2995e`, 25. Dezember 2026. Ein Prüfer, ein Gegenprüfer. Die Stufe ist die nach der Gegenprüfung. Eine Empfehlung, kein Gate-Urteil; G2, G3 und G5 urteilt der Nutzer.

## Empfehlung des Prüfers (vor der Gegenprüfung)

G5: nicht erfüllt. Der Entwurf trägt in Grenze, Schichten, Ersetzen-Sperre und Einstiegsbudget. Ein P0 hält auf: Mit den Tickets 21 und 30 können auch Nutzer-Erweiterungen `views` und `replaces` anmelden, obwohl der Umfang sie ausschließt. Dafür reicht eine Entscheidung und ein Kriterium. Sieben P1 gehören vor Stufe 1 in den Vertrag. Sie betreffen Rückfrage für nicht gezeichnete Inhalte, Auflösen gemerkter Inhalte, Fehler in den Funktionen des Renderer-Teils, Abschalten bei offener Ansicht, gespeicherte Namen und Weg zurück, bestehende Beiträge der Nutzer und den Stapel des Fensters. Nur Empfehlung, kein Gate-Urteil.

## Befunde

### Q1 · P1 (Prüfer: P0)

**Stelle:** Plan Zeile 83: „Nutzer-Erweiterungen aus `extension.json`. Sie … bekommen einen eigenen Plan“, gegen A20 (Zeile 112), Ticket 21: „Ein Manifest-Beispiel mit `views` übersetzt `manifestToPlugin` in dieselben Daten“ und „in `@minimap/extension-api` als `unstable` markiert“, Ticket 30: dasselbe für `replaces`

**Befund:** `manifestToPlugin` ist kein Testhelfer, sondern der Weg, auf dem die App jede Nutzer-Erweiterung lädt. Damit das Beispiel übersetzt, muss das Manifest-Schema `views` und `replaces` annehmen. Danach kann jede Nutzer-Erweiterung sie anmelden. Kein Ticket sagt, dass sie bis zu dem eigenen Plan unwirksam bleiben oder abgelehnt werden. Für Titelzeile, Stapel und neue Fähigkeiten gibt es diese Ablehnung (Tickets 41, 72, 62), für Ansichten und Ersetzen nicht.

**Folge:** Ab Stufe 2 kann eine Erweiterung aus den Nutzerdaten oder aus einem vertrauten Ordner die Seite Kosten ersetzen oder Ansichten in Feld und rechte Leiste stellen. Die Anzeige „wer gilt“ und die Wahl hat Entscheidung 33 gerade ausgegliedert, der Nutzer sähe den Ersatz also nicht. `docs/architecture.md` sagt für Nutzer das Gegenteil: „mehr mit einem eigenen Plan“.

**Beleg:** Aufrufer im Betrieb: `src/renderer/src/stores/user-extensions.ts:143`, `src/renderer/src/extensions/user-entries.ts:90`, `src/main/ipc/plugins/user-register.ts:42`. `src/shared/extension-api/manifest.ts:145` ist ein `v.object`: Heute fällt ein unbekanntes `views` still weg, nach Ticket 21 nicht mehr. Schon die zweite Prüfung (`anforderungen` 11) nannte den Fall: „dann bekommen Nutzer-Erweiterungen die Beiträge, gegen ‚Umfang‘“. Entscheidung 54 regelt nur den Test und die Fähigkeiten.

**Vorschlag:** Frage: Dürfen Nutzer-Erweiterungen `views` und `replaces` schon in diesem Plan wirksam anmelden? Empfehlung: nein. Die Übersetzung wird mit einem Beispiel geprüft, aber `readManifest` lehnt beide Felder mit `invalid-manifest` ab, bis der Plan der Nutzer-Erweiterungen sie öffnet. Je ein Kriterium in 21 und 30 („Ein Manifest einer Nutzer-Erweiterung mit diesem Feld wird abgelehnt“), die Typen erscheinen bis dahin nicht im Typenpaket.

**Gegenprüfung:** Die Lücke besteht, der P0 trägt nicht. Belegt: `manifestToPlugin` läuft im Betrieb (`stores/user-extensions.ts:143`, `main/ipc/plugins/user-register.ts`), und `manifestSchema` ist ein `v.object`. Die Tickets 21 und 30 verlangen die Übersetzung und die Typen im Paket, aber keine Ablehnung für Nutzer; 41, 62 und 72 haben sie. Gegen P0: (1) Die Grenze ist entschieden und beschrieben, nur nicht als Kriterium geschnitten: Umfang Zeile 83, Entscheidungen 3 und 21, `docs/architecture.md`, Tabelle der Regionen („Nutzer heute Seiten, Listen … und Feldinhalte je Dateiendung, mehr mit einem eigenen Plan“). (2) Die Wirkung ist nicht bis zum Ende verfolgt: Das Manifest trägt keinen Lader. Der Renderer-Teil eines Nutzers entsteht in `extensions/user-slots.ts` (`userSlotOf`), der nur bekannte Behälter füllt, und kein Ticket reicht dort `views` durch. Ein angemeldeter Ersatz ohne Lader fiele nach A18 auf die eingebaute Ansicht zurück. „Kann die Seite Kosten ersetzen“ ist damit nicht belegt. (3) Keine neue Rechteausweitung, wie der Prüfer selbst sagt. Je ein Kriterium in 21 und 30 reicht, vor Stufe 1.

### Q2 · P1

**Stelle:** Plan Zeile 329, `ViewExposed`: „leave(): Promise<LeaveDecision | 'stay'> // nur beim Schließen“, gegen Zeile 336: „ADR 0049 zeichnet höchstens zwei Tabs“; A16; Tickets 23 und 66 (`frame/view-transitions.ts` → `leave`)

**Befund:** Die Rückfrage hängt an der gezeichneten Komponente (`expose`). Für Titel und Status hat der Entwurf erkannt, dass nicht gezeichnete Inhalte keine Komponente haben, und `describe` in den Renderer-Teil gelegt. Für `leave` fehlt dieser Schritt. Offen ist auch, ob `leave` beim Schließen des Fensters, beim Beenden und beim Abschalten der Erweiterung gerufen wird, und was gilt, wenn es wirft oder nie antwortet.

**Folge:** Ein hinterer Tab mit einer geänderten Datei wird geschlossen, ohne dass jemand gefragt werden kann. Entweder geht der Text ohne Frage verloren, oder der Rahmen behält neben dem Vertrag den alten Weg über den Editor-Store und verfehlt A1.

**Beleg:** Heute bleibt der Wächter einer abgehängten Datei im Store: `src/renderer/src/stores/editing.ts` („Entwürfe in Feldern, deren Tab gerade hinten steht: Ihr Wächter bleibt in `guards`“) und `src/renderer/src/explorer/parked-drafts.ts` („So fragen Schließen des Tabs und des Fensters nach ihr wie nach einer montierten“). Fensterschluss und Beenden laufen über `editing.addLeaveCheck` (`stores/leave-guards.ts`).

**Vorschlag:** `leave(params)` und ein `unsaved(params)` in den `ViewPart` neben `describe` legen (liest Stores, gilt auch ohne Zeichnung). Im Vertrag die vier Anlässe nennen: Tab, Feld, Fenster oder App, Abschalten. Wirft die Rückfrage, gilt „bleibt“ mit einem Hinweis. Ticket 23 bekommt ein Kriterium: hinterer Tab mit ungespeicherter Datei, Schließen fragt.

**Gegenprüfung:** Hält. `leave()` steht nur in `ViewExposed`, also an der gezeichneten Komponente. Derselbe Entwurf begründet `describe` damit, dass ADR 0049 höchstens zwei Tabs zeichnet. Heute bleibt der Wächter eines hinteren Tabs eingetragen (`stores/editing.ts:51`, `explorer/parked-drafts.ts`), und das Beenden fragt über `addLeaveCheck` (`stores/leave-guards.ts:66`). Ticket 23 und `research/importe-ohne-stufe.md` (Nr. 26) ziehen nur den Typ `LeaveDecision` um und nennen den nicht gezeichneten Fall nicht. Kein P0: Der heutige Weg über den Store besteht weiter, bestehende Tests schützen ihn (A21), und die Ergänzung des Vertrags ist klein.

### Q3 · P1

**Stelle:** Plan Zeilen 298 bis 304, `ViewPart` (`load`, `describe`, `kept`, `candidates`, `head`); Tickets 27, 34, 36

**Befund:** Der Vertrag hat keinen Weg, gemerkte Angaben auf den Stand von heute zu bringen. Heute entscheidet das der Rahmen mit Fachwissen: Eine Session bekommt ihre neue ID oder wird Leseansicht, eine archivierte fällt weg, eine Shell bleibt nur, solange das Fenster sie hat, eine fehlende Datei fällt weg. Zurück und Vor überspringen gelöschte Epics, Features, Tickets und Arbeitsstände. Weder Tickets noch `research/importe-ohne-stufe.md` nennen diese Regeln.

**Folge:** Entweder behält der Rahmen die Importe aus Sessions, Terminal und Kosten (A1, Ticket 63 verlangt leere Listen), oder die Regel entfällt. Dann öffnet nach dem Neustart eine alte Session-ID oder eine tote Shell als gültiger Inhalt. „Gibt es nicht mehr“ (heute: Feld fällt weg) und „meldet niemand an“ (A10: nie gelöscht) sind im Vertrag nicht zu unterscheiden.

**Beleg:** `resolveWith` in `src/renderer/src/frame/layout-memory.ts`, `resolvers` und `PageFacts` in `src/renderer/src/frame/pages.ts:49-87`. Die Ausgangslisten führen `frame/layout-memory.ts` → `shared/session.ts` und `stores/layout-memory.ts` → `stores/terminals.ts`, `stores/shells.ts`. Suche nach `resolveWith`, `PageFacts` und `featureExists` in Tickets, `research/` und Plan: kein Treffer.

**Vorschlag:** `ViewPart` um `resolve?(params): P | 'gone' | 'unknown'` ergänzen (`unknown`: Liste noch nicht geladen, Feld bleibt mit seiner Referenz). Der Rahmen schließt nur bei `gone`. Je ein Kriterium in 27 (Verlauf), 34 (Felder) und 36 (rechte Leiste).

**Gegenprüfung:** Hält. `resolveWith` in `frame/layout-memory.ts` gibt einer Session ihre neue ID, macht sie zur Leseansicht oder lässt sie weg und behandelt Shells und fehlende Dateien. `resolvers` und `PageFacts` in `frame/pages.ts` tun das für Zurück und Vor. Im Vertrag deckt das kein Feld: `kept` nennt, was lebt, `describe` nur Titel und Status. Die Suche in Tickets, `research/` und Plan findet die Regeln nicht; Ticket 34 nennt `layout-memory.ts` nur als geteilte Datei. A10 („nie gelöscht“) sagt nicht, wie sich „gibt es nicht mehr“ von „meldet niemand an“ unterscheidet. Das betrifft den Vertrag, der in Stufe 1 entsteht.

### Q4 · P2 (Prüfer: P1)

**Stelle:** A18 (Zeile 110) und `ViewFailure` im Entwurf: „'load-failed' | 'render-failed' | 'extension-off' | 'safe-start'“; Ticket 24

**Befund:** Die Gründe decken nur Laden und Zeichnen. Der Rahmen ruft aber `describe`, `candidates`, `kept`, `resolve`-artige Teile und die Funktionen aus `windowParts` (`state`, `follow`) selbst auf, auch für Inhalte, die niemand zeichnet. Was gilt, wenn eine davon wirft, steht nirgends. Offen ist auch, dass ein Fehler in einem Klick-Handler einer Ansicht kein Zeichenfehler ist und sie nicht abbauen darf.

**Folge:** Eine fehlerhafte `describe` wirft im Rendern von Tab-Leiste, Workspace-Liste oder leerer rechter Leiste, also im Rahmen selbst. Ein Fehler in einer Erweiterung nimmt dann Teile der Hülle mit, statt nur ihren Platz auf „nicht verfügbar“ zu setzen. Für `App.vue` träfe ein Fehler in `state` auch die Startseite.

**Beleg:** Aufrufstellen laut Entwurf: Zeile 336 („Workspace-Liste, ‚Feld verschieben‘ und Ansage“) und „Die leere rechte Leiste fragt `candidates('right')`“. Einen Fang für Fehler in Teilbäumen gibt es heute nicht: Im Renderer steht nur `app.config.errorHandler` (`src/renderer/src/main.ts:23`), `onErrorCaptured` hat keinen Treffer.

**Vorschlag:** Regel in A18: Der Rahmen ruft jede Funktion eines Renderer-Teils über eine Hülle, die fängt, einmal protokolliert und einen Ersatz liefert (Name der Art als Titel, kein Status, leere Liste). `render-failed` gilt nur für Setup und Zeichnen, nicht für Handler. Ticket 24 bekommt einen Test je Funktion: Sie wirft, der Rest des Fensters bleibt bedienbar.

**Gegenprüfung:** Die Lücke stimmt: A18 und `ViewFailure` decken nur Laden, Zeichnen, aus und abgesicherten Start. `describe`, `candidates`, `kept` und `state` ruft der Rahmen selbst; ein Fang für Teilbäume fehlt, es gibt nur `app.config.errorHandler` (`main.ts:23`). P1 ist zu hoch: Diese Funktionen liefern in diesem Plan nur Kern-Erweiterungen, also Code, den der Rahmen heute direkt importiert und der dort genauso werfen kann. Eine Verschlechterung ist es nicht. Der Punkt zu Klick-Handlern ist schon beantwortet, denn A18 sagt „wirft beim Zeichnen“. Als Hinweis für Ticket 24 richtig, Pflicht spätestens mit dem Plan der Nutzer-Erweiterungen.

### Q5 · P2 (Prüfer: P1)

**Stelle:** A18 („Erweiterung ist fehlgeschlagen oder abgeschaltet“ → „nicht verfügbar“) und Ticket 34 (critical): „nach dem Einschalten der Erweiterung zeigt es wieder seinen Inhalt“, gegen A19 (Zeile 111): „Das Abschalten einer Kern-Erweiterung bleibt, wie `plugins/leaving.ts` es heute regelt“ und A6, A21

**Befund:** Für das Abschalten bei offener Ansicht gelten zwei Regeln. Heute schließen die Felder mit dem Hinweis „X ist aus: Felder geschlossen“, und eine offene Seite wechselt zum Raster. A18 lässt den Platz stehen und zeigt „nicht verfügbar“. Dazu prüft `leaving.ts` nur Dateien (`content.kind === 'file'`); Ansichten ohne Datei in `pane`, `right` und `main` erfasst es nicht. Kein Ticket führt `leaving.ts` oder `use-closing-pane-kinds.ts` nach, wenn `paneKinds` zu `views` mit `files` wird.

**Folge:** Schließt das Feld wie heute, ist der Eintrag nach dem nächsten Schreiben weg, und das Wiedereinschalten bringt nichts zurück. Bleibt es stehen, bricht ein bestehender Test und damit A21. Wer Ticket 24 oder 34 baut, entscheidet das nebenbei.

**Beleg:** `src/renderer/src/plugins/index.ts:82-86` (`closePages`), `src/renderer/src/plugins/leaving.ts` (`panesOfPlugin`), `src/renderer/src/composables/use-closing-pane-kinds.ts`. Gebunden durch `tests/unit/renderer/src/plugins/pane-kinds-closing.node.test.ts:52-54` („Ansicht-Probe ist aus: Felder geschlossen“) und `docs/erweiterungs-api.md:98`.

**Vorschlag:** Entscheidung nötig. Empfehlung: Bewusstes Abschalten im laufenden Fenster schließt nach der Rückfrage wie heute (A6, A21 halten). „Nicht verfügbar“ mit `extension-off` gilt für Gemerktes, das beim Öffnen niemand anmeldet. Das Kriterium in 34 entsprechend fassen und `leaving.ts` auf alle Ansichten der Erweiterung ausdehnen (Ticket 23 oder 35).

**Gegenprüfung:** Die Formulierungen reiben sich, die Entscheidung liegt aber vor. A19 sagt: „Das Abschalten einer Kern-Erweiterung bleibt, wie `plugins/leaving.ts` es heute regelt“; A6 und A21 binden den Test `pane-kinds-closing.node.test.ts`. Bewusstes Abschalten im laufenden Fenster schließt also weiter. „Nicht verfügbar“ bleibt für Gemerktes, das beim Öffnen niemand anmeldet; so lässt sich auch Ticket 34 lesen und mit „vor und nach dem Anmelden“ prüfen. Eine neue Entscheidung ist nicht nötig. Die 15 neuen Erweiterungen sind fest und gar nicht abschaltbar. Übrig bleibt ein Hinweis: das Kriterium in 34 klarer fassen und `leaving.ts` samt `use-closing-pane-kinds.ts` in Ticket 35 als geteilte Dateien nennen.

### Q6 · P1

**Stelle:** ADR 0060 Zeile 47: „Zurück geht es bis dahin ohne Verlust gespeicherter Daten: Die App schreibt weiter die heutigen Namen“; Plan Zeile 281: „stored?: string // der Name, den die App heute speichert“; A3, A10, Umfang Zeile 86; Ticket 34

**Befund:** Drei Dinge sind offen. (a) Was wird für eine Ansicht ohne heutigen Namen geschrieben, und wird sie überhaupt gemerkt? Heute merkt die App drei von neun Feldarten; die Probe aus A14 soll gemerkt werden, hat aber keinen heutigen Namen. Die zweite Prüfung stellte die Frage (`anforderungen` 6), eine Antwort steht nicht im Plan. (b) Ein Name führt nicht zu genau einer Ansicht: `session` steht für Terminal und Leseansicht (`reading`), `file` für Vorschau, Canvas und Diagramme. (c) Gemerkte Seiten liegen in `src/shared/contract/stored-tabs.ts`. Diese Datei nennt weder der Umfang noch ein Ticket, und ihr Schema kennt nur feste Angaben.

**Folge:** Sobald eine neue Art geschrieben wird, verwirft eine ältere App den ganzen Tab, nicht nur das Feld, und überschreibt den Eintrag bei der nächsten Änderung. Der Satz im ADR stimmt dann nicht. Bei einer Seite mit eigenen Angaben bleibt der Name erhalten, die Angaben gehen beim ersten Schreiben still verloren (gegen A10).

**Beleg:** `storable` in `src/renderer/src/frame/layout-memory.ts`. `content` in `src/shared/contract/stored-layout.ts` ist ein geschlossenes `v.variant`. `rememberedTabs` in `stored-tabs.ts:222` gibt für einen ungültigen Tab `[]` zurück („ein kaputter Tab fällt weg“). `page` in `stored-tabs.ts:73` ist ein `v.object`, das andere Felder streicht; `restoredPage` in `frame/tab-memory.ts` gibt für unbekannte Seiten `undefined`.

**Vorschlag:** Im Plan festlegen: Ohne `stored` wird eine Ansicht nicht gemerkt, die sechs heutigen Arten bleiben also ungemerkt. Wer neu gemerkt werden will, nennt einen eigenen Namen. `stored` führt zusammen mit einem Merkmal (`reading`, Endung) eindeutig zur Typ-ID. `stored-tabs.ts` in Umfang, A10 und Ticket 27 aufnehmen. Den Satz im ADR einschränken: „ohne Verlust, solange keine neue Art gemerkt ist“; sonst fällt in einer älteren App der betroffene Tab weg.

**Gegenprüfung:** Hält im Kern. Die zweite Prüfung (`anforderungen` 6) fragte, welche Arten gespeichert werden und wer das je Art erklärt; die Entscheidungen 50 und 51 beantworten das nicht. Für Ansichten ohne heutigen Namen fehlt die Regel, obwohl A14 und Ticket 38 eine solche gemerkt sehen wollen und Ticket 36 in `rightContent` die Typ-ID annimmt, während Entscheidung 51 sie nur als Schlüssel des Registers zulässt. Belegt ist auch: `content` in `stored-layout.ts` ist ein geschlossenes `v.variant`, `rememberedTabs` lässt einen ungültigen Tab ganz weg, und das Seitenschema in `stored-tabs.ts` streicht fremde Angaben, ohne in Umfang, A10 oder einem Ticket zu stehen. Abgeschwächt: Ein Verlust in einer älteren App tritt erst ein, wenn eine ausgelieferte Erweiterung eine neue Art merkt; bis Stufe 3 tut das nur die Probe im Test. Eine unbekannte Seite im Tab deckt Ticket 27 schon ab, nur ihre Angaben nicht.

### Q7 · P1

**Stelle:** Plan Zeile 270: „Nutzer-Erweiterungen verlieren nichts: Sie tragen heute nur zu 7, 8, 12 und 24 bei“; Tabelle „Ziel je Art von Beitrag“ Nr. 1, 7, 12; A3: „zwei gleiche IDs lassen den Start der zweiten Erweiterung scheitern“; Tickets 27, 28, 35

**Befund:** Seiten, Listen und Inhaltsarten werden Ansichten in einem gemeinsamen Register. Ausgelieferte Nutzer-Erweiterungen melden sie weiter über `contributes.pages`, `ribbonAreas` und `paneKinds` an. Kein Ticket beschreibt, wie sie ins Register kommen. Bisher sind das drei getrennte Namensräume, alle mit der Form `<id>.<name>`; im Register fallen sie zusammen.

**Folge:** Eine gültige Erweiterung mit der Seite `notizen` und dem Bereich `notizen` erzeugt zweimal `<id>.notizen` und startet nach dem Update nicht mehr. Fehlt der Übergang, verschwinden ihre Seiten, Listen und Feldansichten, sobald `MainPages.vue`, `SidePanel.vue` und `LayoutPane.vue` nur noch das Register lesen. Es ginge keine `expect`-Zeile verloren, die den gleichen Namen prüft.

**Beleg:** `src/renderer/src/extensions/user-slots.ts` (`containersOf`, `nameIn(plugin, own)`) und `user-pane-kinds.ts`. `ribbonIssues` in `src/shared/extension-api/manifest.ts:262-267` verbietet gleiche Namen von Seite und Bereich nicht. `isUserPage` in `frame/pages.ts:25-28` zeigt solche Seiten heute über `ExtensionPage.vue`. Suche nach `user-slots` in den Tickets: kein Treffer.

**Vorschlag:** Im Entwurf eine Zeile „Herkunft Manifest“: Der Host leitet aus den drei bestehenden Feldern Ansichten ab und vergibt bei gleichem Namen eindeutige Typ-IDs (etwa Seite `<id>.<name>`, Liste `<id>.<name>-list`); die gemerkten Werte bleiben. Kriterium in 27, 28 und 35: Eine Nutzer-Erweiterung mit gleichem Namen für Seite, Bereich und Inhaltsart zeigt alle drei wie vorher.

**Gegenprüfung:** Hält. Der Plan macht `pages`, `sidebarLists` und `paneKinds` zu Ansichten und sagt nur „Nutzer-Erweiterungen verlieren nichts“, weil keine ihrer Arten Fähigkeit wird. Wie ihre Beiträge aus `user-slots.ts` und `user-pane-kinds.ts` ins Register kommen, steht weder im Entwurf noch in 21, 27, 28 oder 35. Gleiche Namen für Seite, Bereich und Inhaltsart sind heute gültig, `ribbonIssues` verbietet sie nicht. Abgeschwächt: Der Zusammenstoß der IDs entsteht nur bei naiver Ableitung. Ganz verschwundene Seiten verstießen gegen A6, aber gleiche Namen enthält weder die Vorlage noch eine der gesichteten Fixtures unter `fixtures/erweiterungen/*/`; dort finge wohl kein bestehender Test den Fall. Die Regel gehört in Stufe 1, weil Ticket 27 die Seiten umstellt.

### Q8 · P2 (Prüfer: P1)

**Stelle:** Plan Zeile 364: „windowStack?: { load: () => Promise<{ default: object }> } // Entscheidung 66, heute `agent-access`“; Ticket 72

**Befund:** Der Stapel erscheint heute nur, wenn etwas darin steht. Dafür liest `OperationStack.vue` den Store des Agentenzugriffs und lässt ihn folgen. Der Behälter hat nur einen Lader, keine Angabe, ob gerade etwas zu zeigen ist. Für `windowParts` hat der Entwurf diese Angabe (`state`). Ladefehler sind für diesen Platz nicht geregelt: A18 gilt für Ansichten, der Stapel ist keine.

**Folge:** Ohne eigene Angabe bleibt der Stapel bei einer wartenden Freigabe geschlossen, wenn sonst kein Hinweis da ist, oder er steht immer leer da. Scheitert der Lader, „fehlt nur ihr Beitrag“ (Ticket 72): Der Agent wartet, und der Nutzer erfährt von der Freigabe nichts.

**Beleg:** `src/renderer/src/components/frame/OperationStack.vue:36-37`: `useFollowers([{ follow: () => access.follow() }])` und `shown = … || access.access.requests.length > 0`; nach #351 (`8ca2230b5`) `|| access.waiting`.

**Vorschlag:** `windowStack` um `shown(): boolean` ergänzen (liest den Store, wie `state` in `windowParts`), das Folgen über `followers`. Ticket 72: Test „wartende Freigabe ohne andere Hinweise öffnet den Stapel“ und „Lader scheitert bei wartender Freigabe: Ein Hinweis mit Wort und ‚Erneut versuchen‘ steht da“.

**Gegenprüfung:** Die Beobachtung stimmt: `OperationStack.vue:36-37` öffnet den Stapel über den Store des Agentenzugriffs, nach #351 über `access.waiting` (`8ca2230b5`, Zeile 41); `windowStack` hat nur `load`. P1 ist zu hoch. Das betrifft allein Ticket 72 in Stufe 4, hinter dem Halt in 39, nicht die nächste Phase. Ticket 72 verlangt als critical, dass eine Anfrage „erscheint, sich beantworten lässt und angesagt wird wie vorher“, der Fehler fiele dort also auf. Die Form ist im Entwurf ausdrücklich ein Vorschlag, und ein Feld `shown` lässt sich ohne Folgen ergänzen. Offen bleibt der gescheiterte Lader bei wartender Freigabe („fehlt nur ihr Beitrag“); das gehört als Hinweis ins Ticket.

### Q9 · P2

**Stelle:** A10: „Dafür werden die Schemata … offen; der Hauptprozess speichert weiter nur“; Tickets 29 und 34

**Befund:** Der Plan nennt keine Grenzen für das, was das offene Schema annimmt. Heute prüft der Vertrag Pfade (relativ, ohne `..`), Längen, IDs und die Zahl der Felder. Offen ist, ob bekannte Arten streng bleiben und wie groß unbekannte Angaben sein dürfen. `ribbonHidden` nutzt dasselbe Listenschema wie `ribbonOrder` und fehlt in A10 und Ticket 29.

**Folge:** Beliebig große oder tiefe Angaben wachsen in `layouts.json`, und die Prüfung des Pfads wandert nebenbei vom Vertrag in die Oberfläche. Ein ausgeblendeter Bereich könnte nach dem Wiederkehren seiner Erweiterung sichtbar sein.

**Beleg:** `relativePath`, `MAX_STORED_PANES` und `countPanes` in `src/shared/contract/stored-layout.ts`; `src/shared/settings.ts:196-197`.

**Vorschlag:** In 34: Die drei heutigen Arten behalten ihr strenges Schema. Nur unbekannte Arten gehen durch, als reine JSON-Daten mit Grenze für Name, Größe und Tiefe; was darüber liegt, wird wie heute abgewiesen. In A10 und Ticket 29 `ribbonHidden` ergänzen.

**Gegenprüfung:** Stimmt. `stored-layout.ts` prüft heute Pfade (`relativePath`), Längen und die Zahl der Felder. A10 und Ticket 34 sagen nur „nimmt unbekannte Art an und gibt sie unverändert zurück“, ohne Grenze und ohne den Satz, dass bekannte Arten streng bleiben. `ribbonHidden` nutzt dasselbe `ribbonAreaList` wie `ribbonOrder` (`settings.ts:196-197`) und fehlt in A10, Entscheidung 50 und Ticket 29. Für Nutzer-Bereiche nimmt das Schema schon jeden Wert der Form an; betroffen sind nur Bereiche des Kerns. P2 passt.

### Q10 · P2

**Stelle:** A18 und Ticket 24: „mit `role` für die Ansage“

**Befund:** Wohin der Fokus geht, wenn eine fokussierte Ansicht beim Zeichnen ausfällt oder „Erneut versuchen“ gelingt, steht nicht da. Die erste Prüfung nannte den Fall (`anforderungen` 9, „Fokus und Ansage nach Tausch oder Ausfall“). Die Antwort stand in A19 und ist mit ihm gestrichen.

**Folge:** Der Fokus fällt auf das Dokument. Wer mit der Tastatur arbeitet, muss sich zum Feld zurücktasten.

**Beleg:** Plan Zeile 111 (gestrichen: „Danach liegt der Fokus auf der Überschrift der neuen Ansicht“); Ticket 24 hat kein Kriterium zum Fokus.

**Vorschlag:** Kriterium in 24: War der Fokus in der ausgefallenen Ansicht, geht er auf „Erneut versuchen“; nach Erfolg gilt `focus()` der Ansicht. War er anderswo, bleibt er dort.

**Gegenprüfung:** Stimmt. Die Antwort auf `anforderungen` 9 der ersten Prüfung stand in A19 und ist gestrichen. Ticket 24 nennt nur `role` für die Ansage, A8 und Ticket 22 regeln den Fokus nach dem Zeigen, nicht nach einem Ausfall. P2 passt.

### Q11 · P2

**Stelle:** ADR 0060 Zeile 24: „nur die Freigabe-Anfragen“; `docs/architecture.md:130`; `GLOSSARY.md:789` „(im Stapel die Freigabe-Anfragen)“

**Befund:** Entscheidung 93 nimmt den leisen Vorschlag eines Agenten in den Stapel auf. Plan (A2) und Ticket 72 sind nachgeführt, die drei Dokumente nicht.

**Folge:** Das ADR sagt zugleich, jede weitere Belegung brauche eine neue Entscheidung. Nach seinem Wortlaut wäre der Vorschlag ein Verstoß.

**Beleg:** Wortlaut der drei Stellen gegen Entscheidung 93 gelesen.

**Vorschlag:** Mit dem Urteil zu G5 in ADR, Zielarchitektur und Glossar nachtragen, im ADR auch Entscheidung 93 in die Liste der Quellen.

**Gegenprüfung:** Am Wortlaut geprüft: ADR 0060 („nur die Freigabe-Anfragen“, ohne Entscheidung 93 in der Quellenliste), `docs/architecture.md` (Tabelle der Regionen) und `GLOSSARY.md` („im Stapel die Freigabe-Anfragen“) sind nicht nachgeführt. Ticket 72 gleicht Architektur und Glossar mit Entscheidung 93 ab, das ADR nennt es nicht. P2 passt.

## Geprüft und nicht geprüft

JE MERKMAL (Modus plan: Hat der Entwurf eine Antwort und eine Grenze?)
- Sicherheit: nicht erfüllt. Wer Titelzeile, Stapel und `windowParts` füllen darf, steht fest (Entscheidungen 40, 66, 83, 93; Ablehnung per Test in den Tickets 41 und 72). Neue Fähigkeiten sind `core` (88, Ticket 62). Offen ist die Sperre für `views` und `replaces` aus fremden Manifesten (Q1). Einordnung: Das ist keine neue Rechteausweitung im engeren Sinn, denn ein Renderer-Teil erreicht `window.minimap` heute schon ganz (`docs/erweiterungs-api.md:9`).
- Zuverlässigkeit: nicht erfüllt. Ladefehler, Zeichenfehler, „aus“ und abgesicherter Start sind geregelt (A18, Ticket 24), ebenso der Ausfall von `settings` (Ticket 53). Lücken: Q2, Q4, Q5, Q8. Zwei Fenster: Beim Abschalten fragt `plugins/leaving.ts` jedes Fenster, beim Merken gilt der zuletzt geschriebene Stand (`layout-store.ts:4`). Der Plan ändert beides nicht, kein Befund.
- Datensicherheit: nicht erfüllt. Alte Stände lesen sich weiter (Tickets 27, 29, 34, 36, je critical). Lücken: welche Arten geschrieben werden und was eine ältere App damit macht (Q6), Auflösen gemerkter Inhalte (Q3), Schutzgrenzen des offenen Schemas (Q9).
- Leistung: erfüllt für den Entwurf. Laden erst beim Zeigen, `eager` nur Kern mit Testliste (A9, 71), `windowParts` in eigener Datei, damit `App.vue` nicht alle Teile zieht, `npm run budget` in den Tickets 22 und 41 und als Teil von `npm run check`; Grenze heute 375.000 Bytes plus 10 % (`scripts/quality/entry-budget.json`). Für Zeigen und Umhängen gelten 100 ms (89). Nicht geprüft: der heutige Wert des Einstiegs und der 100-ms-Wert, beide brauchen Bau oder laufende App; der Plan nennt den zweiten selbst als offen.
- Bedienbarkeit: erfüllt für Fokus, Esc, Ansage, Statuswort und beide Sprachen (A8, A16, A18, Tickets 22 bis 24, 26, 37), eine Lücke als P2: Fokus nach dem Ausfall (Q10).
- Verträglichkeit: erfüllt für bestehende Erweiterungen nur teilweise, darum nicht erfüllt: Der Weg der heutigen `pages`, `paneKinds` und Listen von Nutzern ins Register fehlt (Q7). Betriebssysteme, Anbieter, fremde Konfiguration: trifft nicht zu, der Entwurf berührt weder CLI-Aufrufe noch Pfade noch Agentenkonfiguration.
- Wartbarkeit: erfüllt. Grenze mit fallow und schrumpfenden Listen (A1, A13, A17, `.fallowrc.frame.jsonc`), Vertrag als reines Modul, Probe „Entfernen“ (67), Tests auf der untersten Ebene. Rest: Dokumente hinken Entscheidung 93 nach (Q11).

GEPRÜFT UND IN ORDNUNG
- Ersetzen: Vorgabe „nicht ersetzbar“, Tests in Sessions und Terminal, eingebaute Ansicht als Rückfall (A5, Ticket 30).
- Terminal: eine Instanz je Inhalt, belegt durch den Versuch in Ticket 12.
- Abgesicherter Start bleibt unverändert (52, Ticket 53).
- Rückweg bis Stufe 3 im Code: Die alten Namen von Seiten und Feldarten bleiben (51), Ausnahme Q6.

FRÜHERE BERICHTE
- Antworten nur teilweise umgesetzt: Zweite Prüfung `anforderungen` 11 (A20 öffnet Nutzern die Beiträge) → Q1. `anforderungen` 6 (welche Arten gespeichert werden) → Q6. Erste Prüfung `anforderungen` 9 (Fokus nach Ausfall), verschwunden mit dem gestrichenen A19 → Q10.
- Nicht erneut gemeldet: Messweise der 100 ms, Prüfung der Zone „neutral“ (Ticket 78).

METHODE UND GRENZEN
- Nur gelesen, alles auf `cb93f93a1`, `OperationStack.vue` und `define.ts` zusätzlich auf `8ca2230b5`. Kein Test, Bau oder E2E gestartet, keine Probedatei angelegt.
- Nicht einzeln geöffnet: die Umzugstickets der Stufe 5 außer 45, 46, 48, 53, 55, 58, 61; die Tickets 01 bis 11, 16 bis 20, 42, 47, 65, 67 bis 71, 73 bis 78, 81 und 82 nur per Suche oder gar nicht. #333 und #79 nicht gesondert geprüft.
