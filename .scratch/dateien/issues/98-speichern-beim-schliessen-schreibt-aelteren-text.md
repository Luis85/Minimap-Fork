# 98: „Speichern“ beim Schließen schreibt den älteren Text über den neueren

**What to build:** Schreibt der Nutzer an einer Datei weiter, während ihr Tab oder das Fenster schließt, kann „Speichern“ den Text von vorher sichern. Der neuere Text fehlt danach in der Datei, und der Tab ist zu.

**Type:** bug

**Status:** needs-triage

## Was passiert

Schreibt der Nutzer an einer Datei weiter, während ihr Tab oder das Fenster schließt, kann „Speichern“ den Text von vorher sichern. Der neuere Text fehlt danach in der Datei, und der Tab ist zu.

Betroffen ist eine Datei, deren Tab beim Schließen hinten steht und die der Nutzer noch einmal nach vorn holt, bevor sie gesichert ist. Zwei Abläufe führen dahin:

- **Mehrere Dateien, „Automatisch speichern“ aus:** Nach „Speichern“ ist die Rückfrage weg, und Minimap sichert eine Datei nach der anderen. Solange die erste schreibt, lässt sich die zweite öffnen und ändern.
- **„Automatisch speichern“ an:** Minimap sichert beim Schließen zuerst still. Dauert das und scheitert dann, kommt die Rückfrage erst, wenn der Nutzer schon weitergeschrieben hat.

Was dann geschieht:

- **Der neuere Text ist schon gesichert:** Minimap meldet „„c.txt“ wurde außerhalb geändert.“, obwohl es der eigene Text ist. Nach „Überschreiben“ steht der ältere Text in der Datei. „Abbrechen“ an dieser Stelle behält den neueren und lässt den Tab offen.
- **Der neuere Text ist noch nicht gesichert:** Minimap schreibt den älteren ohne weitere Frage und schließt. Der neuere steht nirgends mehr.

Ursache: `confirmLeave` in `src/renderer/src/stores/editing.ts` sammelt die Wächter der geänderten Dateien vor dem Sichern und der Frage. Kommt der Tab nach vorn, übernimmt das neue Feld den Entwurf mit einem eigenen Wächter (`take` in `src/renderer/src/explorer/parked-drafts.ts`). `saveAll` ruft trotzdem den alten, und der hält noch den Text und den Stand der Datei von vorher.

## Was passieren sollte

„Speichern“ sichert nie einen älteren Text über einen neueren aus Minimap. Den eigenen Text meldet Minimap nicht als Änderung von außen. Was der Nutzer zuletzt geschrieben hat, steht danach in der Datei oder weiter im offenen Feld.

## Offene Frage

Was geschieht mit Text, den der Nutzer erst nach seiner Antwort schreibt, während noch gesichert wird: sichert Minimap ihn mit und schließt, oder bleibt der Tab offen, und mit welchem Hinweis? Dieselbe Frage liegt als RAHMEN23-2 beim Nutzer (`.scratch/architecture/reviews/rahmen-23-rueckfrage.md`, Branch `pr-369/reviews`). Verloren gehen darf er in keinem Fall.

## Schritte zum Nachstellen

Das Zeitfenster ist so lang wie das Sichern. Sicher trifft es ein Test, der das Schreiben anhält.

1. „Automatisch speichern“ ausschalten. `b.txt`, `c.txt` und `a.txt` in je einem eigenen Tab öffnen, `b.txt` ändern und in `c.txt` „ALT“ schreiben, beides ohne zu speichern.
2. `a.txt` nach vorn holen und „Andere Tabs schließen“ wählen, dann „Speichern“. Das Schreiben von `b.txt` dauert an.
3. Währenddessen den Tab von `c.txt` nach vorn holen, „NEU“ schreiben und mit Cmd+S oder Strg+S sichern. In der Datei steht „NEU“.
4. `b.txt` ist geschrieben: Es erscheint „„c.txt“ wurde außerhalb geändert.“
5. „Überschreiben“: Der Tab schließt, in `c.txt` steht „ALT“.
6. Dasselbe ohne das Sichern in Schritt 3: Der Tab schließt ohne weitere Frage, in `c.txt` steht „ALT“.

## Abnahmekriterien

- [ ] Ein Test stellt den Fehler nach (vor dem Fix rot) und ist nach dem Fix grün; die Schritte oben zeigen ihn nicht mehr.
  - Prüfung: review · Test mit echten Stores und echter Vorschau, nur das Schreiben ersetzt und anhaltbar: beide Abläufe, der neuere Text je gesichert und ungesichert · manual
- [ ] Ist der neuere Text schon gesichert, bleibt er nach „Speichern“ in der Datei. Die Meldung „wurde außerhalb geändert“ erscheint dabei nicht.
  - Prüfung: review · Test beim Schließen eines Tabs, bei „Andere Tabs schließen“ und beim Schließen des Fensters; der Inhalt der Datei verglichen · manual
- [ ] Ist der neuere Text noch nicht gesichert, steht er danach in der Datei oder ungespeichert im offenen Feld, auch wenn er erst nach der Antwort entstand. Welches von beiden gilt, folgt der Antwort auf die offene Frage.
  - Prüfung: review · Test mit Text vor und nach der Antwort, je beim Schließen des Tabs und des Fensters · manual
- [ ] Hat ein anderes Programm die Datei geändert, fragt Minimap weiter vor dem Überschreiben, und „Abbrechen“ lässt Datei und Tab, wie sie sind.
  - Prüfung: standard · Test mit einer echten Änderung von außen im selben Ablauf · manual
- [ ] „Abbrechen“ und „Verwerfen“ in der ersten Rückfrage lassen einen schon gesicherten neueren Text in der Datei stehen, wie heute.
  - Prüfung: standard · Test je Antwort · manual

## Comments

26.12.2026 · P0 (Datenverlust) nach dem Review. Befund ENTWURF-1 aus `.scratch/architecture/reviews/entwuerfe-aus-main.md` (Branch `pr-369/reviews`), gefunden bei der Prüfung von oberflaechen-architektur/23. Der Fehler steckt schon in `main` und bekommt nach Entscheidung E279 ein eigenes Ticket. Die Freigabe des Tickets bleibt beim Nutzer.

26.12.2026 · Selbst nachgestellt auf `main` (`b7c74b58d`) und im Umbau (`pr-369/stand-m3`, `824affba3`), beide Male mit demselben Ergebnis: die echte Anordnung mit echter Vorschau und echten Stores im Test-DOM, ersetzt war nur der Hauptprozess mit der Platte. Geprüft sind beide Abläufe, je mit gesichertem und ungesichertem neuerem Text, beim Schließen eines Tabs, bei „Andere Tabs schließen“ und beim Schließen des Fensters (dort nur „Automatisch speichern“ aus). Nicht geprüft ist die echte App.

26.12.2026 · Genauer als der Befund: Bei ausgeschaltetem „Automatisch speichern“ braucht es keinen Fehler beim Schreiben, zwei geänderte Dateien genügen. Und ist der neuere Text noch nicht gesichert, geht er ohne jede weitere Frage verloren.

26.12.2026 · Nur gelesen: Bei Markdown gibt `preview.save` die vorige Fassung an die lokale Historie, der überschriebene Text kann dort also noch stehen. Bei anderen Dateien nicht. Der Wechsel des Workspace geht über `prepareLeave` und bricht ab, wenn das Feld inzwischen einen anderen Wächter hat.

26.12.2026 · Regeln dazu: [12](12-ungespeicherte-aenderungen-nicht-verlieren.md), [14](14-automatisch-speichern.md), Entscheidung 21 in `.scratch/app-rahmen/specs/tabs.md`, A16 mit den Entscheidungen 113 und 119 im Plan „App-Rahmen als reine Hülle“ (`.scratch/oberflaechen-architektur/specs/app-rahmen-als-huelle.md`, noch nicht in `main`). A16 in `zielarchitektur.md` ist eine andere Anforderung.

26.12.2026 · Kein Blocker, aber dieselbe Stelle: oberflaechen-architektur/23 (Branch `pr-357/oberflaechen-architektur-23`, PR #357) baut `confirmLeave` zu `askLeave` um. Auf dessen Stand (`d338617e6`) ist der Fehler nur zum Teil weg: Bei ungesichertem neuerem Text bleiben Tab und Fenster offen. Den schon gesicherten überschreibt „Überschreiben“ weiter. Der Fix geht auch ohne 23, stößt dann aber beim Zusammenführen auf ihn und auf die Behebung von RAHMEN23-1. Vor dem Bau mit PR #357 absprechen, wer zuerst kommt.

26.12.2026 · Vorschlag aus dem Review, nicht ausprobiert: Ein abgelöster Wächter schreibt nicht mehr, und „Speichern“ nimmt den, der jetzt für den Pfad eingetragen ist.
