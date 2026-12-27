# 100: Die Vorschau bleibt nach einem Lesefehler unlesbar

**What to build:** Nach einem kurzen Lesefehler meldet die Vorschau weiter „unlesbar“, obwohl die Datei inzwischen fehlt oder wieder lesbar ist. Bei einer umbenannten Markdown-Datei kann der Hinweis auf den neuen Namen verloren gehen.

**Type:** bug

**Status:** needs-triage

## Was passiert

Nach einem kurzen Lesefehler meldet die Vorschau weiter „unlesbar“, obwohl die Datei inzwischen fehlt oder wieder lesbar ist. Bei einer umbenannten Markdown-Datei kann der Hinweis auf den neuen Namen verloren gehen.

Der Wächter fragt erst den Dateistand mit `stat` ab und liest die Datei anschließend gesondert. Er merkt sich den Stand auch dann, wenn das Lesen scheitert. Bleibt der Stand gleich, löst er keinen neuen Leseversuch aus. Eine Fehlermeldung verbraucht zudem die Kennung der zuletzt angezeigten Datei.

## Was passieren sollte

Die offene Vorschau erkennt von selbst, ob die Datei fehlt oder wieder gelesen werden kann. Bei einer eindeutigen Umbenennung im selben Ordner bleibt der neue Name sichtbar. Ein lokaler Entwurf bleibt erhalten.

## Schritte zum Nachstellen

1. Eine Markdown-Datei öffnen und einen Entwurf eingeben. Die Datei außerhalb der App löschen oder im selben Ordner umbenennen.
2. Nachdem der Wächter den fehlenden Pfad festgestellt hat, den Zugriff auf den Ordner für genau das anschließende Lesen sperren. Danach den Zugriff wieder erlauben.
3. Die Vorschau geöffnet lassen. Obwohl die weiteren Abfragen „fehlt“ ergeben, bleibt der Hinweis auf „unlesbar“ stehen.
4. Als Gegenprobe die Datei stehen lassen und nur das erste Lesen sperren. Danach schützt kein geänderter Dateistempel vor derselben falschen Meldung.

## Abnahmekriterien

- [ ] Die Tests stellen die Fehler vor der Behebung nach und bestehen danach. Bei den Schritten oben erscheint der richtige Stand ohne erneutes Öffnen.
- [ ] Die Vorschau meldet das Fehlen auch bei einem kurz gesperrten Zugriff und erkennt die Wiederanlage. Ein Dateistempel darf denselben Wortlaut wie ein Fehlergrund haben.
- [ ] Der eindeutige neue Name einer Markdown-Datei bleibt nach einer Störung bei der Abfrage des Dateistands oder beim Lesen erhalten. Mehrdeutige Treffer bleiben ohne Vorschlag.
- [ ] Auch ohne geänderten Dateistempel erholt sich die Vorschau nach einer längeren Sperre. Bei dauerhafter Sperre meldet sie den Fehler einmal und fragt den Stand im gewohnten Ruheabstand ab.
- [ ] Ein Nachlesen während eines eigenen Schreibens liefert keinen Zwischenstand. Nach der Abmeldung kommt keine Meldung mehr.

## Comments

- 27.12.2026. Auftrag der Leitung für Paket 02 nach dateien/99. In der Windows-CI auf `3323b267f7` meldete `preview-watch.platform.test.ts:61` nach dem Löschen einmal `unreadable` statt `missing`. Die konkrete Ursache unter Windows bleibt bis zum Nachweis in der CI offen.
- Auf Linux mit echten Dateien und kurz entzogenen Ordnerrechten zwischen den Zugriffen nachgestellt. Bei `stat → missing` und `readBytes → failed` blieb „unlesbar“ selbst nach zwei simulierten Minuten stehen. Scheiterten beide Zugriffe, wechselte der Hinweis später zu „fehlt“, verlor aber das Umbenennungsziel. Der Entwurf blieb erhalten.
- Vor der Behebung auf `6d01a0b6a6` liefen 18 bestehende Tests grün. Neun neue scheiterten, jeweils auch einzeln. Unter anderem meldete Vitest `expected "vi.fn()" to be called 2 times, but got 1 times` und `reason: unreadable` statt `reason: missing`. Ein zehnter Fall scheiterte nach der ersten Korrektur zweimal einzeln. Bei einer Sperre nach dem ersten Hinweis fehlte `movedTo: neu.md`.
- Die Vorschau übernimmt einen fehlenden Pfad aus der Dateiabfrage, bewahrt die Kennung bei einer vorübergehenden Störung und prüft ein bereits erkanntes Umbenennungsziel erneut. Bleibt der Dateistempel bei einer Lesesperre gleich, versucht sie das Lesen nach 500 ms und dann in wachsenden Abständen bis zu einer Minute. Das geschieht beim normalen Nachsehen.
- Eine zusätzliche lokale Probe verlangte nach der ersten Wiederholung dauerhaft keine weiteren Leseversuche. Sie scheiterte auch allein mit `expected 8 to be less than or equal to 3`. Ohne gelegentliches Lesen würde eine längere Sperre bei gleichem Dateistempel unbemerkt enden. In drei Proben über je zehn simulierte Minuten gab es im ersten Zeitraum 50 Abfragen und 7 Leseversuche, danach je Minute 30 Abfragen und einen Leseversuch. Nach der Freigabe erschien der Text von selbst.
- Unter Linux nach der Behebung bestanden alle 28 Tests mit `npx --no-install vitest run --maxWorkers=1 tests/unit/main/explorer/preview-watch*.test.ts`, davon alle 21 Plattformfälle auch getrennt mit `--project platform`. Die Tests prüfen unter anderem eine Schreibkollision, Abmeldung während der Wiederholung, Erholung ohne neuen Stempel und das Umbenennen mit einer oder mehreren gestörten Abfragen. Sieben lokale Gegenproben mit echten Dateien bestanden ebenfalls.
- Die Haken warten auf die Gesamtprüfung von Paket 02. Windows und macOS sind offen.

27.12.2026 · Nachprüfungen unter Linux auf dem Stand von dateien/99.

- Auf `9e20d78608` fehlte bei gesperrtem Ordner oder vorübergehend unlesbarem Nachbarn der neue Name. Ein kurzer Fehler von `stat` konnte außerdem den Schreibschutz aufheben. Die Suche unterscheidet jetzt eine unvollständige Prüfung von einem vollständigen Ergebnis ohne Treffer. Eine Berechtigung zum Schreiben gilt erst, nachdem sie der Dateidienst bestätigt hat.
- Eine gelöschte Datei und eine neue konnten unmittelbar dieselbe Dateikennung haben. Der erste Versuch änderte auch die für Workflows gespeicherte Kennung. Beide Fehler traten jeweils einzeln auf. Die ursprüngliche Kennung und der Dateistempel bleiben erhalten. Nur die Suche der Vorschau unterscheidet zusätzlich die Erstellungszeit, soweit das Dateisystem sie liefert. Beim Lesen nach einer Sperre prüft die Vorschau Kennung und Schreibrecht noch einmal. Wechselt die Datei zweimal, wartet sie auf die nächste Abfrage. In der unabhängigen Prüfung auf `66e5c9bc59` bestanden 51 Fälle.
- Auf `6f757bf7d7` führte die Rückkehr zum Tab nach einem fehlgeschlagenen Schreiben in zwei von sechs Proben zu einem weiteren Versuch ohne Eingabe. Beide scheiterten einzeln mit `expected "vi.fn()" to be called 1 times, but got 2 times`. Nach der Korrektur von [99](99-zurueckgenommene-aenderung-kommt-wieder.md) bestanden alle sechs.
- Auf `8183d4c3ef` blieb „fehlt“ nach kurz widersprüchlichen Antworten beim Öffnen stehen. Nach einer Sperre reichten zwei solche Antworten für denselben Fehler. Außerdem verhinderte unter Linux die fremde Datei `Liste?.md` im selben Ordner den Vorschlag. Vier neue Tests scheiterten auch einzeln. Die Vorschau liest bei gleichem Stempel in wachsenden Abständen weiter. Nach schon bestätigtem Fehlen bleibt es beim Ruheabstand. Der erste Versuch las neunmal statt dreimal in der ersten Minute, auch im Einzeltest. Auf `ee0f2bd5d4` bestanden alle 79 Prüfungen einschließlich des unveränderten Leistungsvertrags. Ein nicht als Ziel zulässiger Name zählt als weiterer harter Verweis, wenn er tatsächlich auf dieselbe Datei zeigt.
- Zwei weitere Proben belegten je einen Fehler auch einzeln. Nach gesperrter Suche lag der bestätigte Text bereits vor und erschien erst eine Minute später. Bei einem Ordner am alten Pfad folgten dagegen zwei unnötige Leseversuche. Die Vorschau übernimmt jetzt direkt den bestätigten Text. Einen Ordner erkennt sie am Typ des Eintrags.
- In der ersten Wiederholung mit diesen beiden Korrekturen beobachteten zwei Plattformtests zu wenige Aufrufe. Die Prüfung zur vorübergehend gesperrten Umbenennung zählte einen statt mehr als drei Zugriffe. Die Prüfung der beiden Felder zählte null statt zwei. Beide bestanden einzeln mit unveränderten Fristen. Anschließend bestanden alle 81 Tests für die Vorschau, den Dateizugriff und die Workflow-Auslöser zusammen. Windows und macOS sind weiterhin offen.
- Auf `2d0090e386` konnte zwischen der Prüfung eines Ordners und dem Nachlesen bereits eine schreibgeschützte Datei am selben Ort liegen. Der Vorschau fehlten dann der Schreibschutz und nach dem Verschieben der neue Name. Die unabhängige Probe verwendete eine echte Datei mit Leserecht. Der Regressionstest für beide Merkmale scheiterte auch allein. Die Nachprüfung von Kennung und Schreibrecht gilt nun für jeden vorhandenen Eintrag. Der Typ beschränkt weiterhin die wiederkehrenden Leseversuche. Alle 82 Tests der Gruppe bestanden.
