# 99: Eine während des Sicherns zurückgenommene Änderung steht danach doch in der Datei

**What to build:** Nimmt der Nutzer eine Änderung zurück, während Minimap sie gerade sichert, und verlässt die Datei, bleibt die zurückgenommene Änderung in der Datei. Minimap fragt nicht und zeigt nichts an.

**Type:** bug

**Status:** needs-triage

## Was passiert

Nimmt der Nutzer eine Änderung zurück, während Minimap sie gerade sichert, und verlässt die Datei, bleibt die zurückgenommene Änderung in der Datei. Minimap fragt nicht und zeigt nichts an.

Das geschieht mit und ohne „Automatisch speichern“, also auch nach Cmd+S oder Strg+S. Es reicht, den Tab zu wechseln und ihn später zu schließen, den Tab gleich zu schließen, nur das Feld oder das Fenster zu schließen oder den Workspace zu wechseln. Der `*` in der Kopfzeile fehlt, sobald der Text wieder dem alten gleicht, obwohl das Sichern noch läuft.

Bleibt die Datei vorn, bis das Sichern fertig ist, geht nichts verloren. Dauert das Sichern aber mehr als eine Sekunde nach dem Zurücknehmen, sichert „Automatisch speichern“ den zurückgenommenen Text nicht mehr von selbst: In der Datei steht „EINS“, im Editor ungespeichert der alte Text, bis zur nächsten Eingabe oder bis zum Verlassen. Auch ein dritter Text, der nicht dem alten gleicht, wird richtig gesichert.

Ursache: `dirty` in `src/renderer/src/composables/use-edit-model.ts` vergleicht den Text mit dem Stand, von dem der Editor ausging. Der ändert sich erst, wenn das Sichern fertig ist. Bis dahin gilt der zurückgenommene Text als unverändert: Der Wächter meldet nichts Ungespeichertes, der Entwurf bleibt beim Wechsel des Tabs nicht erhalten, und das Schließen fragt nicht. Läuft in dieser Zeit die Frist von „Automatisch speichern“ ab, findet sie nichts zu sichern und beginnt nicht neu.

## Was passieren sollte

Solange gesichert wird, gilt auch der zurückgenommene Text als ungespeichert, wenn er von dem abweicht, was gerade geschrieben wird. Mit „Automatisch speichern“ sichert Minimap ihn nach, beim Verlassen und auch, wenn die Datei vorn bleibt. Sonst fragt es beim Verlassen wie bei jeder ungespeicherten Änderung.

## Schritte zum Nachstellen

Das Zeitfenster ist so lang wie das Sichern. Sicher trifft es ein Test, der das Schreiben anhält.

1. „Automatisch speichern“ einschalten und `c.txt` mit dem Inhalt „x“ in einem eigenen Tab öffnen.
2. Den Text durch „EINS“ ersetzen und eine Sekunde warten: Minimap beginnt zu sichern.
3. Solange das Schreiben dauert, den Text wieder auf „x“ setzen. Der `*` verschwindet.
4. Einen anderen Tab nach vorn holen, das Sichern abwarten und den Tab von `c.txt` schließen: keine Frage, in der Datei steht „EINS“.
5. Dasselbe ohne „Automatisch speichern“, in Schritt 2 mit Cmd+S oder Strg+S: gleiches Ergebnis.

## Abnahmekriterien

- [ ] Ein Test stellt den Fehler nach (vor dem Fix rot) und ist nach dem Fix grün; die Schritte oben zeigen ihn nicht mehr.
  - Prüfung: standard · Unit-Test von `createEditModel` mit angehaltenem Schreiben, dazu ein Test über die Vorschau mit Wechsel und Schließen des Tabs · manual
- [ ] Mit „Automatisch speichern“ steht nach dem Verlassen der zurückgenommene Text in der Datei, ohne Rückfrage.
  - Prüfung: review · Test je Weg: Tab wechseln und später schließen, Tab gleich schließen, Feld schließen, Fenster schließen, Workspace wechseln · manual
- [ ] Bleibt die Datei mit „Automatisch speichern“ vorn, steht der zurückgenommene Text danach ohne weitere Eingabe in der Datei, auch wenn das Sichern länger dauert als die Frist.
  - Prüfung: standard · Test mit angehaltenem Schreiben über mehr als eine Sekunde nach dem Zurücknehmen · manual
- [ ] Ohne „Automatisch speichern“ fragt Minimap beim Schließen und beim Wechsel des Workspace. „Speichern“ schreibt den zurückgenommenen Text, „Abbrechen“ lässt ihn im Editor.
  - Prüfung: review · Test je Weg (dieselben wie oben) und Antwort, nach Sichern mit Cmd+S · manual
- [ ] Der `*` bleibt zu sehen, solange gesichert wird und der Text im Editor nicht der ist, der gerade geschrieben wird.
  - Prüfung: standard · Test der Kopfzeile während des Sicherns · manual
- [ ] Scheitert das Sichern, während der Text wieder dem in der Datei gleicht, ist danach nichts ungespeichert, und das Schließen fragt nicht.
  - Prüfung: standard · Test mit scheiterndem Schreiben · manual

## Comments

26.12.2026 · P0 (Datenverlust) nach dem Review. Befund ENTWURF-2 aus `.scratch/architecture/reviews/entwuerfe-aus-main.md` (Branch `pr-369/reviews`), gefunden bei der Prüfung von oberflaechen-architektur/23. Der Fehler steckt schon in `main` und bekommt nach Entscheidung E279 ein eigenes Ticket. Die Freigabe des Tickets bleibt beim Nutzer.

26.12.2026 · Selbst nachgestellt auf `main` (`b7c74b58d`) und im Umbau (`pr-369/stand-m3`, `824affba3`), beide Male mit demselben Ergebnis: die echte Anordnung mit echter Vorschau und echten Stores im Test-DOM, ersetzt war nur der Hauptprozess mit der Platte. Für das Fenster lief dort nur `confirmLeave('all')`, die Prüfung vor dem Schließen, mit „Automatisch speichern“ an; das sofortige Schließen des Tabs nur nach Cmd+S ohne „Automatisch speichern“. Nicht geprüft ist die echte App.

26.12.2026 · Weiter als der Befund: Es geschieht auch ohne „Automatisch speichern“ nach Cmd+S und ohne vorherigen Wechsel des Tabs.

26.12.2026 · Vorschlag aus dem Review, auf `main` ausprobiert: In `dirty` zählt der Text während des Sicherns immer als ungespeichert (`|| saving.value`). Danach steht mit „Automatisch speichern“ nach Wechsel und Schließen „x“ in der Datei, ohne fragt Minimap. Die 248 vorhandenen Tests zu Editor, Vorschau und Rückfrage blieben grün. Der Vorschlag hält auch einen Text für ungespeichert, der genau dem gerade geschriebenen gleicht; ob das ohne „Automatisch speichern“ beim Schließen eine unnötige Rückfrage bringt, gehört zur Umsetzung.

26.12.2026 · Regeln dazu: [12](12-ungespeicherte-aenderungen-nicht-verlieren.md), [14](14-automatisch-speichern.md), Entscheidung 21 in `.scratch/app-rahmen/specs/tabs.md`, A16 im Plan „App-Rahmen als reine Hülle“ (`.scratch/oberflaechen-architektur/specs/app-rahmen-als-huelle.md`, noch nicht in `main`). A16 in `zielarchitektur.md` ist eine andere Anforderung.

26.12.2026 · Kein Blocker. oberflaechen-architektur/23 (Branch `pr-357/oberflaechen-architektur-23`, PR #357) ändert an `use-edit-model.ts` nur einen Kommentar; auf dessen Stand (`d338617e6`) tritt der Fehler ebenso auf. Ähnlich, aber eine andere Stelle, ist dort RAHMEN23-7: hin und zurück getippter Text beim Nachsichern. Unabhängig ist auch [98](98-speichern-beim-schliessen-schreibt-aelteren-text.md).

26.12.2026 · Nach der Prüfung des Tickets ergänzt und selbst nachgestellt auf `main` (`b7c74b58d`), mit echten Stores und echtem Editor-Modell, das Feld der Vorschau und die Platte nachgebaut: Tab gleich schließen, Feld schließen, `confirmLeave('all')` für das Fenster und Wechsel des Workspace, je mit und ohne „Automatisch speichern“, dazu die abgelaufene Frist bei einer Datei, die vorn bleibt. Überall steht „EINS“ in der Datei, ohne Frage. Mit `|| saving.value` steht in allen neun Fällen „x“ darin, ohne „Automatisch speichern“ nach der Rückfrage und „Speichern“.

27.12.2026 · Umsetzung bis `34cbcc5697` auf `c6630dec89`. Solange Minimap sichert, vergleicht der Editor den Text auch mit dem laufenden Schreibauftrag. Beim Wechsel nimmt der Entwurf das Ergebnis des Auftrags mit. Eine Meldung über dieselbe Änderung von außen ersetzt die Antwort auf den Auftrag nicht. Für Markdown bleibt die Rücknahme auch über den Neustart erhalten.

- Zu 1 und 2. Auf der Basis `82bea10a37` unter Linux sowohl im gemeinsamen Lauf als auch einzeln rot, unter anderem `expected 'EINS' to be 'x'`. Nach der Korrektur sind die fünf geänderten Testdateien mit 101 Tests grün. `FilePreview.undo-save.test.ts` prüft an der Vorschau mit echten Stores, dass die Automatik beim Verlassen über alle fünf Wege „x“ ohne Rückfrage sichert. Im Test ersetzt ein anhaltbares Schreiben die Platte.
- Zu 3 und 5. Derselbe Test prüft den Stern während des Schreibens und das Nachsichern bei abgelaufener Frist. `use-edit-model.node.test.ts` hält den Auftrag an. `use-preview-feed.node.test.ts` prüft die Rücknahme vor und nach gleichlautenden fremden Zwischenständen. Beide Fälle scheiterten auf `099136a57a` auch einzeln.
- Zu 4 und 6. Die Vorschau prüft nach dem Speicherbefehl auf allen fünf Wegen „Speichern“ und „Abbrechen“, beim Fenster über den Wächter. Hinzu kommen der Schließauftrag aus der App und das Schließen nach einem Schreibfehler, wenn auf der Platte weiter „x“ steht. `FilePreview.drafts.test.ts` prüft das Wiederöffnen.
- Grenze nach Rücksprache mit der Leitung. Gleicht der Text beim Schließen genau dem laufenden Auftrag, kann Minimap vor dessen Antwort einmal zu viel fragen. Das Schreiben kann noch scheitern. Vor der Rückfrage auf diesen gleichen Text zu warten ist ein eigenes Kriterium in [98](98-speichern-beim-schliessen-schreibt-aelteren-text.md).
- Die Haken warten auf die Gesamtprüfung des Pakets. Geprüft wird hier unter Linux. Windows und macOS sind offen.

27.12.2026 · Bei zwei Befehlen vor dem Feldwechsel erhielt der zurückgeholte Tab die letzte Antwort, verglich sie aber mit dem ersten Auftrag. Die Antwort bringt jetzt den zugehörigen Text mit. Auf `bceb3404d3` unter Linux drei Fälle in `use-preview-feed.node.test.ts` zusammen und einzeln rot, `expected 'x' to be 'EINS'` oder `expected 'DREI' to be 'EINS'`. Mit der Änderung 104 Tests in fünf Dateien grün. Mit einer echten Datei in der Linux-App liefen auf dem vorherigen Stand `34cbcc5697` vier Fälle über Strg+Z, darunter die abgelaufene Frist und ein Schreibfehler. Der erste E2E-Lauf auf `bceb3404d3` wurde für die Korrektur abgebrochen. Bei 20 Sessions lag die längste Pause im Hauptprozess unter gleichzeitiger Last bei 504 ms (erwartet unter 500 ms). Die Einzelprüfung und der vollständige Lauf auf der Korrektur folgen.

27.12.2026 · Nachprüfung zu `8f023b509b` und Nacharbeit bis `b8a27eaec6` auf `3323b267f7`.

- **Erste Lieferung unter Linux.** Auf `8f023b509b` bestanden die 104 gezielten Tests, die vier App-Proben, `check:fast` mit 7179 und 1283 Tests, die separate Typprüfung der Oberfläche und zuletzt `check:push`. Bei den Regeln zuerst 1401 von 1402, die Terminalregel lief in die Zeitgrenze. Einzeln und im nächsten Lauf grün. Beim ersten Push-Versuch überschritt der Katalogtest seine Zeitgrenze, einzeln und beim zweiten Lauf grün. Die erste E2E-Stufe meldete `320 Fälle gelistet, 314 bestanden`. Raster und Shell brauchten 520 und 578 ms bei einer Grenze von 500 ms. Weitere Fehler betrafen das Beenden des Kerns nach dem Terminal, einen Klick im Vorschlag, den Azure-Abruf und den Fokus im Studio. Alle sechs Fälle bestanden bei der Einzelwiederholung.
- **Zwei Schreibaufträge.** Auf `8f023b509b` zeigte die App nach erfolgreichem zweitem Auftrag noch „EINS“ statt „DREI“. Nach einem abgelehnten Auftrag konnte „Meine Fassung behalten“ die Rücknahme verlieren. Sechs Fehler auch einzeln bestätigt. Bei einer vom bestätigten Auftrag abweichenden Meldung liest das aktive Feld die Datei erneut. Die Meldung allein belegt weder einen Schreibstand noch eine spätere Eingabe. Das gilt auch beim Überschreiben und nach einem Feldwechsel.
- **Rücknahme beim Nachlesen.** Auf `0c4ad41b8f` fehlte in drei App-Abläufen die Meldung zum ersten erfolgreichen Schreiben. Nach Abbruch des zweiten Schreibens ersetzte „FREMD“ die behaltene Eingabe „x“. Auf `035226577e` traf die ältere Meldung „x“ noch während des zweiten Schreibens ein. Eingabe und Behalten vor der neuen Meldung verloren „x“ in beiden Reihenfolgen, mit und ohne Tabwechsel. Alle vier Fälle einzeln bestätigt, in den Modelltests `expected false to be true` beim ungesicherten Zustand. Beim Behalten gilt die Datei bis zur neuen Meldung als unbekannt.
- **Beleg auf `b8a27eaec6`.** 128 Tests in sieben Dateien, dazu 51 unabhängige Abläufe mit dem Editor im Test-DOM. Die Tests zum Schreiben stehen auch in `use-edit-model.writing.node.test.ts` und `use-preview-feed.writing.node.test.ts`. Die Tests prüfen die Übergabe von Rücknahme, Fehlermeldung, Zusammenführung, Verlauf und Konflikt. Beim gezielten Entfernen der Konfliktübergabe und jeder der weiteren geprüften Schutzstellen wurde jeweils ein Test rot. Die zu langen Tests wurden nach zwei einzeln bestätigten ESLint-Fehlern (482 und 498 Zeilen) aufgeteilt. Den neuen Komplexitätsbefund zu `finishSaving` auf `52d91a079a` auch einzeln bestätigt und die Verarbeitung der aufgeschobenen Meldung herausgelöst. `quality:change` meldet danach keinen sicheren neuen Befund.
- **App-Beleg auf `b8a27eaec6`.** Electron unter Linux mit echter Datei, Menü, Eingabe und Tabwechsel. Das Lesen und Ersetzen der Testdatei wurde gezielt verzögert. Nach der zweiten Bestätigung zeigte der Editor „DREI“ bzw. „x“, nach Überschreiben „EINS“. Bei Abbruch und Behalten blieb „x“ mit Stern erhalten, auch nach der Meldung „FREMD“. Von 19 Abläufen trafen 18 auf Anhieb die vorgesehene Reihenfolge. Einmal kam „FREMD“ 64 ms vor „Abbrechen“ (`Zeitfenster verpasst`), ohne Textverlust. Die Einzelwiederholung traf die vorgesehene Reihenfolge und bestand.
- **Stand.** Die spätere Eingabe während des Schließens und das Warten auf denselben Text gehören zu [98](98-speichern-beim-schliessen-schreibt-aelteren-text.md). Im Vergleich von 7090 Abläufen blieben dort 848 Verluste und 142 vorzeitige Fragen reproduzierbar. Die 18 Reihenfolgen mit beantwortetem Nachlesen und die zwölf Proben zur Wiederaufnahme bestanden. Für die Haken und die Prüfspalte fehlt die Gesamtprüfung von Paket 02. Windows und macOS sind offen.

27.12.2026 · Nacharbeit am Zusammenwirken mit [14](14-automatisch-speichern.md), neuer Abgleich mit `55be438c2b`.

- Auf `7f1ccf3a75` ersetzte bei gescheitertem Überschreiben der fremde Text die Rücknahme. Der Test meldete `expected 'FREMD' to be 'x'`. Die Antwort auf die Frage gilt jetzt bis zum Ende des Auftrags. Scheitert er, bleiben Konflikt und eigene Eingabe auch nach einem Tabwechsel erhalten. An der alten Meldung ist während des Überschreibens keine zweite Entscheidung möglich.
- Bei noch offenem Nachlesen oder einer Lesesperre konnte die Frist der Automatik verstreichen. Auf `120854b26f` fehlte der zweite Auftrag, auch im Einzeltest. Liegt der bestätigte Stand vor und ist die Eingabe noch offen, prüft die Sitzung erneut, ob sie sichern kann. Ein bereits angestellter stiller Auftrag prüft den Konflikt nochmals, wenn er an der Reihe ist.
- Auf `ef233a85d1` folgte auf einen Schreibfehler ohne Eingabe ein dritter Auftrag (`expected "vi.fn()" to be called 2 times, but got 3 times`). Auf `bd7026213d` blieb umgekehrt nach zwei Aufträgen und Tabwechsel die Rücknahme auf den ersten Text liegen. Beide Folgen scheiterten auch einzeln. Maßgeblich ist jetzt der Text des gescheiterten Auftrags. Mit dem Entwurf kommt sein Fehler zurück. Die Automatik wartet dann auf die nächste Eingabe. Ein ausdrücklicher Speicherbefehl wirkt sofort.
- Unter Linux bestanden nach diesen Korrekturen 158 Tests in acht Dateien, darunter die neuen Abläufe in `use-editor-session.node.test.ts`. Die unabhängige Prüfung auf `2503b7a1ee` bestand in allen 86 ausgewählten DOM-Proben. Bei kurzer und langer Wartezeit wurde nach dem Wechsel jeweils „EINS“, „DREI“, „EINS“ geschrieben. Beim Schreibschutz blieb die Fehlermeldung auch erhalten, wenn der Tab erst nach dem Fehler zurückkam.
- Im breiten Zwischenlauf auf `6d01a0b6a6` liefen unter Linux 7219 von 7222 betroffenen Unit-Tests und 1296 von 1298 Prüfungen der Dokumentation und Skripte durch. Fünf Fälle meldeten `Test timed out in 5000ms`. Die drei Fälle aus `EnvironmentView.drawer` bestanden einzeln und anschließend alle 16 zusammen. `project-kit` und `ueberblick` liefen auch einzeln zuerst in die Frist. `project-kit` bestand in der zweiten Wiederholung. Bei der nächsten Einzelprobe nach Ende der Typprüfung bestand auch `ueberblick` in 1924 ms.
- Von den 320 betroffenen E2E-Fällen auf demselben Stand bestanden im gemeinsamen Lauf 316. Im MCP-Fall blieb ein Element unsichtbar (`element(s) not found`), beim Raster mit 20 Kacheln lag die Reaktionszeit bei 1493 ms bei einer Grenze von 500 ms. Im Worktree-Fall lief der Klick nach 30 s in die Frist und die Rückfrage ohne Fenster nach 45 s. MCP, Worktree und Rückfrage bestanden einzeln. Für die letzte Probe wählte der Titel zuerst beide Varianten aus, beide bestanden. Die Variante ohne Anzeige bestand danach auch allein. Das Raster blieb zuerst bei 1422 ms und ohne parallele Prüfung bei 592 ms über der Grenze.
- Auf `2503b7a1ee` bestand die Typprüfung für die Oberfläche. Im E2E-Build unter Linux wurden mit Electron 19 Abläufe an echten Dateien geprüft. 13 bestanden im ersten Lauf, fünf nach einzelner Wiederholung. Fünf Versuche verfehlten den geplanten Zeitpunkt der Entscheidung und zwei die Frist für das Öffnen des anderen Tabs. „Meine Fassung behalten“ vor der fremden Meldung gelang mit Tabwechsel im dritten Versuch nach Ende der Typprüfung. Alle 19 Abläufe sind damit einzeln belegt. Agenten und Teile der Plattform waren im Build ersetzt. Die installierte App, Windows und macOS sind offen.
- Das Raster mit 20 Sessions überschritt die Grenze von 500 ms auch beim direkten Vergleich unter Linux. In der Reihenfolge gemeinsamer Stand `55be438c2b`, Nacharbeit `2503b7a1ee`, Nacharbeit, gemeinsamer Stand dauerte die längste Pause des Hauptprozesses 1385, 1060, 506 und 519 ms. Der Fall bleibt auf beiden Ständen rot. Die Ursache ist offen.
