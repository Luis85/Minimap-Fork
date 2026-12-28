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

- [ ] Ein Test stellt den Fehler nach (vor dem Fix rot) und ist nach dem Fix grün; die Schritte oben zeigen ihn nicht mehr.
  - Prüfung: review · Test mit echten Stores und echter Vorschau, nur das Schreiben ersetzt und anhaltbar: die drei Abläufe unter A, der neuere Text je gesichert und ungesichert, dazu B · manual
- [ ] Ist der neuere Text schon gesichert, bleibt er nach „Speichern“ in der Datei. Die Meldung „wurde außerhalb geändert“ erscheint dabei nicht.
  - Prüfung: review · Test beim Schließen eines Tabs, bei „Andere Tabs schließen“ und beim Schließen des Fensters; der Inhalt der Datei verglichen · manual
- [ ] „Automatisch speichern“ an, ohne Rückfrage: Text, der während des stillen Sicherns entsteht, steht danach in der Datei oder ungespeichert im offenen Feld.
  - Prüfung: review · Test mit einer Datei und mit mehreren, deren erste langsam schreibt; Datei hinten und wieder nach vorn geholt (A) und durchgehend vorn (B) · manual
- [ ] Text, der vor der Antwort entstand, steht nach „Speichern“ in der Datei. Schreibt der Nutzer nach der Antwort weiter, bleibt der Tab mit dem neuen Text offen, ohne zusätzlichen Hinweis; das Fenster bleibt ebenso offen.
  - Prüfung: review · Test mit Text vor und nach der Antwort, je beim Schließen von Tab, Feld und Fenster, Datei hinten (A) und vorn (B) · manual
- [ ] Beim Wechsel des Workspace geht Text, der während des Sicherns entsteht, nicht verloren: Er steht danach in der Datei, oder der Wechsel unterbleibt und der Text bleibt im offenen Feld. Schreibt der Nutzer nach der Antwort „Speichern“ weiter, unterbleibt der Wechsel.
  - Prüfung: review · Test mit `switchWorkspace`, mit und ohne „Automatisch speichern“ · manual
- [ ] Hat ein anderes Programm die Datei geändert, fragt Minimap weiter vor dem Überschreiben, und „Abbrechen“ lässt Datei und Tab, wie sie sind.
  - Prüfung: standard · Test mit einer echten Änderung von außen im selben Ablauf · manual
- [ ] „Abbrechen“ und „Verwerfen“ in der ersten Rückfrage lassen einen schon gesicherten neueren Text in der Datei stehen, wie heute.
  - Prüfung: standard · Test je Antwort · manual
- [ ] Läuft beim Schließen ohne „Automatisch speichern“ noch ein Sichern mit Cmd+S oder Strg+S und gleicht der Text dem Schreibauftrag, wartet Minimap vor der Rückfrage auf die Antwort. Bei Erfolg und unverändertem Text schließt die Datei ohne Rückfrage. Scheitert das Sichern oder kam inzwischen anderer Text hinzu, bleibt Ungespeichertes geschützt.
  - Prüfung: review · Test mit angehaltenem Schreiben, Erfolg, Fehler und weiterer Eingabe während des Wartens, jeweils mit unverändertem und zurückgenommenem Text · manual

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
