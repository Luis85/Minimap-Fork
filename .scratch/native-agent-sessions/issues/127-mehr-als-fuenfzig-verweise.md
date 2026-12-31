# 127: Eine Nachricht mit mehr als 50 Verweisen geht hinaus, danach fehlt die Runde im Verlauf

**What to build:** Ein Chat sendet 49 Dateiverweise, ein Antwortzitat und den Grundkontext an den Anbieter. Beim Wiederöffnen fehlen der gesendete Auftrag und die Antwort im Verlauf, obwohl der Grundkontext als versendet gilt.

**Type:** bug

**Status:** ready-for-agent

**Blocked by:** None

Phase B von [0.1.0](../../releases/plan/0.1.0.md): Nichts geht verloren.

## Was passiert

Ein Chat sendet 49 Dateiverweise, ein Antwortzitat und den Grundkontext an den Anbieter. Beim Wiederöffnen fehlen der gesendete Auftrag und die Antwort im Verlauf, obwohl der Grundkontext als versendet gilt.

## Was passieren sollte

Gezählt wird nach allen Ergänzungen. Über 50 lehnt Minimap vor dem Start ab, mit der Zahl und der Grenze. Text und Auswahl bleiben, der Nutzer entfernt etwas und sendet neu. Bereits gesendete Runden mit mehr als 50 Verweisen sollen auch nach dem Wiederöffnen sichtbar bleiben. Dabei ändert Minimap das Journal nicht.

## Schritte zum Nachstellen

1. Eine Testinstanz mit einem Codex-Testanbieter verwenden, der Dateiverweise und Anhänge unterstützt und die Starts je Auftrag mitzählt. Ein Testprojekt mit mindestens 49 kleinen Textdateien und zwei aktiven Arbeitsständen vorbereiten. A hat einen leeren Grundkontext. B hat einen freigegebenen Grundkontext, der in diesem Chat noch nicht verwendet wurde. Codex als Standard für native Chats wählen.
2. In A über „Neue Session“ einen Chat öffnen. „Begrüße mich“ senden und die Antwort abwarten. A bleibt das Schreibziel.
3. Über „Antworten“ die Antwort zitieren und „Prüfe die Notizen“ schreiben. 49 verschiedene Dateien aus dem Projekt auswählen. Für jede Datei die Auswahl über „+“ und „Dateien“ erneut öffnen.
4. Über „Schreibziel wechseln“ B auswählen. Auf „Angehängt · Noch nicht gesendet“ und die Sicherung des Entwurfs warten. „Mit Kontext senden“ wählen.
5. Den Chat erneut aus dem gespeicherten Bestand öffnen. Den sichtbaren Verlauf und die Zuordnung des Grundkontexts mit den Aufrufen des Testanbieters vergleichen.
6. Als Kontrolle in einem neuen Chat mit 48 Dateien wiederholen. Mit Zitat und Grundkontext sind es genau 50 Verweise.
7. Im ersten Chat nur nach der sichtbaren Ablehnung und ohne weiteren Anbieteraufruf eine Datei abwählen. Dann selbst erneut senden und den Chat wieder öffnen. Aufrufe, Inhalt, beide Runden und die gespeicherte Verwendung vergleichen.

## Abnahmekriterien

- [ ] Über 50 Verweise nach allen Ergänzungen startet kein Anbieter, und nichts gilt als gesendet. Die Meldung nennt die Zahl und die Grenze.
  - Prüfung: critical · Test mit 49 Dateien, Zitat und Grundkontext, dazu einer mit Wissensquellen; rot auf dem heutigen Stand
- [ ] Text, Verweise und Optionen bleiben im Eingabefeld. Vormerkungen des Grundkontexts und der Quellen werden wieder frei, ein zweiter Versuch mit weniger Verweisen geht durch.
  - Prüfung: critical · Test bis zum zweiten Senden, Bestand der Vormerkungen vorher und nachher
- [ ] Genau 50 nach allen Ergänzungen gehen hinaus, und die Runde steht nach dem Wiederöffnen vollständig da.
  - Prüfung: critical · Senden, Schreiben und neu Lesen mit echten Dateien
- [ ] Vom Handy, aus der Warteschlange und am Rechner gilt dieselbe Grenze mit derselben Meldung.
  - Prüfung: standard · je Weg ein Test
- [ ] Geklärt und hier festgehalten: Steht eine schon gesendete Runde mit mehr als 50 Verweisen noch lesbar in der Datei des Chats? Wenn ja, zeigt Minimap sie wieder an.
  - Prüfung: critical · Datei einer nachgestellten Runde lesen; die Datei des Nutzers wird dafür nicht verändert

## Comments

- 30.12.2026, Umsetzung: Angelegt im Auftrag der Projektleitung nach dem Fund von codex-2. Nummer 127, weil 126 im Fork vergeben ist.
- 30.12.2026 · Gegenprobe [`b98ed46635`](https://github.com/Luis85/Minimap-Fork/commit/b98ed46635930aecbe24603789fa7b7f133d0216) auf `29dc95aae2` in `tests/unit/main/ipc/routes/native-reference-capacity.test.ts`. Mit 50 Verweisen blieb die zweite Runde sichtbar. Bei 51 Verweisen erhielt der Testanbieter den Auftrag einmal. Der Bestand vermerkte `sent`. Die Antwortprüfung meldete `Ergebnis native.start passt nicht zum Vertrag: value.history.1.references: erwartet <=50`. Beim Wiederöffnen blieben der Entwurf und die erste Runde sichtbar. Die Einzelwiederholung bestätigte den Fehler.
- Die zusätzliche [Journalprüfung `183d1c702a`](https://github.com/Luis85/Minimap-Fork/commit/183d1c702a0086e0eae0166e2864cc0613e2a1cc) beantwortet die Frage nach dem Datenverlust. Bei 50 und 51 Verweisen ließen sich der zweite Auftrag, die vollständige Verweisliste, die Antwort „Hallo“ und der Abschluss vor und nach dem Wiederöffnen direkt aus dem Journal lesen. Die schon vor dem Öffnen vorhandenen Dateien blieben bytegleich. Bei 51 Verweisen meldete der reguläre Leser `incomplete` und zeigte nur die erste Runde an. Das nachgebildete Journal enthält die fehlende Runde also weiterhin. Erneutes Senden würde den Auftrag wiederholen.
- Auf `183d1c702a` bestanden drei der vier Fälle. Die geforderte Ablehnung des 51. Verweises scheiterte auch einzeln. Geprüft unter Linux über die Chatroute mit einem nachgebildeten Codex-Anbieter, dem regulären Chatleser, nachgebildeten Dateien und SQLite im Arbeitsspeicher. Beim Wiederöffnen wurde die Sitzungsverwaltung neu aufgebaut. Die damalige Probe umfasste weder einen Neustart der App noch die Bedienung am Desktop oder auf einem echten Handy.
- Am Handy lassen sich derzeit höchstens fünf Dateien oder Bilder zusammen und zehn Minimap-Verweise auswählen. Bei einem bestehenden Chat zählen außerdem die am Rechner zum Nachladen bestätigten Wissensquellen und eine etwaige ausstehende Übergabe mit. So kommen zehn Einträge vom Handy und 41 bestätigte Quellen auf 51 Verweise. Mit 40 Quellen greift bei 50 Verweisen weiterhin die Grenze von acht Anhängen. Die Gegenprobe für den erfolgreichen Versand von 50 Verweisen am gemeinsamen Startweg bildet die Ergänzungen deshalb nach.
- 31.12.2026 · Grenze beim Zurücknehmen des Grundkontexts (Folgefall 140). Bei 51 Verweisen weist Minimap den Auftrag vor dem Anbieterstart ab. Ist der Speicher bei der Rücknahme kurz belegt, entfernt der zweite Versuch die Vormerkung und die für diesen Auftrag neu erteilte Freigabe der Sitzung für das Schreibziel. Die Gegenprobe simulierte, dass der Speicher bei beiden Versuchen belegt war. Die Vormerkung und die Freigabe blieben bestehen. Nach einem Neustart der Sitzungsverwaltung mit derselben geöffneten Datenbank blieb auch der auf 50 Verweise verkürzte Auftrag mit diesem Grundkontext blockiert.
- 31.12.2026 · [App-Test unter Linux](https://github.com/Luis85/Minimap-Fork/blob/1e041c3de3f035281fb087fafd06756ebe3ffe8f/tests/e2e/jobs/12-nichts-verlieren/chat-verweise.e2e.mjs) auf `1e041c3de3` mit einem Codex-Testanbieter bestanden. Bei 49 Dateien, Zitat und Grundkontext meldete Minimap „Dieser Auftrag enthält 51 Verweise, zulässig sind höchstens 50.“ Nur die Begrüßung erreichte den Anbieter. Der vollständige Entwurf überstand den Neustart. Nach Abwahl einer Datei und erneutem Klick erhielt der Anbieter genau einen weiteren Auftrag. Nach dem zweiten Neustart zeigte der Chat beide Runden und alle 50 Verweise. Der Grundkontext war einmal als gesendet vermerkt.
- Eine getrennte Leseprobe verwendete den [App-Bau `9070eb4fc8`](https://github.com/Luis85/Minimap-Fork/commit/9070eb4fc8ac28bc4873d4d388039214c6ff459a). Bei geschlossener App erhielt die zweite Runde im Testjournal zusätzlich einen oder acht Anhänge. Nach jeweils zwei Neustarts zeigte der Chat alle 51 beziehungsweise 58 Bezüge. Die ersten 50 kamen als Verweise im Fenster an, die übrigen als Anhangnamen. Die Journaldateien blieben bytegleich. Der Testanbieter zählte weiter zwei Aufträge. Ein echtes Handy, macOS und Windows wurden in diesen Proben nicht geprüft.
- 31.12.2026 · Wechsel zwischen zwei Fenstern. Nach der Abwahl des Grundkontexts konnte das zweite Fenster die frühere Fassung senden. Beim Wiederöffnen bot Minimap die angehaltene Nachricht erneut an. Der Testanbieter zählte zweimal „Prüfe die Notizen“. Das ließ sich auch bei überlappenden Starts und nach einer zweiten Ablehnung mit neuer Kennung einzeln nachstellen. Auf `a73eae7e63` bestanden 57 Tests aus sechs Dateien. Die IPC-Tests prüfen die gespeicherte Warteschlange und zählen Anbieteraufrufe. Der Oberflächentest bildet die beiden Fenster nach.
- 31.12.2026 · Beim Wiederverbinden darf eine noch offene Entwurfswahl keine inzwischen gesendete Nachricht zurückholen. In den Oberflächenproben auf `d624d66f45` gelangte alter Text zurück ins Eingabefeld. Ohne Verbindung blieb die Übernahme möglich. Auch vor der Antwort auf eine laufende Sicherung konnte die Oberfläche erneut einen Start anfragen. Die nachgebildete Schnittstelle lehnte diese Anfrage als belegt ab. Alle drei Fälle scheiterten auch einzeln. Auf `408f0ee9f3` bestanden sie und die Gegenprobe für die eigene Sicherung. Ein anderer Test zur bereits gesendeten Nachricht überschritt im gemeinsamen Lauf fünf Sekunden und bestand einzeln in 3,19 Sekunden. Die Proben verwenden getrennte Oberflächenzustände und eine nachgebildete Schnittstelle. Minimap öffnet pro Umgebungspfad nur ein Fenster.
- Leseprobe auf `84c130bd38` in Electron unter Linux. Bei geschlossener App bekam die zweite Runde von acht Testchats im Journal je einen bis acht zusätzliche Anhangnamen. Bei allen Größen von 51 bis 58 Verweisen blieben nach zwei Neustarts beide Runden, 49 Dateinamen, das Zitat und die weiteren Namen sichtbar. Die Journaldateien blieben bytegleich, der Testanbieter zählte weiter zwei Aufträge. Bei 57 fehlte im ersten Lauf nach dem zweiten Neustart „Workspace“ nach zehn Sekunden. Die Einzelwiederholung bestand. Die Probe belegt das Lesen der Namen. Den ursprünglichen Versand und die Inhalte der zusätzlichen Anhänge prüft sie nicht.
- Im Linux-Plattformlauf auf `f7f588b726` bestanden 2.166 Fälle, 48 entfielen durch die Plattformbedingungen. `copy-folder.platform.test.ts` meldete `448` statt `493`. Die Testdatei hatte schon vor dem Kopieren den Modus `0700`. Der Einzeltest scheiterte mit der Dateimaske `0077` auch auf der Basis `59a668f5c4` und bestand in der separaten Gegenprobe mit `0022` auf beiden Ständen.
- Neue Nachricht auf `84c130bd38` in Electron unter Linux. Playwright meldete `Test timeout of 120000ms exceeded` nach 46 von 49 Dateiauswahlen. Zwei weitere Durchgänge bestätigten die Ablehnung bei 51, den ungesendeten Entwurf nach dem ersten Neustart und einen weiteren Auftrag mit genau 50 Verweisen. Beim zweiten Neustart liefen beide in dieselbe Zeitgrenze, beim Aufräumen fehlte die Umgebung (`no-environment`). Ein vierter Durchgang endete beim Wiederöffnen nach dem ersten Neustart. Zwei der vier Einzelwiederholungen überschritten 120 Sekunden, einmal beim Wiederöffnen und einmal beim Prüfen der Bindung. Zweimal fehlte der aktive Tab nach zehn Sekunden.
- Auf `84c130bd38` bestanden Oxlint und alle neun Typgruppen. Die vier Vue-Gruppen liefen separat. In den 68 gezielt geprüften Testdateien bestanden 685 von 686 Fällen. Bei den Regeltests bestanden 1.800 von 1.801 Fällen. `ChatTree.test.ts:87` und `adr-nummern.test.ts:166` meldeten `Test timed out in 5000ms`. Beide bestanden einzeln in 1.837 und 2.283 ms.
- Die Probe auf `84c130bd38` umfasste 20 bestandene Tests in `native-reference-capacity.test.ts` und 13 in `native-reference-limits.test.ts`. Bei 51 Verweisen erhielt der Anbieter keinen weiteren Auftrag. Der gespeicherte Entwurf enthielt weiterhin Text, Verweise und Optionen. Die Tests verglichen auch Freigaben, Quellenauswahl und Verwendungen vor und nach der Ablehnung. Das Ändern einer Option im Eingabefeld zwischen zwei Versuchen wurde dort nicht eigens geprüft.
- Am Handy prüfte `chat-reference-sources.test.ts` die Nachricht mit zehn Einträgen und 41 im Fenster bestätigten Wissensquellen. Die Ablehnung nannte 51. Mit 40 Quellen griff die zusätzliche Anhanggrenze. Nach der Korrektur auf acht Quellen ging der Auftrag einmal an den Testanbieter. Die Prüfungen der deutschen und englischen Meldung in `ChatReferenceCapacity.test.ts` verwenden nachgebildete Antworten. Für die Warteschlangen prüften getrennte Tests den Start und die Anzeige der angehaltenen Zeile. Die Tests ersetzen keinen Durchgang mit einem echten Handy.
- Die vollständige App-Prüfung auf dem gemeinsamen Stand, die CI, macOS und Windows sind für diese Korrektur noch offen.
