# Planprüfung App-Rahmen, Sicht „problem“

Geprüft: `cb93f93a13ae558fa1bb66c23389668cbaf2995e`, 25. Dezember 2026. Ein Prüfer, ein Gegenprüfer. Die Stufe ist die nach der Gegenprüfung. Eine Empfehlung, kein Gate-Urteil; G2, G3 und G5 urteilt der Nutzer.

## Empfehlung des Prüfers (vor der Gegenprüfung)

G2: erfüllt, wenn der Nutzer die fünf P1 vor Stufe 1 klärt. Problem und Widerlegung stehen, und die P0 der ersten beiden Prüfungen sind beantwortet. Die Ergebniszeile und ihr Ausgangswert sind aber noch nicht dicht, und der erste echte Gegenfall (#79) fehlt im Plan.
G1: weiter erfüllt. #79 belegt das Problem sogar frisch.
Das ist nur eine Empfehlung, kein Gate-Urteil.

## Befunde

### P-1 · P1

**Stelle:** specs/app-rahmen-als-huelle.md:67-68 („Seite und Ribbon-Bereich | 0“, „Liste in der linken Leiste unter eigenem Bereich | 0“); :411 („eine Seite und ein Ribbon-Bereich kosten dort keine Datei des Rahmens“); A14 (:106); Tabelle „Hypothese“ (:32)

**Befund:** Der Ausgangswert 0 für Seite, Ribbon-Bereich und Liste ist nur gelesen und durch den ersten echten Fall widerlegt. #79 (Whiteboards, 25.12.2026 in `main`) meldet genau diese drei Dinge über die bestehende Plugin-API der Erweiterung `canvas` an. Trotzdem änderte es 10 Dateien in `components/frame` und `frame`, dazu `ui/AppIcon.vue` und 4 Dateien der Host-API. Grund: Kopf und Zeilen der Liste konnten zu wenig (Lupe, eigener Weg zur Übersicht, „+“ mit Dialog, Zweige, feste Zeilen), und `ribbon-order.ts` kennt `whiteboards` jetzt beim Namen. Die Probe aus A14 hat keine Liste in der linken Leiste, obwohl die Hypothese sie ab Stufe 2 verspricht.

**Folge:** Die Ergebniszeile kann 0 zeigen, während der nächste echte Bereich wieder den Rahmen ändert. Ob der Ansichts-Vertrag (`head`, `focus`) diesen Bedarf trägt, prüft niemand.

**Beleg:** In /home/user/minimap-fork: `git diff --stat 50b7e57966 9f02c1e28`. Rahmen: SidePanel, SidebarHeading, SidebarPlaceList, SidebarPlaceRow, plugin-slots, ribbon-order, sidebar-heading-actions, sidebar-heading, sidebar-lists, sidebar-place-view. Host-API: `src/renderer/src/plugins/define.ts`, `src/shared/plugins/define.ts`, `src/shared/plugins/registry.ts`, `src/shared/core-ribbon-areas.ts`. In Plan und Tickets kommen `showAddMenu`, `addMenu` und `focusList` nicht vor.

**Vorschlag:** #79 als gemessenen Fall unter „Ausgangswert“ eintragen und „Verworfen“ berichtigen. Die Probe in Ticket 33 um eine Liste in der linken Leiste mit Lupe, „+“ und Weg zur Übersicht erweitern. Im Entwurf je Punkt aus #79 sagen, welches Feld des Vertrags ihn trägt oder dass er eine gewollte Änderung an `ui/` bleibt.

**Gegenprüfung:** Nachgeprüft mit `git diff 50b7e57966 9f02c1e28`: 10 Dateien in `components/frame` und `frame`, dazu `AppIcon.vue` und 4 der Host-API (`search`, `popup: 'dialog'`, `boardEditor`, `CORE_PLUGIN_RIBBON_AREAS`). `ribbon-order.ts` nennt `whiteboards` jetzt fest. Weder Plan noch Tickets erwähnen #79. Die Hypothese verspricht die Liste der linken Leiste ab Stufe 2, die Probe (A14, Ticket 33) prüft sie nicht. Einschränkung: „widerlegt“ ist zu stark. Die 0 galt für eine einfache Liste auf `d092cd228` und bleibt dafür richtig. #79 zeigt, dass sie einen echten Bereich nicht beschreibt. `head` im Vertrag und Ticket 28 (Kriterium 2) sind ein möglicher Weg, aber an diesem Bedarf nicht geprüft.

### P-2 · P2 (Prüfer: P1)

**Stelle:** A14 (:106): „keine der Host-API (`plugins/define.ts`, `src/shared/plugins/`, `src/shared/capabilities/`, `src/shared/core-ribbon-areas.ts`, `src/shared/ribbon-areas.ts`, `src/shared/settings.ts`)“ gegen :75 „2 der Host-API (`stored-layout.ts`, `core-ribbon-areas.ts`)“; Ticket 33, Kriterium 3

**Befund:** Ausgangswert und Messung der Host-API passen nicht zusammen. (a) `stored-layout.ts` zählt im Ausgangswert, fehlt aber in der Pfadliste von A14. (b) `core-ribbon-areas.ts` zählt im Ausgangswert, die Probe kann es aber nie treffen: Sie steht nur per Mock in den Listen, und der erzwingende Test vergleicht mit den ausgelieferten Erweiterungen. (c) A14 verlangt einen Test, der scheitert, wenn eine Datei die ID der Probe nennt. Ticket 33 verlangt einen, der scheitert, wenn der Commit der Probe eine Datei der Liste ändert. Woran ein Unit-Test diesen Commit erkennt, steht nirgends.

**Folge:** Der Teil „ohne Änderung an der Host-API“ zeigt für die Probe 0, auch wenn ein ausgelieferter Ribbon-Bereich weiter `CORE_PLUGIN_RIBBON_AREAS` ändern muss, wie bei #79 geschehen.

**Beleg:** `tests/support/ribbon-probe.ts` (Kopf: `vi.mock('@src/shared/plugins', …)`); `tests/unit/shared/plugins/ribbon-areas.test.ts:170`; `src/shared/core-ribbon-areas.ts:22`; #79 fügte dort `whiteboards` ein.

**Vorschlag:** `stored-layout.ts` in die Pfadliste von A14 aufnehmen. Ein Kriterium in Ticket 28 verlangt, dass ein neuer ausgelieferter Ribbon-Bereich `core-ribbon-areas.ts` nicht mehr ändert, sonst nennt die Hypothese die Ausnahme. Den Diff des Commits als Messung von Hand führen und als Test nur die ID-Prüfung aus A14. Die unvermeidlichen Zeilen in `src/shared/plugins/index.ts` und `src/renderer/src/plugins/index.ts` als erlaubt nennen.

**Gegenprüfung:** Im Kern richtig, aber zwei der drei Teile sind in Tickets weitgehend beantwortet. (a) `stored-layout.ts` fehlt in der Pfadliste von A14. Ticket 33, Kriterium 3 verlangt aber eine Liste, die „die elf Dateien des Ausgangswerts“ nennt, also auch diese. (b) Ticket 28, Kriterium 3 verlangt schon, dass die Bereiche in den Daten ihrer Erweiterung stehen und `CORE_PLUGIN_RIBBON_AREAS` keine feste Liste mehr ist. Die Probe trifft die Datei wegen des Mocks tatsächlich nicht. (c) bleibt: A14 will einen Test auf ID und Dateien der Probe und den Diff als Messung, Ticket 33 macht aus dem Diff einen Test, ohne zu sagen, woran er den Commit erkennt. Das ist eine Angleichung im Text und vor Stufe 1 nicht nötig.

### P-3 · P1

**Stelle:** A14 (:106): „der Diff des Commits, der die Probe nach den Commits der Stufe am Rahmen hinzufügt“; „Umfang“ (:79): „wenn der Test aus A14 nur mit einer Änderung am Rahmen grün wird“; Tickets 33, 38 und 39

**Befund:** Entscheidung 38 legt das Maß fest. Offen ist, was gilt, wenn die Probe erst nach einer Korrektur am Rahmen läuft. Wer die Korrektur vor die Probe committet, misst immer 0. Kein Ticket verlangt, solche Korrekturen festzuhalten, und Ticket 39 fragt sie nicht ab.

**Folge:** Der Abbruchfall aus Entscheidung 21 kann eintreten, ohne dass ihn jemand sieht. „Weiter oder parken“ fällt dann auf einen Wert, der durch die Reihenfolge der Commits entsteht.

**Beleg:** Tickets 33 und 38 verlangen nur „0 geänderte Dateien … für den Commit der Probe“. Ticket 39 verlangt nur diesen Wert und die „Tests aus 33 und 38“.

**Vorschlag:** In 33 und 38 ein Kriterium ergänzen: Der Kommentar nennt jede Änderung an Pfaden der Liste zwischen dem Merge der Vorgänger (28, 30 und 32, dann 35 und 36) und der Probe, mit Grund. Ticket 39 wertet jede davon als „nur mit einer Änderung am Rahmen grün“ oder begründet das Gegenteil.

**Gegenprüfung:** Nicht widerlegt. A14 und Entscheidung 38 messen nur den Commit der Probe „nach den Commits der Stufe“. Umfang und Entscheidung 21 nennen als Abbruchfall „nur mit einer Änderung am Rahmen grün“. Eine Korrektur, die vor der Probe committet wird, lässt den Messwert bei 0, und weder Ticket 33, 38 noch 39 verlangt, sie zu nennen. Ticket 39 stützt sein Urteil gerade auf 12, 33 und 38. Das betrifft die Widerlegbarkeit, also G2. Ein Kriterium je Ticket genügt; Entscheidung 38 bleibt unberührt.

### P-4 · P1

**Stelle:** docs/adr/0060-app-rahmen-als-reine-huelle.md, „Ausgangslage“: „ohne eine Datei im Rahmen, die es kennt“; Plan :39-41 und Gate-Zeile G2 (:536); Ticket 39, Kriterium 2

**Befund:** Das ADR sagt mehr, als der Versuch zeigt. Bestanden ist er nach dem Maß aus Entscheidung 37. Auf dem Versuchsstand kennen aber `LayoutPane.vue` und `RightSidebarContent.vue` das Terminal weiter, wie Ticket 12 selbst schreibt. Im Plan steht das Ergebnis weder unter „Hypothese“ noch in der Zeile zu G2. Der zweite Widerlegungsgrund (Fokus, Verlauf, Tabs) wurde im Versuch nur für Lebensdauer und Fokus geprüft. Verlauf, Esc und Tab prüfen die Tickets 22 und 23, Ticket 39 nennt aber nur 12, 33 und 38.

**Folge:** Wer G2 oder später „weiter“ urteilt, hält den harten Fall für ganz erledigt. Ein Scheitern an Verlauf oder Tabs käme in der Entscheidung nach Stufe 3 nicht vor.

**Beleg:** `git show 0824373bb:src/renderer/src/components/frame/LayoutPane.vue` Zeilen 25 und 26 (Import von `PaneTerminal` und `ShellPane`); `RightSidebarContent.vue` Zeile 164 (`'terminal.shell' : 'terminal.session'`); Ticket 12, „Was der Vertrag nicht trug“.

**Vorschlag:** Den Satz im ADR auf das Belegte kürzen: umgezogen ohne Neuaufbau, ohne Bühne eigens für das Terminal; Feld und rechte Leiste wählen den Typ noch selbst (Tickets 35 bis 37). Das Ergebnis mit dieser Grenze in „Hypothese“ und in die Zeile G2 schreiben. Ticket 39, Kriterium 2 um 22 und 23 ergänzen.

**Gegenprüfung:** Zitat und Beleg stimmen. ADR 0060 sagt „ohne eine Datei im Rahmen, die es kennt“. Auf `0824373bb` importiert `LayoutPane.vue` aber `PaneTerminal` und `ShellPane`, und `RightSidebarContent.vue` wählt `'terminal.shell' : 'terminal.session'`. Ticket 12 sagt das selbst. Das Urteil „bestanden“ nach Entscheidung 37 bleibt richtig, der Satz im ADR ist falsch und muss vor G5 weg. Unter „Hypothese“ und in der Zeile G2 fehlt das Ergebnis. Schwächer ist der Teil zu Ticket 39: 22 und 23 liegen in der Kette der Vorgänger, ein Scheitern bliebe also kaum unbemerkt. Sie dort zu nennen, ist nur ein Hinweis.

### P-5 · P1

**Stelle:** A21 (:113): „keine `expect(`-Zeile in bestehenden Tests entfernt oder geändert“ gegen Ticket 48, Kriterien 3, 5 und 7, und Ticket 12: „9 Unit-Testdateien sind rot, weil sie den alten Aufbau prüfen … Ticket 48 muss sie umschreiben“

**Befund:** Der Versuch hat einen Widerspruch gezeigt, den Plan und Ticket nicht aufnehmen. Ticket 48 verlangt, dass `use-terminal-slots` und `EnvironmentTerminals.vue` entfallen, und zugleich, dass keine `expect(`-Zeile fällt. Mindestens zwei Testdateien prüfen genau diese Teile. A21 kennt nur zwei Ausnahmen (Gruppe „Immer an“ und `check-push.test.ts`).

**Folge:** Ticket 48 ist nicht abnehmbar. Oder die Regel wird beim Bauen still gebrochen, und die Prüfung für A6 verliert am schwersten Bereich ihren Wert.

**Beleg:** `tests/unit/renderer/src/composables/use-terminal-slots.node.test.ts:26` und `:28`; `tests/unit/renderer/src/components/frame/EnvironmentTerminals.tabs.test.ts:77`, `:85`, `:104` und `:129`.

**Vorschlag:** Frage an den Nutzer: Darf ein Test, dessen geprüfte Datei laut Ticket entfällt, ersetzt werden? Empfehlung: ja, als benannte Ausnahme in A21. Ticket 48 listet dann die neun Dateien, und je entfernter Erwartung steht dort der neue Test, der dasselbe Verhalten prüft.

**Gegenprüfung:** Echter Widerspruch. Ticket 48 lässt `use-terminal-slots` und `EnvironmentTerminals.vue` entfallen und verbietet zugleich jede entfernte `expect(`-Zeile. `use-terminal-slots.node.test.ts:26` und `:28` prüfen `tileSlots`, `EnvironmentTerminals.tabs.test.ts:77`, `:85`, `:104` und `:129` die Bühnen. Entscheidung 55 deckt nur Tests, die mit ihrer Datei umziehen, Entscheidung 92 nur zwei Texte. Ticket 12 hält fest, dass Ticket 48 neun Testdateien umschreiben muss; Ticket 48 und A21 nehmen das nicht auf. Ticket 48 liegt zwar erst in Stufe 5, aber ähnlich steht es schon in Stufe 2: Ticket 28 will `ribbon-areas.test.ts` an die neue Quelle anpassen, dessen `expect(` in Zeile 170 `CORE_PLUGIN_RIBBON_AREAS` nennt. Der Nutzer muss die Ausnahme entscheiden. Sachlich gehört der Befund zu G3, nicht zu G2.

### P-6 · P2

**Stelle:** Tabelle „Hypothese“ (:34): „Statusleiste, Titelzeile (nur Kern-Erweiterungen), Dialoge und Hinweise | Stufe 4“ gegen `CoreOnlyParts` und `windowParts` im Entwurf; Entscheidungen 40, 66, 83 und 93

**Befund:** Für die Titelzeile kann die Aussage nach dem Entwurf nie gelten: Ihre Plätze sind geschlossen (`'attention' | 'remote-control'`), neue Knöpfe sind ausgeschlossen, und ein weiterer Platz ändert die Host-API. Stapel des Fensters und `windowParts` fehlen in der Tabelle. Ob diese Behälter für benannte Bereiche als „Behälter nach Maß im Rahmen“ zählen, also nach dem Wortlaut widerlegen, sagt der Plan nicht.

**Folge:** Beim Urteil nach der Wirkung lässt sich über „widerlegt“ streiten.

**Beleg:** Abschnitte „Behälter nur für Kern-Erweiterungen“ und „Teile für das ganze Fenster“; ADR 0060: „Wer etwas in Titelzeile, Stapel oder `windowParts` stellen will, braucht eine neue Entscheidung.“

**Vorschlag:** Titelzeile, Stapel und `windowParts` in die Zeile „nie: bleibt eine Änderung der Host-API“ setzen. Einen Satz ergänzen, dass diese drei entschiedenen Ausnahmen nicht als Widerlegung zählen.

**Gegenprüfung:** Stimmt. Die Tabelle nennt die Titelzeile „ab Stufe 4“. Entscheidung 40, `CoreOnlyParts` mit den Plätzen `'attention' | 'remote-control'` und ADR 0060 schließen Neues dort aber aus. Stapel des Fensters und `windowParts` fehlen in der Tabelle. Die Ausnahmen sind entschieden und benannt, deshalb nur eine Klarstellung im Text.

### P-7 · P2

**Stelle:** „Ziel“ (:53): „Beiträge nach Maß einer Funktion in der Host-API | 11“ und (:48) „365 in 122 Dateien“; „Ziel je Art von Beitrag“ (:266); ADR 0060 „356 Stellen“

**Befund:** Die Ausgangswerte sind überholt. `main` hat mit #333 `autopilotTemplates` und `autopilotStack` und mit #79 `boardEditor` dazubekommen, also 14 statt 11. `boardEditor` (bietet `canvas`, liest das Whiteboard) hat in der Tabelle kein Ziel und in Ticket 58 keinen Weg. Bei den Importen nennt der Plan 365, das ADR 356, und die Listen in diesem Baum zählen 369.

**Folge:** Beim Vergleich nach Stufe 3 ist unklar, wogegen gemessen wird. Das Whiteboard zieht um, ohne dass sein Weg in den Editor geregelt ist.

**Beleg:** `git show 9f02c1e28:src/renderer/src/plugins/define.ts` Zeile 93; `9f02c1e28:src/renderer/src/composables/use-whiteboard-to-editor.ts:34`; Summe der Kopfzeilen `Zeilen: <n>` in `scripts/quality/app-frame/imports/*.txt` = 369.

**Vorschlag:** Nach dem Abgleich mit #79 einmal nachzählen, mit Commit und Datum, und im ADR auf diese Zahl verweisen. `boardEditor` als Fähigkeit in die Tabelle und in Ticket 58 oder 62 aufnehmen.

**Gegenprüfung:** Teilweise schon beantwortet: `autopilotTemplates` und `autopilotStack` haben unter „Ziel je Art von Beitrag“ und in Ticket 62 ihr Ziel, und Entscheidung 94 lässt die Zahl der Arten erst beim Bau zählen. Offen bleiben `boardEditor` aus #79 ohne Ziel und ohne Weg in Ticket 58 oder 62 sowie die drei Zahlen für die Importe: Plan 365, ADR 356, Summe der Listen in diesem Baum 369 (nachgerechnet). Als Hinweis richtig eingestuft.

### P-8 · P2

**Stelle:** docs/adr/0060-app-rahmen-als-reine-huelle.md, Tabelle der Ausnahmen: „Behälter für den Stapel des Fensters | nur die Freigabe-Anfragen“; docs/architecture.md:130; GLOSSARY.md:789

**Befund:** Entscheidung 93 (auch der leise Vorschlag eines Agenten steht im Stapel) ist in A2 und Ticket 72 nachgeführt, in ADR, Architektur und Glossar nicht. Auch die Kopfzeile des ADR nennt 93 nicht.

**Folge:** Mit dem Urteil zu G5 gälte ein ADR, das der Entscheidung des Nutzers widerspricht.

**Beleg:** Die drei Stellen gelesen; A2 (:94) und Entscheidung 93 (:507) sagen das Gegenteil.

**Vorschlag:** Die drei Stellen an Entscheidung 93 angleichen.

**Gegenprüfung:** Alle drei Stellen gelesen: ADR 0060 „nur die Freigabe-Anfragen“, `docs/architecture.md:130` „Freigabe-Anfragen“, Glossar „Region“ „im Stapel die Freigabe-Anfragen“. Die Kopfzeile des ADR nennt 93 nicht. Für Architektur und Glossar verlangt Ticket 72, Kriterium 4 den Abgleich mit 66 und 93 bereits, für das ADR kein Ticket. Das ADR sollte vor dem Urteil zu G5 angeglichen sein; der Entwurf nennt den richtigen Umfang schon.

## Geprüft und nicht geprüft

**Modus `problem`, Punkt für Punkt**
- **Problem beobachtet oder behauptet:** beobachtet, in Ordnung. #333, #351 und #79 haben seit dem 24.12. wieder Dateien des Rahmens geändert (`git diff --name-only <merge>^1 <merge>`).
- **Passt auch eine andere Lösung:** „Verworfen: nur die bestehenden Behälter nutzen“ ist abgewogen. Der erste Fall, der genau diesen Weg ging (#79), fehlt aber: P-1.
- **Hypothese widerlegbar:** Die Kriterien stehen (Entscheidungen 10, 12, 21, 37, 41 und 48), der Terminal-Versuch lief. Lücken bei Messung und Beleg: P-2 bis P-4.
- **Ziel ist Ergebnis oder Lieferung:** Zeile 1 ist das Ergebnis, die übrigen sind als Hilfsgrößen benannt (Entscheidung 11). Für Feld und rechte Leiste trennt sie heute (9 Dateien des Rahmens) von morgen (0). Für die Host-API trennt sie nicht: P-2.
- **Weggelassene Gegenbelege:** P-1, P-4 und P-5.

**Befunde der früheren Prüfungen (`problem`)**
- Prüfung 1, Befunde 1 und 2: mit den Entscheidungen 10 bis 12, 37 und 38 beantwortet. Reste stehen in P-2 und P-3.
- Prüfung 2, Befund 1 (Ergebniszeile heute schon 0): beantwortet durch Feld und rechte Leiste. Rest in P-2.
- Prüfung 2, Befund 2 (Terminal-Probe): beantwortet, der Versuch ist gelaufen. Rest in P-4.
- Prüfung 2, Befund 3 (Host-API je Stufe): beantwortet durch die Tabelle unter „Hypothese“. Rest in P-6.
- Prüfung 2, Befund 4 (zwei Grenzen): beantwortet, gezählt nach der „Einteilung“.
- Prüfung 2, Befund 5 (Bedarf am Ersetzen): beantwortet mit Entscheidung 33.
- Prüfung 2, Befund 6 (vier Seiten ohne Beitragsweg): offen benannt. Ein Grund ist nicht belegt, der Plan sagt das selbst.
- Prüfung 2, Befund 7 (Größe je Stufe): beantwortet, nach berührten Dateien.

**Selbst geöffnet**
- Plan ganz, ADR 0060, beide früheren Berichte (`problem` ganz, vom Modus `anforderungen` des zweiten die Tabelle).
- Tickets 12, 13, 15, 22, 28, 30, 32 bis 36, 38, 39, 48, 58, 62 und 72; 26, 27 und 31 in Teilen.
- `core-ribbon-areas.ts`, `ribbon-areas.test.ts` und `tests/support/ribbon-probe*.ts`.
- Diff des Versuchs `0824373bb` gegen `6edd5ed01` und die Diffs der Merges #333, #351 und #79.

**Nicht geprüft**
- Die übrigen Tickets im Einzelnen, die Zahlen unter „Problem“ (in den früheren Prüfungen nachgezählt) und die Live-Messwerte aus Ticket 12.
- G3 und G5.
- Es lief kein Test und kein Build.
