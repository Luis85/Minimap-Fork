# Planprüfung App-Rahmen, Sicht „sonderfragen“

Geprüft: `cb93f93a13ae558fa1bb66c23389668cbaf2995e`, 25. Dezember 2026. Ein Prüfer, ein Gegenprüfer. Die Stufe ist die nach der Gegenprüfung. Eine Empfehlung, kein Gate-Urteil; G2, G3 und G5 urteilt der Nutzer.

## Empfehlung des Prüfers (vor der Gegenprüfung)

Frage 1 (trägt der Ansichts-Vertrag alle Arten?): nicht erfüllt. Die 25 Arten dieses Baums haben alle ein Ziel, auf main (9f02c1e28) fehlt es für `boardEditor`, und an sechs Stellen ist der Vertrag zu knapp; alles lässt sich in den vorhandenen Typen ergänzen, ein neuer Mechanismus ist nicht nötig.
Frage 2 (Entscheidungen 83 bis 94 ohne Widerspruch?): nicht erfüllt. Keine der zwölf ist im Kern falsch, aber 80/91 verlangen in Stufe 1, was die Zieltabelle erst in Stufe 6 löst, 84 stößt gegen die Regel für `components/ui/`, und 83 und 93 stehen in A2, A20, ADR 0060, architecture.md und Glossar noch alt.
Frage 3 (ADR 0060 frei und widerspruchsfrei?): erfüllt. Die Nummer ist auf allen 89 Refs frei, kein Widerspruch zu ADR 0021 und 0049; nur ihre Zeile zum Stapel hinkt Entscheidung 93 nach.
Kein P0 gefunden. Das Gate-Urteil spricht der Nutzer.

## Befunde

### V1 · P1

**Stelle:** .scratch/oberflaechen-architektur/specs/app-rahmen-als-huelle.md:266: „#369 bringt zwei weitere Arten nach Maß mit“; A7 (Zeile 99): „Für jede Art von Beitrag aus `define.ts` nennt der Entwurf zu G5 das Ziel“

**Befund:** `boardEditor` aus #79 hat kein Ziel, weder in der Zieltabelle noch in einem Ticket. main (9f02c1e28) hat 28 Arten, der Plan nennt 25 und zwei weitere.

**Folge:** Nach dem Merge von main ist A7 nicht erfüllt. Ticket 62 (kein Beitrag nach Maß mehr in `define.ts`) trifft auf eine Art ohne Weg.

**Beleg:** 9f02c1e28: `boardEditor` in src/renderer/src/plugins/define.ts, Typ `BoardEditor` in src/renderer/src/frame/plugin-slots.ts. Anbieter ist plugins/canvas/index.ts:15, Leser sind nur components/whiteboard/WhiteboardHost.vue:48 und composables/use-whiteboard-to-editor.ts:34.

**Vorschlag:** Zeile in der Zieltabelle: Fähigkeit `whiteboard.board-editor`, einer, `OFFERED_BY: 'core'`, in Ticket 62 oder einem eigenen Ticket. Dabei festhalten, dass ihn ein `windowParts`-Overlay liest, das auch ohne Umgebung steht: Ohne Anbieter fehlt der Weg „in den Editor“.

**Gegenprüfung:** Belegt auf 9f02c1e28: `boardEditor` in plugins/define.ts:93, frame/plugin-slots.ts:149, Anbieter plugins/canvas/index.ts:15, Leser WhiteboardHost.vue:48 und use-whiteboard-to-editor.ts:34. Im Plan, in den Tickets und in der ADR kommt der Name nicht vor. Entscheidung 94 (gezählt wird beim Bau) beantwortet es nicht: A7 verlangt das Ziel je Art im Entwurf zu G5. Auf diesem Commit gibt es die Art noch nicht, sie kommt erst mit dem Merge von main; darum kein P0.

### V2 · P1

**Stelle:** app-rahmen-als-huelle.md, Abschnitt „Behälter nur für Kern-Erweiterungen“: `windowStack?: { load: () => Promise<{ default: object }> }`

**Befund:** Der Beitrag zum Stapel kann nicht sagen, dass er etwas zeigt, und erfährt nicht, ob unter ihm etwas steht. Beides braucht der Stapel heute. `windowParts.overlay` hat dafür `state`, `windowStack` nicht. Kleiner: `titleBar` kennt das `inert` von Remote Control bei offener Schublade nicht.

**Folge:** Entweder liest der Rahmen weiter den Store des Bereichs (gegen A1), oder der Stapel erscheint bei einer Anfrage nicht. Fällt `below` weg, kann ein Klick, der einem Vorschlag galt, eine Freigabe erteilen: Der Schutz von 600 ms greift dann nicht.

**Beleg:** OperationStack.vue auf 8ca2230b5: `shown = notices.stackShown || access.waiting`; auf 9f02c1e28 zusätzlich `requests.length > 0 || !!steering.suggestion`. `AccessRequests` bekommt `:below` für `SETTLE_MS`. composables/use-guest-freeze.ts:52 liest ebenfalls `requests.length > 0`. TitleBar.vue:108: `<RemoteControl :inert="drawerOpen" />`.

**Vorschlag:** `windowStack` um `state: () => { shown: boolean }` ergänzen (nach dem Muster `windowParts.overlay`), der Komponente `below` als Prop geben und `titleBar` ein `inert`. In Ticket 72 ein Kriterium: Eine Freigabe-Karte, die an die Stelle eines Vorschlags rückt, nimmt den ersten Klick wie heute nicht an.

**Gegenprüfung:** `windowStack` im Plan (Zeile 364) hat nur `load`. OperationStack.vue rechnet `shown` heute aus `access` und auf main zusätzlich aus `steering.suggestion`; use-guest-freeze.ts liest die Anfragen ebenfalls. `windowParts.overlay` hat `state`, der Stapel nicht. Einschränkung zur Folge: Fällt `below` weg, greift der Schutz von 600 ms bei einer neuen Karte weiter, weil AccessRequests.vue auch `key` beobachtet. Er fehlt nur, wenn ein Hinweis darunter die Karte an die Stelle des Vorschlags schiebt. Das `inert` von Remote Control (TitleBar.vue:108) ist belegt, aber nebensächlich, der Rahmen kann es an der Hülle setzen.

### V3 · P1

**Stelle:** app-rahmen-als-huelle.md, Abschnitt „Ansichts-Vertrag“: `FrameApi { navigate … showRight … shown … announce }`, vergeben nur über `ViewProps.frame`

**Befund:** Der leise Vorschlag eines Agenten führt den Nutzer zu einer Ansicht. Er braucht dafür mehr, als die schmale API bietet, und bekommt sie gar nicht: Sie geht nur an Ansichten, nicht an `windowStack`, `followers` oder Dialoge. Dasselbe gilt für den Mitläufer, der die gezeigte Ansicht an die Agenten-API meldet.

**Folge:** `agent-access` und `sessions` importieren weiter Stores des Rahmens. A17 und Ticket 55 (Dateien des Bereichs nutzen die schmale API) lassen sich so nicht erfüllen.

**Beleg:** 9f02c1e28: stores/agent-steering.ts und composables/use-steered-views.ts nutzen einen Wechsel mit `quiet`, `valid` und `onCommit` (`NavigateHow` in frame/view-transitions.ts), Verlauf zurück, `overlays.covered`, `dialogs.question` und `drag.dragging`. stores/page-context.ts liest `view.view`, `view.panes` und `viewPanes.maximized` und ordnet jeder Art von Inhalt ein Subjekt zu; `ViewFacts` hat dafür kein Feld. Ticket 25 schließt Fokus, Esc, Verlauf und Tabs aus der API aus.

**Vorschlag:** Im Entwurf festlegen, wie Beiträge ohne Ansicht die `FrameApi` bekommen, und den leisen Wechsel aufnehmen, etwa `suggest(to)` mit dem Ergebnis gezeigt, abgelehnt oder zurück. Der Rahmen prüft dabei selbst Überlagerung, Frage und Ziehen. Für die Meldung an Agenten ein Feld in `ViewFacts` oder eine benannte Ausnahme, abgestimmt mit `viewSubjectSchema` (Umbau).

**Gegenprüfung:** Der Kern stimmt: `navigate` kennt keinen stillen Wechsel, und stores/agent-steering.ts auf main nutzt `overlays`, `dialogs`, `drag` und `view`; `overlays` und `drag` führt classes.json als Rahmen. Ticket 55 verlangt für alle Dateien des Bereichs die schmale API, Ticket 25 schließt Verlauf und Tabs aus ihr aus. Überzogen ist „bekommt sie gar nicht“: Ticket 25 baut eine API mit Exporten, die auch Nicht-Ansichten importieren könnten. Der Entwurf nennt aber nur den Weg über `ViewProps.frame`; das ist zu klären. Die Namen `valid` und `onCommit` stehen in `NavigateHow`, der Vorschlag selbst nutzt `quiet` mit `mayShow` und `refused`.

### V4 · P1

**Stelle:** app-rahmen-als-huelle.md, `ViewExposed`: „leave(): Promise<LeaveDecision | 'stay'> // nur beim Schließen, nie beim Wechsel des Tabs (A16)“

**Befund:** Der Wächter einer Seite braucht heute das Ziel des Wechsels und eine synchrone Auskunft, ob etwas ungespeichert ist. Beides fehlt. Offen bleibt auch, ob das Ersetzen einer Seite im selben Tab als Schließen zählt.

**Folge:** Beim Wechsel innerhalb desselben Workflows käme eine Rückfrage, die es heute nicht gibt (gegen A6). Stiller Wechsel und Fensterschließen können nicht wissen, ob sie fragen müssen. Unklar ausgelegt, geht beim Ersetzen Ungespeichertes ohne Frage verloren.

**Beleg:** stores/leave-guards.ts:20 bis 32: `guardPage(guard(next), protects)`. use-workflow-library.ts fragt bei gleichem Workflow nicht. plugins/leaving.ts und `editing.addLeaveCheck` nutzen die synchrone Auskunft. Auf 9f02c1e28 nutzt auch die Seite Whiteboards `guardPage` (use-whiteboard-sync.ts:42).

**Vorschlag:** `leave(next?)` und `unsaved(): boolean` in `ViewExposed`. Dazu ein Satz im Vertrag: Schließen heißt Tab zu, Ersetzen des Inhalts im selben Tab, Abschalten der Erweiterung und Schließen des Fensters. Das passt zu ADR 0049, weil der Wechsel zwischen Tabs weiter nie fragt.

**Gegenprüfung:** Belegt: leave-guards.ts übergibt dem Wächter `next` und führt `protects` synchron; use-workflow-library.ts fragt bei gleichem Workflow nicht. `ViewExposed.leave()` hat weder Ziel noch synchrone Auskunft. Ticket 23 prüft nur „Wechsel ohne Frage, Schließen mit Frage“. ADR 0049 lässt den losen Tab seinen Inhalt ersetzen; ob das als Schließen zählt, sagen weder Plan noch Ticket. Der Vertrag wird in Stufe 1 gebaut, also gehört es davor.

### V5 · P1

**Stelle:** app-rahmen-als-huelle.md, Zieltabelle Zeile 7: „`sidebarLists` … Ansicht, Region `left` | 28“; `ViewPart.head`: „ihr Teil im Kopf von Feld oder Seitenleiste“

**Befund:** Der Kopf der linken Leiste steuert heute die Liste: Knopf „+“ mit Menü, auf main dazu Suche und Weg zur Übersicht. `ViewExposed` kennt nur `focus`, `escape` und `leave`. `head` ist eine eigene Komponente ohne beschriebenen Bezug zur gezeigten Liste.

**Folge:** Ticket 28 müsste den Weg zwischen Kopf und Liste beim Bau erfinden, oder der Rahmen kennt die Methoden der Listen weiter nach Maß.

**Beleg:** composables/use-plugin-lists.ts: auf cb93f93a1 schon `showAddMenu` und `addMenu`; auf 9f02c1e28 zusätzlich `search { open, toggle }` und `overviewLink { back, open }`. Die Seite Whiteboards nutzt `popup: 'dialog'`, `search` und `overviewLink`.

**Vorschlag:** Entweder: `head` bekommt dieselben Props wie die Ansicht und teilt den Zustand über den Store des Bereichs, dann zeichnet der Bereich „+“ und Lupe selbst. Oder: `ViewExposed` bekommt wahlweise `add(opener)` und `search()`. Empfehlung: der erste Weg, weil der Rahmen dann nichts Neues kennt.

**Gegenprüfung:** Belegt, mit falscher Fundstelle: use-plugin-lists.ts gibt es auf cb93f93a1 nicht, `showAddMenu` und `addMenu` stehen dort in SidePanel.vue:104 bis 110. `search` und `overviewLink` kommen erst mit main. Für „+“ und Lupe genügt der vorhandene Platz `head` mit dem Store des Bereichs, es fehlt nur der Satz dazu. `overviewLink` deckt `head` nicht: Den Namen des Bereichs als Knopf zur Übersicht zeichnet der Rahmen in SidebarHeading.vue. Weil es den Vertrag betrifft, bleibt es P1.

### V6 · P1

**Stelle:** app-rahmen-als-huelle.md, `aside?: string // Typ-ID ihrer rechten Leiste (früher `pageAside`)` und Abschnitt „Rechte Leiste“

**Befund:** Die rechte Leiste des Studios nimmt den gemerkten Inhalt des Rahmens (Session oder Shell) unter ihre Reiter auf und muss wissen, ob dort etwas liegt. Der Vertrag kennt nur Zeigen und vorübergehendes Verdecken.

**Folge:** Ticket 36 kann `pageAside` nicht gleichwertig ablösen: Im Studio fiele der Reiter mit der gemerkten Session weg, oder der Rahmen behält einen Sonderweg.

**Beleg:** RightSidebarContent.vue:34 bis 40 und :118: `StudioPageAside.vue` bekommt die Prop `occupied` und einen Slot, in dem der Rahmen seinen gemerkten Inhalt zeichnet.

**Vorschlag:** Im Abschnitt „Rechte Leiste“ festlegen: Eine Ansicht aus `aside` bekommt `occupied` und bettet den gemerkten Inhalt über den Platz `nested` ein, den der Vertrag schon kennt. In Ticket 36 ein Kriterium dafür.

**Gegenprüfung:** Belegt: RightSidebarContent.vue übergibt der `pageAside` `occupied` und einen Slot mit dem gemerkten Inhalt, StudioPageAside.vue:15, :20 und :25 nutzt beides. Der Abschnitt „Rechte Leiste“ kennt nur Merken und vorübergehendes Verdecken; Ticket 36 erwähnt `aside` nicht. `nested` steht im Vertrag, aber eine Ansicht erfährt nicht, welcher Inhalt gemerkt ist.

### W1 · P1

**Stelle:** app-rahmen-als-huelle.md:494 (Entscheidung 80): „Ohne das Register aus Stufe 1 lässt er sich nicht lösen … Ticket 21 streicht die Zeile“; :505 (Entscheidung 91); dagegen :266: „werden die Fähigkeit `workflows.autopilots` … (Ticket 62)“

**Befund:** Ticket 21 (Stufe 1) soll den Import `frame/plugin-slots.ts` → `autopilot-template.ts` streichen. Aufgelöst wird der Behälter `autopilotTemplates` laut Zieltabelle aber erst mit Ticket 62 in Stufe 6. Der Entwurf nennt keinen Weg für Stufe 1. Auf diesem Commit hat Ticket 21 außerdem kein Kriterium zu 80 und 91.

**Folge:** Ticket 21 kann sein Kriterium nicht erfüllen, oder der Schreiber umgeht den Typ, etwa mit einem Cast oder `object`, und verliert die Prüfung.

**Beleg:** Kommentar in Ticket 21 auf 8ca2230b5 (MAIN333-1) sagt selbst, das Ansichtsregister allein löse den Import nicht, das tue erst Ticket 62, und den Weg lege der Entwurf aus Ticket 13 fest. Der Entwurf tut das nicht.

**Vorschlag:** Entweder die Fähigkeit `workflows.autopilots` in Ticket 21 vorziehen, oder das Kriterium samt Zahl der Liste nach Ticket 62 verschieben und in Entscheidung 80 und 91 nachtragen. Empfehlung: verschieben. Der Import steht mit Zahl auf der Ausgangsliste und schadet bis dahin nicht.

**Gegenprüfung:** Echter Widerspruch zwischen Stellen, kein Einwand gegen die Entscheidung: 80 und 91 legen die Streichung in Ticket 21 (Stufe 1), die Zieltabelle löst `autopilotTemplates` erst mit Ticket 62 (Stufe 6). Der Kommentar MAIN333-1 in Ticket 21 auf 8ca2230b5 verweist für den Weg auf den Entwurf aus Ticket 13, und der nennt keinen. Auch 7e0fd3d66 ändert nur den Wortlaut zur Zahl. Ticket 21 ist das erste der nächsten Phase. Ob verschoben wird, entscheidet der Nutzer.

### W2 · P2 (Prüfer: P1)

**Stelle:** app-rahmen-als-huelle.md:498 (Entscheidung 84): „`WorkflowDialog.vue` und `StartSessionToggle.vue` ziehen nach `ui/`“; docs/architecture.md:432: „Bausteine, die mehrere Bereiche benutzen und die keinen Store kennen“

**Befund:** `StartSessionToggle.vue` liest den Store `startup`. Nach dem Umzug verletzt es die Regel für `components/ui/`. Ticket 64 nennt das nicht.

**Folge:** Der Umzug bricht eine geschriebene Schichtregel, oder der Schreiber baut die Komponente ungeplant um.

**Beleg:** StartSessionToggle.vue, Zeilen 10 und 24: Import und Aufruf von `useStartupStore`.

**Vorschlag:** In Ticket 64 ergänzen: Die Komponente bekommt den Stand der Prüfung als Prop, die Aufrufer lesen den Store. Entscheidung 84 bleibt damit unverändert.

**Gegenprüfung:** Sachlich richtig: StartSessionToggle.vue importiert `useStartupStore`, docs/architecture.md:432 verlangt Bausteine ohne Store, und heute importiert keine Datei in `components/ui/` einen. Entscheidung 84 und Ticket 64 sagen nichts dazu. Herabgestuft: Es ist ein kleiner Umbau zu einer Prop in Ticket 64, das erst nach Ticket 39 kommt. Vertrag, Stufe 1 und Gate hängen nicht daran.

### W3 · P2 (Prüfer: P1)

**Stelle:** app-rahmen-als-huelle.md:94 (A2): „Überlagerungen (Dialoge über den bestehenden Behälter)“; :112 (A20): „Jede neue Art von Beitrag (`views`, `replaces`, Regionen) ist als Daten in einem Manifest ausdrückbar“

**Befund:** A2 kennt `windowParts` nicht (Whiteboard als Überlagerung, Mitläufer der Konten), obwohl Entscheidung 83 A2 als betroffen nennt. A20 nennt als Ausnahme nur die Fähigkeiten, obwohl Entwurf und ADR 0060 auch Titelzeile, Stapel und `windowParts` ausnehmen. Entscheidung 19 („Überlagerungen bekommen keine neuen Beiträge“) hat dazu keinen Nachtrag.

**Folge:** Nach dem Wortlaut verlangt A20 einen Manifest-Test für Teile, deren Manifest der Entwurf ablehnt. Bau und Prüfung lesen Gegensätzliches.

**Beleg:** Entwurf: „Beide und `windowParts` haben keine Form im Manifest … benannte Ausnahme von A20“. ADR 0060 führt vier Ausnahmen in einer Tabelle.

**Vorschlag:** A2 um die Fensterliste mit Quelle 83 ergänzen, A20 um die drei Behälter, Entscheidung 19 um einen Nachtrag. Nur Wortlaut, keine neue Entscheidung.

**Gegenprüfung:** A2 und A20 sind im Wortlaut nicht nachgeführt, das stimmt. Die Antwort steht aber im selben Dokument: Der Abschnitt „Behälter nur für Kern-Erweiterungen“ nennt Titelzeile, Stapel und `windowParts` ausdrücklich als „die benannte Ausnahme von A20“, ebenso die Tabelle in ADR 0060; docs/architecture.md nennt das Whiteboard bei den Überlagerungen. Die Tickets 41 und 72 prüfen die Ablehnung im Manifest. Es ist also nur Wortlaut nachzuziehen, ohne Gefahr eines falschen Baus.

### W4 · P1

**Stelle:** docs/adr/0060-app-rahmen-als-reine-huelle.md, Tabelle der Ausnahmen: „Behälter für den Stapel des Fensters | nur die Freigabe-Anfragen“; docs/architecture.md:130; GLOSSARY.md:789: „(im Stapel die Freigabe-Anfragen)“

**Befund:** Entscheidung 93 lässt auch den leisen Vorschlag eines Agenten zu. Die drei Dokumente und Entscheidung 66 stehen noch im alten Wortlaut. Ticket 72 führt architecture.md und Glossar nach, die ADR nicht. Seine Kriterien 2 und 3 prüfen nur die Freigabe-Anfragen.

**Folge:** Nach der ADR wäre der Vorschlag im Stapel verboten: Sie verlangt für Neues dort eine neue Entscheidung. Den Umzug des Vorschlags prüft kein Kriterium.

**Beleg:** ADR 0060, Folgen: „Wer etwas in Titelzeile, Stapel oder `windowParts` stellen will, braucht eine neue Entscheidung.“ A2 und die Behältertabelle im Plan nennen den Vorschlag schon.

**Vorschlag:** ADR 0060 jetzt nachziehen (Tabelle und Kopf mit Entscheidung 93), Nachtrag an Entscheidung 66. In Ticket 72 die Kriterien 2 und 3 auf den Vorschlag erweitern.

**Gegenprüfung:** Belegt: ADR 0060 sagt „nur die Freigabe-Anfragen“ und nennt Entscheidung 93 im Kopf nicht, docs/architecture.md:130 und GLOSSARY.md ebenso. Ticket 72 führt Architektur und Glossar nach, die ADR kein Ticket. Da sie mit dem Urteil zu G5 gilt, sollte sie vorher stimmen. Einschränkung: Kriterium 1 von Ticket 72 nennt den Vorschlag schon, nur Kriterium 2 und 3 nicht. Und Entscheidung 93 ist genau die neue Entscheidung, die die ADR verlangt; verboten wäre der Vorschlag also nicht.

### V7 · P2

**Stelle:** app-rahmen-als-huelle.md, `ViewSpec`

**Befund:** Das Datenfeld `filter: true` einer Seite (Strg+F geht an ihren Filter) fehlt im Vertrag. Ebenso fehlen `operations` und `reasonWords` (seit #351) in der Liste „Was nur Daten sind“.

**Folge:** Beim Umzug der Seiten kann Strg+F verloren gehen. Beim Abgleich mit main ist unklar, ob die zwei Datenfelder bleiben.

**Beleg:** `filter` genutzt in src/shared/plugins/inbox/index.ts:28 und frame/pages.ts:127 und :148; `operations` und `reasonWords` in src/shared/plugins/define.ts auf 8ca2230b5.

**Vorschlag:** `filter?: true` in `ViewSpec` aufnehmen, die zwei Felder in der Liste ergänzen.

**Gegenprüfung:** Belegt: `filter: true` in src/shared/plugins/inbox/index.ts:28, gelesen von `hasPageFilter` in frame/pages.ts; `ViewSpec` hat kein solches Feld. `operations` nennt nur Ticket 21 (geteilte Dateien), die Liste „Was nur Daten sind“ nicht. Die Tests für Strg+F und A21 fingen den Verlust beim Bau ab, daher P2.

### V8 · P2

**Stelle:** app-rahmen-als-huelle.md, Zieltabelle Zeilen 4, 5 und 13; Tickets 40, 42 und 61: die Reihenfolge bleibt

**Befund:** Der Entwurf sagt nicht, woraus sich die Reihenfolge der Beiträge einer Region ergibt. Sobald auch die Kernbereiche beitragen, gibt die eine Liste der Erweiterungen nur eine Folge für alle Regionen vor. Ob sie alle heutigen Reihenfolgen trifft, habe ich nicht bewiesen.

**Folge:** Suche, Statusleiste oder Dialoge könnten sich sichtbar umordnen, oder ein Ticket erfindet ein eigenes Ordnungsfeld.

**Beleg:** Suche: Sessions, Tickets, Erweiterungen, Terminals (use-environment-search-sources.ts). Statusleiste: Pfad, Sandbox, `statusItems` mit Git zuerst, Wörter der Nutzer-Erweiterungen, Kontingent (EnvironmentStatusBar.vue).

**Vorschlag:** Einen Satz in den Entwurf: Die feste Folge je Region steht als Liste von IDs im Rahmen, oder die Folge der Erweiterungen gilt und wird vor Ticket 40 gegen die heutigen Reihenfolgen geprüft.

**Gegenprüfung:** Die Tickets 40, 42 und 61 verlangen die heutige Reihenfolge und prüfen sie, 61 nennt sogar die Regel für die Folger. Für Suche und Statusleiste nennt der Entwurf aber keine Quelle der Folge. In use-environment-search-sources.ts stehen die Quellen der Erweiterungen zwischen Tickets und Terminals. Als Hinweis richtig eingestuft, weil die Tests den Fehler sichtbar machen.

### V9 · P2

**Stelle:** app-rahmen-als-huelle.md, `ViewExposed`: „dazu `unsupported` mit einem Hinweis (nur mit `files`)“

**Befund:** Der Hinweis trägt heute neben dem Text auch dessen Sprache, weil Nutzer-Erweiterungen ihn liefern. Der Vertrag nennt nur „Hinweis“.

**Folge:** Ein Vorleseprogramm spricht den Text einer Nutzer-Erweiterung in der falschen Sprache.

**Beleg:** `PaneBanner { text, lang }` bei `paneKinds`.

**Vorschlag:** Den Hinweis als `{ text, lang? }` festlegen.

**Gegenprüfung:** Belegt: `PaneBanner { text, lang? }` in frame/plugin-slots.ts, `lang` ausdrücklich für Nutzer-Erweiterungen. Der Vertrag sagt nur „mit einem Hinweis“. Er schließt `lang` nicht aus, nennt es aber nicht.

### W5 · P2

**Stelle:** app-rahmen-als-huelle.md:105 (A13) und :492 (Entscheidung 78, Punkt 3)

**Befund:** Entscheidung 85 ist eine benannte Ausnahme von 78, aber weder A13 noch 78 verweisen darauf.

**Folge:** Wer nur A13 liest, ordnet Sandbox-Regeln und Prüfung der Anbieter wieder ihrem Bereich zu.

**Beleg:** Entscheidung 85: „Eine benannte Ausnahme von Entscheidung 78“, betrifft A13. In A13 steht dazu kein Nachtrag.

**Vorschlag:** Je ein Halbsatz Nachtrag mit Verweis auf 85.

**Gegenprüfung:** Stimmt: A13 verweist im Nachtrag nur auf 78, nicht auf 85, und 78 hat nur einen Verweis auf 79. Entscheidung 85 selbst nennt A13 und 78 als betroffen, und Ticket 64 trägt sie. Reiner Hinweis.

### W6 · P2

**Stelle:** app-rahmen-als-huelle.md:504 (Entscheidung 90, Weg 5): „über die Fähigkeit `checkout-branch`, nur für den Kern“

**Befund:** Diese Fähigkeit liest der Rahmen. Der Entwurf beschreibt eine Fähigkeit aber als etwas, das ein Bereich liest und der Rahmen nicht kennt. Ticket 60 hat dazu nur einen Kommentar, kein Kriterium, und nennt die Entscheidungen 88 und 90 nicht im Kopf.

**Folge:** Der Weg kann beim Bau übersehen oder als Verstoß gemeldet werden.

**Beleg:** Leser ist components/start/FolderSwitcher.vue; Ticket 60, Zeile 35 (Kommentar vom 25.12.2026).

**Vorschlag:** Die Definition um „oder der Rahmen, wenn benannt“ ergänzen und in Ticket 60 ein Kriterium aufnehmen.

**Gegenprüfung:** Stimmt: Der Entwurf definiert eine Fähigkeit als „ein Bereich liest ihn, der Rahmen kennt ihn nicht“, Entscheidung 90 Weg 5 lässt den Rahmen `checkout-branch` lesen. In Ticket 60 steht der Weg nur in den Kommentaren, 88 und 90 fehlen im Kopf. Das erste Kriterium (keine Zeile zu Git auf der Erlaubnisliste) erzwingt die Lösung dennoch, daher P2.

### W7 · P2

**Stelle:** .scratch/oberflaechen-architektur/issues/17-*.md, Kommentar „Offen für Luis“; app-rahmen-als-huelle.md:469 (Entscheidung 55) und :266 („#369 bringt zwei weitere Arten“)

**Befund:** Zwei Reste. Ticket 17 führt die Ausnahme aus Entscheidung 92 noch als offene Frage, und Entscheidung 55 hat keinen Nachtrag. Die Autopiloten-Arten kommen laut Entscheidung 80 und Code aus #333, nicht aus #369.

**Folge:** Eine beantwortete Frage geht noch einmal an den Nutzer. Wer die zwei Arten im Umbau-Branch sucht, sucht falsch.

**Beleg:** Entscheidung 92 (Zeile 506) und 80 (Zeile 494: „mit den Autopiloten (#333)“). 7e0fd3d66 auf `origin/pr-357/befunde-91` hat Ticket 17 schon nachgeführt.

**Vorschlag:** `befunde-91` übernehmen, Nachtrag an Entscheidung 55, `#369` in Zeile 266 und in Ticket 62 durch `#333` ersetzen.

**Gegenprüfung:** Nur zum Teil. Bestätigt: `autopilotTemplates` stammt aus dem Branch der Autopiloten (Commit 5bd853fef, `feature/autopiloten`, #333), der Plan nennt in Zeile 266 und im Abschnitt „Verworfen in Ticket 13“ sowie Ticket 62 aber #369; Entscheidung 55 hat keinen Nachtrag zu 92, nur A21 nennt die Ausnahme. Nicht haltbar für diesen Commit ist das Zitat zu Ticket 17: Die offene Frage zu `check-push.test.ts` steht dort nicht, sie kam auf einem anderen Branch dazu und ist mit 7e0fd3d66 beantwortet. Das „Offen für Luis“ in Zeile 65 betrifft Kriterium 1 und ist mit Entscheidung 81 erledigt.

## Geprüft und nicht geprüft

Gelesen auf cb93f93a1, 8ca2230b5 und 9f02c1e28 mit git show/grep/ls-tree. Nichts ausgeführt, am Repo nichts geändert. Zwei Hilfskopien von define.ts liegen versehentlich als /tmp/a.ts und /tmp/b.ts außerhalb des erlaubten Probenordners.

ZÄHLUNG (`RendererPlugin` ohne `plugin`): cb93f93a1 = 25, 8ca2230b5 = 27 (dazu `autopilotTemplates`, `autopilotStack`), 9f02c1e28 = 28 (dazu `boardEditor`). Die 27 des Auftraggebers gelten für 8ca2230b5, nicht für main mit #79. `panes` hat unverändert 10 Namen.

FRAGE 1, je Art (Ziel laut Plan, passt es?):
- `pages` (Ansicht main): Ziel ja; Lücken V4 (Verlassen) und V7 (`filter`).
- `pageAside` (Ansicht right, `aside`): zu knapp, V6.
- `followers`: in Ordnung, sie bekommen aber keine `FrameApi`, V3.
- `searchSources`, `statusItems`: in Ordnung bis auf die Reihenfolge, V8.
- `stdioSettings`, `settingsGroup`, `settingsSections`: in Ordnung.
- `sidebarLists` (Ansicht left): zu knapp, V5.
- `ribbonCount`: in Ordnung.
- `sessionOverviewItems`, `overviewButtons`: in Ordnung.
- `openQuestion`, `studioFrame`: in Ordnung, passt zu Entscheidung 76 und E139.
- `paneKinds` (Ansicht pane, `files`): trägt; Hinweis V9.
- `dialogs`: in Ordnung bis auf die Reihenfolge, V8.
- `ticketHints`, `featureHints`, `capabilities`, `nativeChat`, `terminalSession`, `studioOffer`, `studioProposals`: in Ordnung.
- `rightBars`: in Ordnung (`showRight` mit `remember: false`).
- `panes`: alle 10 Namen haben ein Ziel.
- `autopilotTemplates`, `autopilotStack`: Ziel ja (Ticket 62); Zeitpunkt siehe W1.
- `boardEditor`: Ziel fehlt, V1.
- Seite Whiteboards (#79): als Ansichten `main` und `left` abbildbar, mit V1, V4 und V5.
- Leiser Vorschlag eines Agenten: hat seinen Platz (Entscheidung 93), der Vertrag dafür ist zu knapp, V2 und V3.
- Titelzeile (Remote Control, Aufmerksamkeit): `TitleBar.vue` steht nur mit Umgebung (App.vue:129), also trägt `CoreOnlyParts`; es fehlt nur `inert`, siehe V2.

FRAGE 2, je Entscheidung:
- 83: Tickets 41, 58, 59, ADR und Glossar nachgeführt; A2, A20 und Entscheidung 19 alt, W3.
- 84: Widerspruch zur Regel für `ui/`, W2.
- 85: Ticket 64 nachgeführt; A13 und Entscheidung 78 ohne Nachtrag, W5.
- 86, 87: in Ordnung, Ticket 65 nachgeführt.
- 88: in Ordnung; `OFFERED_BY` hat genau die fünf `any`; passt zu E166.
- 89: in Ordnung; A9, Tickets 22 und 39 nachgeführt; die Messweise ist im Plan als offen benannt.
- 90: Wege 1 bis 4 und 6 in Ordnung; Weg 5 siehe W6.
- 91: hier nicht nachgeführt und sachlich im Widerspruch, W1.
- 92: A21 in Ordnung; Ticket 17 und Entscheidung 55 siehe W7.
- 93: A2, Behältertabelle und Ticket 72 nachgeführt; ADR 0060, architecture.md und Glossar alt, W4.
- 94: in Ordnung; A7, Tickets 13 und 62 im neuen Wortlaut. Die Folge für `boardEditor` ist V1.
- E-Entscheidungen in zielarchitektur.md (Umbau-Branch; gelesen E139, E145 bis E148, E166, E193, E238 bis E245): kein Widerspruch zu 83 bis 94 gefunden.

FRAGE 3:
- Nummer: 0060 nur als `0060-app-rahmen-als-reine-huelle.md` auf zwei Branches von #357; 0059 auf 27 Umbau-Branches vergeben; keine andere 006x.
- README: `docs/adr/README.md` ist Einleitungstext ohne Verzeichnis, ein Eintrag ist nicht nötig. In Ordnung.
- ADR 0021: Nachtrag vom 25.12.2026 nennt die Ausnahmen und verweist auf 0060. In Ordnung.
- ADR 0049: „Wechsel fragt nie, erst Schließen fragt“, höchstens zwei gezeichnete Tabs, ein Zuhause je Inhalt: deckungsgleich. In Ordnung.
- ADR 0060 in sich: Zeile zum Stapel gegen Entscheidung 93, W4.

NICHT GEPRÜFT: Laufverhalten (kein Test, kein Bau); die übrigen ADRs im Volltext; der erste Prüfbericht nur per Suche, der zweite nur in Auszügen; ob eine einzige Listenfolge jede heutige Reihenfolge trifft (V8). `origin/pr-357/befunde-91` (7e0fd3d66) hat nach meiner Lesung die Tickets 17, 21 und 72 schon weiter nachgeführt; diese Teile erledigen sich mit dem Merge, der Zeitpunkt in W1 nicht.
