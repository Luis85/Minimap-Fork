---
stage: verify
---

# 98: Beim Schließen geht Text verloren, der während des Sicherns entstand

**What to build:** Schreibt der Nutzer an einer Datei weiter, während Minimap sie beim Schließen sichert, kann der neuere Text verloren gehen. In der Datei steht dann der ältere, und der Tab ist zu. Mit „Automatisch speichern“ geschieht das ohne jede Rückfrage.

**Type:** bug

**Status:** needs-triage

## Was passiert

Schreibt der Nutzer an einer Datei weiter, während Minimap sie beim Schließen sichert, kann der neuere Text verloren gehen. In der Datei steht dann der ältere, und der Tab ist zu. Mit „Automatisch speichern“ geschieht das ohne jede Rückfrage.

Betroffen sind das Schließen des Tabs, des Feldes und des Fensters, „Andere Tabs schließen“ und der Wechsel des Workspace. Zwei Ursachen führen dahin.

### A: Der Tab stand hinten und kommt noch einmal nach vorn

Der Nutzer holt die Datei nach vorn und schreibt weiter, bevor alles gesichert ist. Drei Abläufe:

- **„Automatisch speichern“ an, ganz ohne Rückfrage:** Minimap sichert beim Schließen still. Dauert das, bei dieser Datei oder bei einer anderen davor, und ist der neuere Text noch nicht gesichert, schließt der Tab ohne Frage. In der Datei steht der ältere Text.
- **„Automatisch speichern“ an, mit Rückfrage:** Ist der neuere Text schon gesichert, oder scheitert das stille Sichern, kommt die Rückfrage erst, wenn der Nutzer schon weitergeschrieben hat.
- **„Automatisch speichern“ aus, mehrere Dateien:** Nach „Speichern“ ist die Rückfrage weg, und Minimap sichert eine Datei nach der anderen. Solange die erste schreibt, lässt sich die zweite öffnen und ändern.

Was nach „Speichern“ geschieht:

- **Der neuere Text ist schon gesichert:** Minimap meldet „„c.txt“ wurde außerhalb geändert.“, obwohl es der eigene Text ist. Nach „Überschreiben“ steht der ältere Text in der Datei. „Abbrechen“ an dieser Stelle behält den neueren und lässt den Tab offen.
- **Der neuere Text ist noch nicht gesichert:** Minimap schreibt den älteren ohne weitere Frage und schließt. Der neuere steht nirgends mehr.

Ursache: `confirmLeave` in `src/renderer/src/stores/editing.ts` sammelt die Wächter der geänderten Dateien vor dem Sichern und der Frage. Kommt der Tab nach vorn, übernimmt das neue Feld den Entwurf mit einem eigenen Wächter (`take` in `src/renderer/src/explorer/parked-drafts.ts`). Das stille Sichern (`guard.autoSave()`) und `saveAll` rufen trotzdem den alten, und der hält noch den Text und den Stand der Datei von vorher. Gelingt das stille Sichern, fragt `confirmLeave` nicht und meldet, dass nichts mehr ungespeichert ist.

### B: Die Datei steht die ganze Zeit vorn

Der Nutzer schließt und schreibt weiter, während Minimap noch sichert. Danach ist der Tab zu, und in der Datei steht der Text von vorher. Mit „Automatisch speichern“ geschieht das ohne Frage, ohne nach „Speichern“. Beim Wechsel des Workspace ebenso: Er gelingt, und kein Tab hält die Datei mehr.

Ursache: Hier bleibt der Wächter derselbe. `saveNow` in `src/renderer/src/composables/use-edit-model.ts` meldet Erfolg, auch wenn der Text im Editor inzwischen vom geschriebenen abweicht. Weder `confirmLeave` noch der Wechsel des Workspace (`prepareLeave` in `editing.ts`, `finishPanes` in `src/renderer/src/frame/view-transitions.ts`) sehen danach noch einmal nach.

## Was passieren sollte

Minimap sichert nie einen älteren Text über einen neueren eigenen, weder still noch nach „Speichern“. Den eigenen Text meldet Minimap nicht als Änderung von außen. Was der Nutzer zuletzt geschrieben hat, steht danach in der Datei oder weiter ungespeichert im offenen Feld. Das gilt auch beim Wechsel des Workspace.

**Entschieden:** Schreibt der Nutzer erst nach seiner Antwort weiter, während noch gesichert wird, bleibt der Tab offen, ohne zusätzlichen Hinweis (Nutzer, 26.12.2026, Rahmen-Entscheidung 139 zu RAHMEN23-2).

## Schritte zum Nachstellen

Das Zeitfenster ist so lang wie das Sichern. Sicher trifft es ein Test, der das Schreiben anhält.

**A mit Rückfrage**

1. „Automatisch speichern“ ausschalten. `b.txt`, `c.txt` und `a.txt` in je einem eigenen Tab öffnen, `b.txt` ändern und in `c.txt` „ALT“ schreiben, beides ohne zu speichern.
2. `a.txt` nach vorn holen und „Andere Tabs schließen“ wählen, dann „Speichern“. Das Schreiben von `b.txt` dauert an.
3. Währenddessen den Tab von `c.txt` nach vorn holen, „NEU“ schreiben und mit Cmd+S oder Strg+S sichern. In der Datei steht „NEU“.
4. `b.txt` ist geschrieben: Es erscheint „„c.txt“ wurde außerhalb geändert.“
5. „Überschreiben“: Der Tab schließt, in `c.txt` steht „ALT“.
6. Dasselbe ohne das Sichern in Schritt 3: Der Tab schließt ohne weitere Frage, in `c.txt` steht „ALT“.

**A ohne Rückfrage**

1. „Automatisch speichern“ einschalten. In `c.txt` „ALT“ schreiben und sofort `a.txt` nach vorn holen.
2. Den Tab von `c.txt` schließen. Das Schreiben dauert an.
3. Währenddessen `c.txt` nach vorn holen und „NEU“ schreiben.
4. Das Schreiben ist fertig: Der Tab schließt ohne Frage, in `c.txt` steht „ALT“.
5. Ebenso mit zwei geänderten Dateien und „Andere Tabs schließen“, wenn `b.txt` langsam schreibt.

**B**

1. In `c.txt` „ALT“ schreiben und den Tab gleich schließen, ohne „Automatisch speichern“ dann „Speichern“. Das Schreiben dauert an.
2. Währenddessen „NEU“ schreiben.
3. Das Schreiben ist fertig: Der Tab schließt, in `c.txt` steht „ALT“.
4. Ebenso, wenn der Nutzer in Schritt 1 den Workspace wechselt, nur das Feld oder das Fenster schließt.

## Abnahmekriterien

- [x] Ein Test stellt den Fehler nach (vor dem Fix rot) und ist nach dem Fix grün; die Schritte oben zeigen ihn nicht mehr.
  - Prüfung: review · Test mit echten Stores und echter Vorschau, nur das Schreiben ersetzt und anhaltbar: die drei Abläufe unter A, der neuere Text je gesichert und ungesichert, dazu B · manual
  - Beleg: test · npx vitest run FilePreview.leaving-behind.test.ts und FilePreview.leaving-front.test.ts: grün, 23 der 33 Fälle vor der Behebung rot (A je gesichert und ungesichert, B auf vier Wegen) · b5ba22e41e
- [x] Ist der neuere Text schon gesichert, bleibt er nach „Speichern“ in der Datei. Die Meldung „wurde außerhalb geändert“ erscheint dabei nicht.
  - Prüfung: review · Test beim Schließen eines Tabs, bei „Andere Tabs schließen“ und beim Schließen des Fensters; der Inhalt der Datei verglichen · manual
  - Beleg: test · FilePreview.leaving-behind.test.ts: „gesicherter neuerer Text bleibt in der Datei“ (Andere Tabs, Fenster) und „mit Cmd+S steht er in der Datei“ (Tab), grün · b5ba22e41e
- [x] „Automatisch speichern“ an, ohne Rückfrage: Text, der während des stillen Sicherns entsteht, steht danach in der Datei oder ungespeichert im offenen Feld.
  - Prüfung: review · Test mit einer Datei und mit mehreren, deren erste langsam schreibt; Datei hinten und wieder nach vorn geholt (A) und durchgehend vorn (B) · manual
  - Beleg: test · FilePreview.leaving-behind.test.ts: „der neuere Text einer wieder vorn stehenden Datei geht mit“ und „ebenso, wenn eine andere Datei davor langsam schreibt“; FilePreview.leaving-front.test.ts: „mit Automatisch speichern“ auf vier Wegen, grün · b5ba22e41e
- [x] Text, der vor der Antwort entstand, steht nach „Speichern“ in der Datei. Schreibt der Nutzer nach der Antwort weiter, bleibt der Tab mit dem neuen Text offen, ohne zusätzlichen Hinweis; das Fenster bleibt ebenso offen.
  - Prüfung: review · Test mit Text vor und nach der Antwort, je beim Schließen von Tab, Feld und Fenster, Datei hinten (A) und vorn (B) · manual
  - Beleg: test · FilePreview.leaving-front.test.ts: Text vor und nach der Antwort für Tab, Feld, Fenster; FilePreview.leaving-behind.test.ts: dasselbe für Dateien hinten (Tab, Andere Tabs, Fenster), grün · b5ba22e41e
- [x] Beim Wechsel des Workspace geht Text, der während des Sicherns entsteht, nicht verloren: Er steht danach in der Datei, oder der Wechsel unterbleibt und der Text bleibt im offenen Feld. Schreibt der Nutzer nach der Antwort „Speichern“ weiter, unterbleibt der Wechsel.
  - Prüfung: review · Test mit `switchWorkspace`, mit und ohne „Automatisch speichern“ · manual
  - Beleg: test · FilePreview.leaving-front.test.ts: „Verlassen über Workspace“ (switchWorkspace), mit und ohne Automatik, grün · b5ba22e41e
- [x] Hat ein anderes Programm die Datei geändert, fragt Minimap weiter vor dem Überschreiben, und „Abbrechen“ lässt Datei und Tab, wie sie sind.
  - Prüfung: standard · Test mit einer echten Änderung von außen im selben Ablauf · manual
  - Beleg: test · FilePreview.leaving-behind.test.ts: „fragt vor dem Überschreiben einer fremden Änderung“; FilePreview.leaving-front.test.ts: „eine fremde Änderung, während gesichert wird“ (Tab, Feld, Fenster), grün · b5ba22e41e
- [x] „Abbrechen“ und „Verwerfen“ in der ersten Rückfrage lassen einen schon gesicherten neueren Text in der Datei stehen, wie heute.
  - Prüfung: standard · Test je Antwort · manual
  - Beleg: test · FilePreview.leaving-behind.test.ts: „cancel“ und „discard“ lassen den schon gesicherten neueren Text in der Datei, grün · b5ba22e41e
- [x] Läuft beim Schließen ohne „Automatisch speichern“ noch ein Sichern mit Cmd+S oder Strg+S und gleicht der Text dem Schreibauftrag, wartet Minimap vor der Rückfrage auf die Antwort. Bei Erfolg und unverändertem Text schließt die Datei ohne Rückfrage. Scheitert das Sichern oder kam inzwischen anderer Text hinzu, bleibt Ungespeichertes geschützt.
  - Prüfung: review · Test mit angehaltenem Schreiben, Erfolg, Fehler und weiterer Eingabe während des Wartens, jeweils mit unverändertem und zurückgenommenem Text · manual
  - Beleg: test · FilePreview.leaving-wait.test.ts: „Cmd+S schreibt noch“, sieben Fälle je für Tab, Feld, Fenster und Workspace, grün · b5ba22e41e

## Comments

27.12.2026 · Ergänzung nach Rücksprache mit der Leitung zu [99](99-zurueckgenommene-aenderung-kommt-wieder.md). Den gleichen Text vor der Rückfrage abzuwarten gehört zur Arbeit an den Wächtern in diesem Ticket.

26.12.2026 · P0 (Datenverlust) nach dem Review. Befund ENTWURF-1 aus `.scratch/architecture/reviews/entwuerfe-aus-main.md` (Branch `pr-369/reviews`), gefunden bei der Prüfung von oberflaechen-architektur/23. Der Fehler steckt schon in `main` und bekommt nach Entscheidung E279 ein eigenes Ticket. Die Freigabe des Tickets bleibt beim Nutzer.

26.12.2026 · Selbst nachgestellt auf `main` (`b7c74b58d`) und im Umbau (`pr-369/stand-m3`, `824affba3`), beide Male mit demselben Ergebnis: die echte Anordnung mit echter Vorschau und echten Stores im Test-DOM, ersetzt war nur der Hauptprozess mit der Platte. Geprüft sind die beiden Abläufe unter A mit Rückfrage, je mit gesichertem und ungesichertem neuerem Text, beim Schließen eines Tabs, bei „Andere Tabs schließen“ und beim Schließen des Fensters (dort nur „Automatisch speichern“ aus). Nicht geprüft ist die echte App.

26.12.2026 · Genauer als der Befund: Bei ausgeschaltetem „Automatisch speichern“ braucht es keinen Fehler beim Schreiben, zwei geänderte Dateien genügen. Und ist der neuere Text noch nicht gesichert, geht er ohne jede weitere Frage verloren.

26.12.2026 · Nur gelesen: Bei Markdown gibt `preview.save` die vorige Fassung an die lokale Historie, der überschriebene Text kann dort also noch stehen. Bei anderen Dateien nicht. Beim Wechsel des Workspace bricht `prepareLeave` nur dann ab, wenn das Feld inzwischen einen anderen Wächter hat (A). Bleibt der Wächter derselbe (B), geht der neuere Text auch dort verloren.

26.12.2026 · Regeln dazu: [12](12-ungespeicherte-aenderungen-nicht-verlieren.md), [14](14-automatisch-speichern.md), Entscheidung 21 in `.scratch/app-rahmen/specs/tabs.md`, A16 mit den Entscheidungen 113 und 119 im Plan „App-Rahmen als reine Hülle“ (`.scratch/oberflaechen-architektur/specs/app-rahmen-als-huelle.md`, noch nicht in `main`). A16 in `zielarchitektur.md` ist eine andere Anforderung.

26.12.2026 · Kein Blocker, aber dieselbe Stelle: oberflaechen-architektur/23 (Branch `pr-357/oberflaechen-architektur-23`, PR #357) baut `confirmLeave` zu `askLeave` um. Auf dessen Stand (`d338617e6`) ist der Fehler nur zum Teil weg: Bei ungesichertem neuerem Text bleiben Tab und Fenster offen. Den schon gesicherten überschreibt „Überschreiben“ weiter. B tritt dort nicht mehr auf: Mit „Automatisch speichern“ sichert Minimap den neueren Text nach, nach „Speichern“ bleibt alles offen. Der Fix geht auch ohne 23, stößt dann aber beim Zusammenführen auf ihn und auf die Behebung von RAHMEN23-1. Vor dem Bau mit PR #357 absprechen, wer zuerst kommt.

26.12.2026 · Vorschlag aus dem Review, nicht ausprobiert: Ein abgelöster Wächter schreibt nicht mehr, und das Sichern nimmt den, der jetzt für den Pfad eingetragen ist. Das hilft nur bei A. Für B muss vor dem Schließen und Wechseln noch einmal nachgesehen werden, ob der Text vom geschriebenen abweicht.

26.12.2026 · Nach der Prüfung des Tickets ergänzt: der Ablauf ganz ohne Rückfrage, B und der Wechsel des Workspace. Alle selbst nachgestellt auf `main` (`b7c74b58d`) mit echten Stores und echtem Editor-Modell; das Feld der Vorschau und die Platte waren nachgebaut. B lief für Tab, Feld, Fenster und Workspace, je mit und ohne „Automatisch speichern“. Die Gegenprobe auf `d338617e6` lief mit denselben Fällen.

26.12.2026 · Die offene Frage ist beantwortet. Quelle: `.scratch/architecture/reviews/rahmen-23-rueckfrage.md`, Abschnitt „Entscheidung zu RAHMEN23-2“ (Branch `pr-369/reviews`). Im Plan `app-rahmen-als-huelle.md` steht 139 noch nicht.

27.12.2026 · Gebaut in `b5ba22e41e` auf dem gemeinsamen Stand `0e8314b58`. Von oberflaechen-architektur/23 ist nichts übernommen.

- **Rot vor der Behebung** (derselbe Testcode mit dem Produktcode von `0e8314b58`): 50 von 77 Fällen. In `FilePreview.leaving-behind.test.ts` alle außer der fremden Änderung und „Abbrechen“/„Verwerfen“, in `FilePreview.leaving-front.test.ts` alle außer „Text von vor der Antwort“ und der fremden Änderung. In `FilePreview.leaving-wait.test.ts` das Warten auf Cmd+S, die Frist, die stumme Platte, das ununterbrochene Tippen, der Widerruf der Zustimmung und die Datei, die erst beim Sichern in den Tab kam. Die Zufallsprobe verlor vor der Behebung in 47 von 200 Abläufen Text.
- **Behebung.** `src/renderer/src/explorer/leaving-files.ts` nimmt immer den Wächter, der die Datei jetzt hält, merkt sich den Text zur Antwort und sieht vor dem Schließen noch einmal nach. Ein abgelöster Wächter schreibt nicht mehr und räumt keine Sicherung weg (`parked-drafts.ts`). `save` und `autoSave` eines Wächters melden Erfolg nur noch, wenn auch nichts Neueres offen ist (`use-editor-session.ts`); `model.save` meldet weiter nur den eigenen Auftrag. Beim Wechsel des Workspace prüft `finishPanes` zuletzt `holds`.
- **Schließen hängt nicht.** Die Automatik sichert höchstens dreimal nach, dann kommt die Rückfrage. Beim Wechsel des Workspace unterbleibt dann der Wechsel ohne Frage. Auf die Platte wartet jeder Schritt höchstens `LEAVE_SAVE_MS` (3 Sekunden, wie bei den Arbeitsständen); die Lesezeit einer offenen Rückfrage zählt nicht.
- **Zwei weitere Verluste auf denselben Wegen behoben**, je mit Test in `FilePreview.leaving-wait.test.ts`: Wer nach der Zustimmung zum Fenster weiterschrieb, während andere Fenster noch fragten, verlor den Text; jetzt widerruft er die Zustimmung wie bei Arbeitsständen und Whiteboards. Holte er beim Sichern eine weitere Datei in den schließenden Tab, ging deren Text ohne Frage; jetzt bleibt alles offen. Steht die Rückfrage im Fenster, meldet es das dem Hauptprozess, damit nach zehn Sekunden nicht zusätzlich das System fragt.
- **Zufallsprobe** `leaving-files.random.node.test.ts`: 60 Abläufe im Standardlauf, etwa 1,3 Sekunden. Insgesamt liefen 30 003 verschiedene Startwerte ohne Verlust (1000 bis 13 000, 20 000 bis 26 000, 40 000 bis 52 000), die ersten 12 001 vor einer letzten kleinen Korrektur am Abbrechen beim Wechsel des Workspace. Sie nutzt echte Stores, Tabs und `usePreviewFeed`, aber keine Komponenten, und nur Textdateien ohne lokale Sicherung.
- **Attrappe geändert:** In `editing.node.test.ts` ist die nachgebaute Datei nach gelungenem Speichern nicht mehr geändert, wie die echte. Keine Erwartung ist geändert.
- **Nicht geprüft:** die echte App (die Prüfungen „manual“), E2E, macOS und Windows; CI lief nicht. Die Haken stützen sich auf die lokalen Tests; das Ticket bleibt deshalb in seiner Spalte.
- **Grenzen:** Bei einer Canvas gilt nach „Verwerfen“ der alte Ablauf; was der Nutzer danach noch zeichnet, während andere Dateien sichern, ist beim Wechsel des Workspace weiter verworfen. Lädt eine eben gesicherte Datei von außen neu, während eine andere noch schreibt, zählt auch das als neuer Text, und der Tab bleibt offen.

27.12.2026 · Fragen, beide mit Empfehlung gebaut:

1. Antwortet die Platte nach „Speichern“ drei Sekunden lang nicht, fragt Minimap mit derselben Rückfrage noch einmal; sonst hinge das Schließen. Auf einer sehr langsamen Platte sieht man sie also zweimal. Soll das so sein? Empfehlung: ja, wie bei den Arbeitsständen.
2. Hat der Nutzer nach der Antwort weitergeschrieben und das selbst schon mit Cmd+S gesichert, bleibt der Tab offen, obwohl nichts verloren ginge. Das folgt dem Wortlaut von Entscheidung 139. Empfehlung: so lassen.

27.12.2026 · Zwei Befunde einer unabhängigen Prüfung, beide am Code bestätigt und behoben in `4eafac48f4`. Belege: `FilePreview.leaving-withdraw.test.ts`, 24 seiner 29 Fälle vor der Behebung rot.

- **Wartende Aufträge nach der Antwort.** Blieb die Platte drei Sekunden stumm, schrieb ein noch wartender Auftrag auch nach „Verwerfen“ oder „Abbrechen“. Jetzt nimmt die Antwort ihn zurück, auch wenn ihn noch das frühere Feld derselben Datei hält (`src/renderer/src/explorer/save-orders.ts`). „Verwerfen“ gilt für alle Aufträge der Datei, „Abbrechen“ nur für die des Schließens; Cmd+S und „Automatisch speichern“ gelten weiter. Ein zurückgenommener Auftrag fragt auch nicht mehr vor dem Überschreiben. Noch einmal „Speichern“ mit demselben Text stellt keinen zweiten an. Ohne „Automatisch speichern“ schreibt das Schließen nur den Text, für den die Antwort galt.
- **Lokale Sicherung bei Markdown.** „Verwerfen“ räumt sie erst weg, wenn der Weg wirklich geht: keine weitere Datei mit neuem Text, der Wunsch gilt noch. Bleibt die Datei danach trotzdem offen, wird jeder andere Text wieder gesichert.
- **Dieselbe Schwäche daneben behoben:** Beim Schließen des Fensters galt „Verwerfen“ auch für Text, der in einer anderen Datei entstand, während Minimap die Sicherungen vormerkte; jetzt bleibt das Fenster offen. Eine Canvas, deren bestätigtes Verwerfen nichts schloss (ein anderes Fenster behält die Erweiterung), verwarf später auch neu Gezeichnetes; jetzt nicht mehr (`use-canvas-leave.test.ts`, vorher rot).
- **Zufallsprobe erweitert:** Sie meldet jetzt auch verworfenen Text, der erst nach dem Schließen geschrieben wird, und älteren eigenen Text über neuerem. Vor der Behebung fand sie das unter den Startwerten 1 bis 1500, danach dort und bei 60 000 bis 66 000 nicht mehr.
- **Grenze:** Ein schon laufendes Schreiben lässt sich nicht zurückholen. Gelingt es nach „Verwerfen“, steht der verworfene Text in der Datei; ist sie inzwischen wieder offen und geändert, meldet das Feld „außerhalb geändert“. Ungefragt überschreibt Minimap dabei nichts. Verwirft der Nutzer mit „Automatisch speichern“ und der Tab bleibt doch offen, sichert die Automatik erst nach der nächsten Eingabe wieder.
- **Geänderter Aufruf im Test:** `confirmLeave` nimmt seine Angaben jetzt als Objekt; in `editing.parked.node.test.ts` ist nur der Aufruf angepasst, keine Erwartung.

27.12.2026 · Ein Befund einer weiteren unabhängigen Prüfung, am Code bestätigt und behoben: „Verwerfen“ galt nicht gegenüber einem zweiten Weg, der die Datei noch auf seiner Liste hatte. Sicherte das Fenster nach „Speichern“ noch eine langsame Datei, während der Nutzer den Tab einer anderen mit „Verwerfen“ schloss, schrieb das Fenster danach den verworfenen Text oder fragte vor dem Überschreiben einer fremden Änderung.

- **Behebung** (`src/renderer/src/explorer/leaving-files.ts`): Der Wächter eines schon geschlossenen Tabs hält die Datei nicht mehr. Und jeder Weg merkt, wenn ein anderer eine Datei von seiner Liste verwarf, und schreibt sie nicht mehr.
- **Dieselbe Schwäche daneben behoben:** Umgekehrt schrieb „Andere Tabs schließen“ eine noch offene Datei nach „Verwerfen“ fürs Fenster, gefragt wie still, und der Wechsel des Workspace still. Jetzt bleiben diese Wege stehen oder fragen selbst nach ihr. Der verworfene Entwurf eines geschlossenen Tabs ließ außerdem den Abgleich einer Review mit ihrer Quelle scheitern (`matchesReviewSource`).
- **Belege:** sechs Fälle „ein zweiter Weg hat die Datei noch auf seiner Liste“ in `FilePreview.leaving-withdraw.test.ts`, einer in `editing.parked.node.test.ts`, vier feste Startwerte in `leaving-files.random.node.test.ts`; alle vor der Behebung rot. Die Zufallsprobe ist von 300 000 bis 306 000 grün. Nicht geprüft: die echte App.

28.12.2026 · Zwei Befunde einer weiteren unabhängigen Prüfung (Stand `8549ab5c4d`), beide nachgestellt und behoben.

- **P1, verworfener Text kam wieder.** Schloss ein Tab, der hinten lag, mit „Verwerfen“, blieb sein Entwurf liegen, bis das nächste Mal jemand nach Entwürfen fragte. Ging die Datei vorher wieder auf, nahm das neue Feld ihn auf, und „Automatisch speichern“ schrieb ihn. Dasselbe geschah nach „Andere Tabs schließen“ und wenn der Tab ohne Rückfrage schloss.
- **Behebung.** Der Entwurf geht jetzt im selben Schritt, in dem kein Tab die Datei mehr hält, auf jedem Weg (`src/renderer/src/explorer/parked-drafts.ts`, `src/renderer/src/composables/use-whenever.ts`). Es hängt am wirklichen Schließen, nicht an der Antwort: Bricht der Weg nach „Verwerfen“ ab oder zieht die Datei in einen anderen Tab oder Workspace um, bleibt der Text.
- **Daneben behoben:** Blieb die Datei nach „Verwerfen“ offen, etwa weil ein anderes Fenster das Schließen abbrach, sicherte die Automatik den verworfenen Text, sobald der Tab wieder nach vorn kam. Jetzt wartet sie wie beschrieben auf die nächste Eingabe, auch über einen Wechsel des Tabs.
- **P3, überholte Rückfrage.** Schließen zwei Wege dieselbe Datei, prüft der zweite, sobald seine Rückfrage an der Reihe ist, ob sie noch nötig ist (`src/renderer/src/explorer/leaving-files.ts`). Galt für eine der Dateien schon „Speichern“ oder „Verwerfen“, wartet er höchstens drei Sekunden auf die Wirkung und sieht dann neu nach: Ist nichts mehr offen, geht er weiter; sonst fragt er nur nach dem Rest. Nach „Abbrechen“ fragt er wie bisher.
- **Nachgesehen, nichts zu ändern:** Eine Datei vorn hinterlässt beim Schließen keinen Entwurf. Ein laufendes Schreiben kommt nur mit, solange ein Tab die Datei hält. Die lokale Markdown-Sicherung löscht der Hauptprozess vor dem nächsten Lesen, wenn beim Verwerfen keine frühere Sicherung mehr läuft. Der Wechsel des Workspace mit `finish` geht denselben Weg wie das Schließen.
- **Belege:** `FilePreview.leaving-reopen.test.ts` (die vier Fälle des P1, die übrigen Wege, Umzug, abgebrochenes Fenster) und `FilePreview.leaving-twice.test.ts` (P3), dazu ein Fall in `parked-drafts.node.test.ts`. Auf `8549ab5c4d` waren die vier Fälle des P1 und die des P3 rot; grün blieben dort nur der Umzug, „Abbrechen“ und das misslungene Sichern.
- **Zufallsprobe erweitert:** Sie öffnet geschlossene Dateien wieder, schaltet die Automatik um und meldet verworfenen Text, der wiederkommt, sowie überholte Rückfragen. Auf `8549ab5c4d` findet sie unter den Startwerten 1 bis 1500 beides, 25-mal wiederkehrenden Text (davon siebenmal auch in die Datei geschrieben) und 28-mal eine überholte Rückfrage; danach nichts mehr, auch nicht bei 700 000 bis 710 000 und 800 000 bis 814 000. Durch die neuen Schritte ändern sich die Abläufe zu den alten Startwerten: Den Fehler vom 27.12. mit den zwei Wegen treffen jetzt 303 793 und der neue 309 833, die drei anderen alten bleiben als Abläufe stehen.
- **Nicht geprüft:** die echte App, E2E, macOS und Windows; CI lief nicht.
- **Grenze:** Die eigene Rückfrage einer Canvas (`use-canvas-leave.ts`) prüft weiter nicht, ob sie überholt ist, wenn Tab und Fenster sie zugleich schließen. Ein schon laufendes Schreiben lässt sich auch hier nicht zurückholen.

28.12.2026 · Frage, mit Empfehlung gebaut: Der Nutzer wählt „Verwerfen“, die Datei bleibt aber offen, und danach schaltet er „Automatisch speichern“ ein. Soll die Automatik den verworfenen Text dann gleich sichern, wie sonst jede offene Änderung? Empfehlung: nein, erst nach der nächsten Eingabe; bis dahin steht er ungespeichert im Feld, und Cmd+S oder Strg+S sichert ihn weiter.

28.12.2026 · Ein Befund einer weiteren unabhängigen Prüfung (Stand `37d1dec2be`), nachgestellt und behoben: Blieb die Datei nach „Verwerfen“ offen und schaltete der Nutzer danach „Automatisch speichern“ ein, hielt sich nur der Zeitgeber zurück. Der nächste Weg (Tab, Feld, Fenster, Workspace) sicherte den verworfenen Text still in die Datei.

- **Behebung** (`src/renderer/src/composables/use-editor-session.ts`): Der Wächter der Datei meldet verworfenen Text als nicht von selbst zu sichern. Jeder Weg fragt deshalb nach ihm; „Speichern“ schreibt ihn, und nach einer neuen Eingabe sichert die Automatik wieder still.
- **Belege:** neun Fälle „blieb die Datei nach ‚Verwerfen‘ offen“ in `FilePreview.leaving-reopen.test.ts`, acht davon vor der Behebung rot, der neunte hält das Sichern nach neuer Eingabe fest. Die Zufallsprobe meldet jetzt auch verworfenen Text, den Minimap in eine noch offene Datei schreibt: vorher neunmal unter den Startwerten 1 bis 3000, danach dort und bei 900 000 bis 910 000 nicht mehr.
- **Geänderte Erwartung im Test:** Verwirft der Nutzer eine Datei fürs Fenster, während der Wechsel des Workspace noch wartet, brach der Wechsel bisher stumm ab. Jetzt fragt er nach ihr, wie „Andere Tabs schließen“ (`FilePreview.leaving-withdraw.test.ts`); in die Datei kommt der Text weiterhin nicht.
- **Nachgesehen, nichts zu ändern:** Den Merker nimmt auch ein Tab dahinter und das nächste Feld derselben Datei mit. Eine Canvas schreibt ihre Änderungen ohne diesen Schalter und fragt nur, wenn das misslingt.
- **Nicht geprüft:** die echte App, E2E, macOS und Windows; CI lief nicht.
