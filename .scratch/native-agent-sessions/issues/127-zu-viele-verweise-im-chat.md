# 127: Bei mehr als 50 Verweisen fehlt nach dem Wiederöffnen eine gesendete Runde

**What to build:** Ein Chat sendet 49 Dateiverweise, ein Antwortzitat und den Grundkontext an den Anbieter. Beim Wiederöffnen fehlen der gesendete Auftrag und die Antwort im Verlauf, obwohl der Grundkontext als versendet gilt.

**Type:** bug

**Status:** needs-triage

**Phase:** Nichts geht verloren · vor 0.1.0

## Was passiert

Ein Chat sendet 49 Dateiverweise, ein Antwortzitat und den Grundkontext an den Anbieter. Beim Wiederöffnen fehlen der gesendete Auftrag und die Antwort im Verlauf, obwohl der Grundkontext als versendet gilt.

## Was passieren sollte

Minimap zählt alle Verweise, sobald der Auftrag vollständig ist. Auch ein Zitat und der automatisch ergänzte Grundkontext zählen mit. Bei mehr als 50 Verweisen erklärt Minimap vor dem Versand in einem Satz, wie viele Verweise der Auftrag enthält und wie viele erlaubt sind. Der Nutzer kann die Auswahl ändern und selbst erneut senden.

## Schritte zum Nachstellen

1. Eine Testinstanz mit einem Codex-Testanbieter verwenden, der Dateiverweise und Anhänge unterstützt und die Starts je Auftrag mitzählt. Ein Testprojekt mit mindestens 49 kleinen Textdateien und zwei aktiven Arbeitsständen vorbereiten. A hat einen leeren Grundkontext. B hat einen freigegebenen Grundkontext, der in diesem Chat noch nicht verwendet wurde. Codex als Standard für native Chats wählen.
2. In A über „Neue Session“ einen Chat öffnen. „Begrüße mich“ senden und die Antwort abwarten. A bleibt das Schreibziel.
3. Über „Antworten“ die Antwort zitieren und „Prüfe die Notizen“ schreiben. 49 verschiedene Dateien aus dem Projekt auswählen. Für jede Datei die Auswahl über „+“ und „Dateien“ erneut öffnen.
4. Über „Schreibziel wechseln“ B auswählen. Auf „Angehängt · Noch nicht gesendet“ und die Sicherung des Entwurfs warten. „Mit Kontext senden“ wählen.
5. Den Chat erneut aus dem gespeicherten Bestand öffnen. Den sichtbaren Verlauf und die Zuordnung des Grundkontexts mit den Aufrufen des Testanbieters vergleichen.
6. Als Kontrolle in einem neuen Chat mit 48 Dateien wiederholen. Mit Zitat und Grundkontext sind es genau 50 Verweise.

## Abnahmekriterien

- [ ] Ein Regressionstest stellt den Fehler vor der Korrektur nach und besteht danach. Die Schritte oben führen bei 51 Verweisen zu einer sichtbaren Ablehnung vor dem ersten Aufruf des Anbieters für diesen Auftrag.
  - Prüfung: critical · Aufrufe des Testanbieters mitzählen und den Chat erneut öffnen · manual
- [ ] Die speichernde Seite prüft die endgültige Liste nach allen Ergänzungen. Für Desktop und Handy gilt dieselbe Grenze. Der Hinweis nennt Zahl und Grenze in einem Satz, etwa „Dieser Auftrag enthält 51 Verweise, zulässig sind höchstens 50.“
  - Prüfung: critical · Am gemeinsamen Startweg `startNative` je eine vollständige Liste mit 50 und 51 Verweisen für beide Eingänge vorbereiten und die Antworten prüfen. Den Hinweis im Fenster auslösen und seine Darstellung am Handy mit der nachgebildeten Ablehnung prüfen · manual
- [ ] Bei einer Ablehnung bleiben Text, Zitat, Dateiauswahl und Grundkontext erhalten. Der Chat gibt alle Vormerkungen des abgelehnten Auftrags frei und vermerkt keine Verwendung. Auch nach erneutem Öffnen erfolgt kein automatischer Versand.
  - Prüfung: critical · Den Entwurf und die Auswahl vor und nach dem Wiederöffnen vergleichen, Vormerkungen und Verwendungen nachlesen · manual
- [ ] Mit genau 50 Verweisen lässt sich der Auftrag einmal senden. Nach erneutem Öffnen sind beide Runden einschließlich aller Verweise sichtbar.
  - Prüfung: critical · Nach der Ablehnung eine Datei abwählen, selbst erneut senden und die gespeicherte Runde mit der Übergabe vergleichen · manual

## Comments

- 30.12.2026 · Gegenprobe [`b98ed46635`](https://github.com/Luis85/Minimap-Fork/commit/b98ed46635930aecbe24603789fa7b7f133d0216) auf `29dc95aae2` in `tests/unit/main/ipc/routes/native-reference-capacity.test.ts`. Mit 50 Verweisen blieb die zweite Runde sichtbar. Bei 51 Verweisen erhielt der Testanbieter den Auftrag einmal. Der Bestand vermerkte `sent`. Die Antwortprüfung meldete `Ergebnis native.start passt nicht zum Vertrag: value.history.1.references: erwartet <=50`. Beim Wiederöffnen blieben der Entwurf und die erste Runde sichtbar. Die Einzelwiederholung bestätigte den Fehler.
- Die zusätzliche [Journalprüfung `183d1c702a`](https://github.com/Luis85/Minimap-Fork/commit/183d1c702a0086e0eae0166e2864cc0613e2a1cc) beantwortet die Frage nach dem Datenverlust. Bei 50 und 51 Verweisen ließen sich der zweite Auftrag, die vollständige Verweisliste, die Antwort „Hallo“ und der Abschluss vor und nach dem Wiederöffnen direkt aus dem Journal lesen. Die schon vor dem Öffnen vorhandenen Dateien blieben bytegleich. Bei 51 Verweisen meldete der reguläre Leser `incomplete` und zeigte nur die erste Runde an. Das nachgebildete Journal enthält die fehlende Runde also weiterhin. Erneutes Senden würde den Auftrag wiederholen.
- Auf `183d1c702a` bestanden drei der vier Fälle. Die geforderte Ablehnung des 51. Verweises scheiterte auch einzeln. Geprüft unter Linux über die Chatroute mit einem nachgebildeten Codex-Anbieter, dem regulären Chatleser, nachgebildeten Dateien und SQLite im Arbeitsspeicher. Beim Wiederöffnen wurde die Sitzungsverwaltung neu aufgebaut. Ein Neustart der gesamten App, die Bedienung am Desktop und ein echtes Handy sind noch offen.
- Am Handy lassen sich derzeit höchstens fünf Dateien oder Bilder zusammen und zehn Minimap-Verweise auswählen. Bei einem bestehenden Chat zählen außerdem die am Rechner zum Nachladen bestätigten Wissensquellen und eine etwaige ausstehende Übergabe mit. So kommen zehn Einträge vom Handy und 41 bestätigte Quellen auf 51 Verweise. Mit 40 Quellen greift bei 50 Verweisen weiterhin die Grenze von acht Anhängen. Die Gegenprobe für den erfolgreichen Versand von 50 Verweisen am gemeinsamen Startweg bildet die Ergänzungen deshalb nach.
- 31.12.2026 · Grenze beim Zurücknehmen des Grundkontexts (Folgefall 140). Bei 51 Verweisen weist Minimap den Auftrag vor dem Anbieterstart ab. Ist der Speicher bei der Rücknahme kurz belegt, entfernt der zweite Versuch die Vormerkung und die für diesen Auftrag neu erteilte Freigabe der Sitzung für das Schreibziel. Die Gegenprobe simulierte, dass der Speicher bei beiden Versuchen belegt war. Die Vormerkung und die Freigabe blieben bestehen. Nach einem Neustart der Sitzungsverwaltung mit derselben geöffneten Datenbank blieb auch der auf 50 Verweise verkürzte Auftrag mit diesem Grundkontext blockiert.
- 31.12.2026 · [App-Test unter Linux](https://github.com/Luis85/Minimap-Fork/blob/1e041c3de3f035281fb087fafd06756ebe3ffe8f/tests/e2e/jobs/12-nichts-verlieren/chat-verweise.e2e.mjs) auf `1e041c3de3` mit einem Codex-Testanbieter bestanden. Bei 49 Dateien, Zitat und Grundkontext meldete Minimap „Dieser Auftrag enthält 51 Verweise, zulässig sind höchstens 50.“ Nur die Begrüßung erreichte den Anbieter. Der vollständige Entwurf überstand den Neustart. Nach Abwahl einer Datei und erneutem Klick erhielt der Anbieter genau einen weiteren Auftrag. Nach dem zweiten Neustart zeigte der Chat beide Runden und alle 50 Verweise. Der Grundkontext war einmal als gesendet vermerkt.
- Eine getrennte Leseprobe verwendete den [App-Bau `9070eb4fc8`](https://github.com/Luis85/Minimap-Fork/commit/9070eb4fc8ac28bc4873d4d388039214c6ff459a). Bei geschlossener App erhielt die zweite Runde im Testjournal zusätzlich einen oder acht Anhänge. Nach jeweils zwei Neustarts zeigte der Chat alle 51 beziehungsweise 58 Bezüge. Die ersten 50 kamen als Verweise im Fenster an, die übrigen als Anhangnamen. Die Journaldateien blieben bytegleich. Der Testanbieter zählte weiter zwei Aufträge. Ein echtes Handy, macOS und Windows wurden in diesen Proben nicht geprüft.
- 31.12.2026 · Wechsel zwischen zwei Fenstern. Nach der Abwahl des Grundkontexts konnte das zweite Fenster die frühere Fassung senden. Beim Wiederöffnen bot Minimap die angehaltene Nachricht erneut an. Der Testanbieter zählte zweimal „Prüfe die Notizen“. Das ließ sich auch bei überlappenden Starts und nach einer zweiten Ablehnung mit neuer Kennung einzeln nachstellen. Auf `a73eae7e63` bestanden 57 Tests aus sechs Dateien. Die IPC-Tests prüfen die gespeicherte Warteschlange und zählen Anbieteraufrufe. Der Oberflächentest bildet die beiden Fenster nach.
- 31.12.2026 · Beim Wiederverbinden darf eine noch offene Entwurfswahl keine inzwischen gesendete Nachricht zurückholen. In den Oberflächenproben auf `d624d66f45` gelangte alter Text zurück ins Eingabefeld. Ohne Verbindung blieb die Übernahme möglich. Auch vor der Antwort auf eine laufende Sicherung konnte die Oberfläche erneut einen Start anfragen. Die nachgebildete Schnittstelle lehnte diese Anfrage als belegt ab. Alle drei Fälle scheiterten auch einzeln. Auf `408f0ee9f3` bestanden sie und die Gegenprobe für die eigene Sicherung. Ein anderer Test zur bereits gesendeten Nachricht überschritt im gemeinsamen Lauf fünf Sekunden und bestand einzeln in 3,19 Sekunden. Die Proben verwenden getrennte Oberflächenzustände und eine nachgebildete Schnittstelle. Minimap öffnet pro Umgebungspfad nur ein Fenster.
