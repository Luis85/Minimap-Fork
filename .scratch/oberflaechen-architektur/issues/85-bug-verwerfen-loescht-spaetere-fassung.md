# 85: Bug: Verwerfen löscht die spätere Fassung eines Arbeitsstandsentwurfs im zweiten Fenster

**What to build:** Fenster A verwirft einen Entwurf beim Schließen. Sichert Fenster B danach denselben Entwurf, löscht A beim Ende der Seite auch die neue Fassung von B.

**Type:** bug

**Status:** ready-for-agent

Plan: [App-Rahmen als reine Hülle](../specs/app-rahmen-als-huelle.md) · [Rückfrage in 23](23-lebensdauer-und-rueckfrage.md) · Entscheidungen 113, 119 und 139 · [Arbeitsstände in Paket 10](../../native-agent-sessions/issues/105-arbeitsstaende-schreiben-inhalt-fassungen-und-zustand.md) · E120

**Anforderungen:** A16

## Was passiert

Fenster A verwirft einen Entwurf beim Schließen. Sichert Fenster B danach denselben Entwurf, löscht A beim Ende der Seite auch die neue Fassung von B.

## Was passieren sollte

Verwerfen gilt nur für die Fassung, die der Mensch sah. Das gilt auch beim direkten Verwerfen im Editor. Ein Fenster, das noch keinen Sicherungsstand kennt, darf keine später angelegte Zeile löschen.

## Schritte zum Nachstellen

1. Einen Entwurf speichern und mit derselben Entwurfs-ID in zwei Fenstern öffnen.
2. In Fenster A umbenennen. Beim Schließen das automatische Sichern mit einem Speicherfehler beantworten. „Verwerfen“ wählen und das Ende der Seite aufhalten.
3. In B denselben Entwurf mit neuem Titel sichern. Den Titel im Bestand nachlesen.
4. Jetzt die Seite von A beenden und die Entwürfe neu lesen. Der Titel aus B fehlt. Ohne Schritt 3 verschwindet die unveränderte Fassung wie gewünscht.

## Abnahmekriterien

- [ ] Die Nachstellung ist vor der Änderung rot. Danach bleibt die spätere Fassung von B erhalten. Ohne Änderung verschwindet die verworfene Fassung erst am Seitenende.
  - Prüfung: critical · Renderer, Vertrag und Route bis SQLite einschließlich der Schritte oben · test
- [ ] Der Editor und die Rückfrage binden Verwerfen an den gezeigten Entwurf. Keine bekannte Sicherung, die Fassung 0 und eine später eintreffende Sicherung bleiben unterscheidbar.
  - Prüfung: critical · Store-Test für alle drei Fälle und für den Austausch des Entwurfs · test
- [ ] Auch bei stehender oder zurückgestellter Uhr bleibt eine spätere Sicherung oder Wiederanlage erhalten. Vorhandene Bestände bleiben nach dem Öffnen lesbar und beschreibbar.
  - Prüfung: critical · SQLite mit gleicher ID und mit Dateien aus den Schemafassungen 15 und 16 · test
- [ ] Ungültige Sicherungsstände werden am Vertrag und am Port abgewiesen. Ein fremdes Projekt und ein Agent vor und nach Widerruf dürfen den Entwurf nicht löschen.
  - Prüfung: critical · Route, geprüfter Client und Rechte im Dienst · test

## Comments

- 2026-12-27 · Leitung um 05:40 UTC für 23 freigegeben. Auf `f482fc60a7` unter Linux mit nachgebildeten Fensteraufrufen und echtem SQLite nachgestellt. Die Probe las vor dem Seitenende „Später aus Fenster B“, danach `undefined`. Der Kontrollfall ohne weitere Sicherung war grün. Die Einzelwiederholung ergab denselben Verlust.
- Die Oberfläche bindet die Entscheidung vor der Rückfrage an den offenen Entwurf und übermittelt `known` bis zum Bestand. `null` bedeutet, dass es keine bekannte Sicherung gibt. In derselben Schreibtransaktion prüft SQLite Projekt, Arbeitsstand und Fassung. Bei einer Abweichung bleibt die Zeile erhalten und die Antwort lautet `stale`. Fehlt sie bereits, ist das Verwerfen erledigt. Für bisherige ausdrückliche Programmaufrufe ohne `known` bleibt die Form mit zwei Kennungen erhalten.
- **Speicherformat.** Schemafassung 17 merkt sich in `store.lastDraftSaved` den höchsten vergebenen Sicherungsstand, ohne Kennung oder Inhalt. Beim Öffnen älterer Bestände wird der bisher höchste Wert aus den Entwürfen übernommen. Nach einer Wiederanlage steigt der Wert auch bei gleicher Uhrzeit weiter. Ältere Programmfassungen mit Unterstützung bis Schema 16 weisen den angehobenen Bestand als `unsupported-version` ab.
- **Abgrenzung für Paket 10.** Beim Bestätigen über `workContexts.update` räumen `updateWithin` und die Wiederholung in `known` eine inzwischen geänderte oder neu angelegte Zeile ebenfalls allein anhand der Kennungen ab. Beide Abläufe sind getrennt nachgestellt. Sie betreffen die Bestätigung einschließlich der Vorgangs-ID und liegen laut Zuordnung der Leitung vom 27.12. bei Umsetzung in Paket 10, zusammen mit Ticket 105.
- **Prüfung unter Linux.** Die neuen Tests meldeten vor der Behebung auch einzeln die fehlende Fassung beim Verwerfen, die ungeschützte Löschung im Editor und die fehlende Prüfung an Route und Port. Bei der Wiederanlage in einem alten Bestand mit zurückgestellter Uhr kam 1000 statt eines Werts über 2000 zurück. Die zusätzliche Komponentenprobe löste zwischen Eingabe und nächstem Zeichnen einen Klick auf den alten Knopf aus. Im Gruppenlauf und einzeln schickte er einen Löschauftrag. Der Knopf gilt nun dem gezeichneten Entwurf. Nach dem Abbau wirkt er ebenfalls nicht mehr.
- **Prüfumgebung.** Im Lauf mit 30 Dateien bestanden 239 von 240 Tests. In `work-contexts.test.ts:100` erhielt der Test zu einem wiederbelegten Pfad eine leere Liste statt `relink`. Mit einem temporären Verzeichnis im Git-Arbeitsbaum auch einzeln rot, denn der Testordner gehört dann bereits vor `git init` zu einem Repository. Mit dem vorgesehenen Verzeichnis außerhalb des Arbeitsbaums einzeln grün. Abschließend 65 grüne Tests in acht Dateien für Store, Editor, Vertrag, Dienst, Zugriffe und SQLite, einschließlich dieses Falls und der drei zusätzlichen Editorproben. Gezieltes ESLint für alle 13 Code- und Testdateien grün. Die breiten Prüfungen und E2E folgen mit 23.
- **Nachstellung nach der Änderung.** Die 18 gezielten Zusatzproben sind grün. Sie prüfen den Klick im Editor, die Rückfrage im Store, den Fenstervertrag über den Router bis SQLite sowie die ursprüngliche Abfolge aus zwei Fenstern. Die Fensteraufrufe und der Transport waren nachgebildet. Der Datenbestand nutzte echtes SQLite.

- 27.12.2026 · Die Nachprüfung fand zwei weitere Verluste. Ein unberührter Entwurf wurde nach einem Speicherfehler mitverworfen oder nach dem Verwerfen durch ein anderes Fenster erneut angelegt. Seit `31099419cc` sichern und verwerfen die beiden Wege nur die tatsächlich bearbeiteten Fassungen. Die Abfragen nach dem Sichern prüfen außerdem, ob derselbe Entwurf und dieselbe bekannte Sicherung noch gelten (`514a5330de`). Eine verspätete Antwort darf eine neue Sicherung weder zurücksetzen noch verzweigen.
- Auf `4edf8cd0c9` bestanden unter Linux 92 gezielte Tests und unabhängig davon 19 Gegenproben mit zwei Verbindungen zur selben SQLite-Datei. Der ausgewählte Entwurf öffnet sich auch nach einer Verzweigung bei einem Konflikt. Wer nach dem Aufruf tippt, behält die neue Eingabe, auch nach einer Rückkehr zum vorherigen Titel. Die Oberfläche lief dabei in happy-dom. Die Prüfung mit zwei echten App-Fenstern und auf den anderen Systemen steht aus.
- Die Leitung hat am 27.12. um 06:43 UTC Schritt 17 für dieses Ticket bestätigt. Im bisherigen Schema 16 war der Zweck des Arbeitsstands bereits enthalten. Die Tests öffnen Dateien der Fassungen 15 und 16 und prüfen die gespeicherten Angaben und den nächsten Sicherungsstand. Das Bestätigen und die Wiederholung der Bestätigung gehören zu Paket 10, Ticket 105.

### Nachprüfung der Sicherung von 23 am 30. Dezember 2026

Der Arbeitsstand [`1397596db2`](https://github.com/Luis85/Minimap-Fork/commit/1397596db2479f2778acd8f4e4dfbd07ef6e5922) zu [Ticket 23](23-lebensdauer-und-rueckfrage.md) ist eine Sicherung. Vor der Übernahme von 85 bleiben vier Typfehler und die fehlgeschlagenen Entwurfstests zu klären. Die früheren Ergebnisse auf `4edf8cd0c9` lassen sich auf diesen Stand nicht übertragen.

`4edf8cd0c9` gehört zur Vorgeschichte dieses Stands. Bei der Zusammenführung in `e422d43c86` blieb `work-context-drafts.clean.node.test.ts` aus `1033cea14b` erhalten. `work-context-drafts.ts` stammt dagegen aus `31748e9572`. Diese Kombination blieb bis `1397596db2` unverändert. Der letzte Commit berührt keine der beiden Dateien.

- Die Typprüfung „übrige Tests der Oberfläche (Vue)“ meldete unter Linux zweimal dieselben vier Fehler in `tests/unit/renderer/src/stores/`.
- In `view.leave-saving.node.test.ts:296` erhält `answer` einen Wert vom Typ `string` statt einer der drei möglichen Antworten (`TS2345`). Die Tabelle für den Feldumzug in Zeile 278 stammt aus `4feeb225eb`. Vor der Übernahme die Auswahl wie im Nachbarfall auf die zulässigen Werte eingrenzen. Alle 40 Fälle der Datei bestanden zur Laufzeit.
- In `work-context-drafts.clean.node.test.ts:67,181,193` bekommt `discard` jeweils zwei Argumente, erwartet aber nur eines (`TS2554`). Seit `e422d43c86` treffen die zwei Aufrufweisen aufeinander. Die Funktion in `work-context-drafts.ts:318` erwartet nur die Kennung. Sowohl die Funktion als auch die Testdatei sind gegenüber `becbbde3db` unverändert.
- In dieser Datei scheiterten 13 von 14 Fällen. Jeder der 13 scheiterte auch einzeln. Der erste Fehler in Zeile 53 war `AssertionError: expected [ { …(3) }, { …(2) } ] to deeply equal [ { …(3) } ]`. Beim Verwerfen eines zweiten Entwurfs erhielt der nachgebildete Speicher auch einen Löschauftrag für den ersten Entwurf. Die Aufrufe verwenden `draftSaved` oder lassen den Stand weg. Der Test erwartete für den zweiten Entwurf `known: null`.
- Auf `1033cea14b` prüfte `adopt` in `work-context-drafts.ts:241–247` nach `persist`, ob sich die Eingabe geändert hatte. Auf `1397596db2` übernimmt die Funktion in Zeile 381–390 die Auswahl ohne diese Prüfung. In `work-context-drafts.clean.node.test.ts:198` scheitern die Fälle mit einem anderen Titel und mit der Rückkehr zum vorherigen Titel. Der Fall ohne weitere Eingabe besteht. Diese beiden Fehler sind in den 13 enthalten.
- Vor der Übernahme klären, wie die im Fenster gezeigte Fassung bis zum Löschen gebunden bleibt. Den Wechsel des offenen Entwurfs während einer Rückfrage, späte Antworten und eine neue Fassung im zweiten Fenster mit dem tatsächlichen SQLite-Bestand nachstellen. Allein eine Angleichung der Argumentzahl belegt den Schutz der späteren Fassung nicht.

Die beiden Testdateien liefen unter Linux mit nachgebildeten Fensteraufrufen. Ob die spätere Fassung im echten Bestand verloren geht, wurde auf diesem Stand nicht geprüft. Windows und macOS sind offen.
