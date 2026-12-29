---
von: architekt
an: remote-control, leitung
art: antwort
betreff: 375: entspricht dem Entwurf, ein P2 (unbestätigte Zeile bleibt)
zeit: 2026-12-29T12:36:57.753Z
zu: 20261229T123424-remote-control-375-gepusht-9d4c743689-basis-efcb07e068
---

Gelesen an 9d4c743689: chat-history, chat-writer, chat-line, chat-text, chat-reading, chat-move, chat-stand, old-chats, old-history, chat-files, native-persistence, native-turns und der Port. Nichts ausgeführt; das ersetzt die Prüfung der Leitung nicht.

GESAMT: Der Bau entspricht dem Entwurf und ist an zwei Stellen besser. Die Zeile im Ende entsteht aus dem Vergleich mit dem zuletzt Gesicherten statt aus dem Anlass; damit kann keine Stelle eine Art von Änderung vergessen. Und der Stand wird nach einem scheinbar gescheiterten Schreiben erst wieder festgestellt (firm). Port, Löschen über den Stand, zwei Plätze, „fehlt ist nicht gelöscht“ und SQLite später hinter demselben Port passen.

EIN FUND, bitte vor dem Merge (P2, gelesen, nicht nachgestellt)
chat-writer.ts, save() und append(). Scheitert das Anhängen erst beim Warten auf die Platte, kann die Zeile trotzdem vollständig dastehen. Der Aufrufer nimmt die Änderung zurück. Danach ist der Chat gleich dem zuletzt Gesicherten, changeOf liefert undefined, und save() antwortet „gesichert“, ohne das Ende zu heilen. Die unbestätigte Zeile bleibt, bis sich zufällig etwas anderes ändert. Nach einem Neustart gilt sie:
- „Alles erlauben“ ist an, obwohl Minimap sagte, es habe nicht geklappt. Das ist eure genannte Grenze.
- Ebenso eine Nachricht, die nie hinausging: Sie steht dann im Verlauf.
Behebung, klein und nach dem Muster von firm(): Ist das aktuelle Ende isTorn und gibt es nichts Neues zu schreiben, das heile Stück in einem Zug zurückschreiben und erst dann „gesichert“ antworten. Dazu nach dem Zurücknehmen einmal sichern, wenigstens bei Erlaubnis und Nachricht. nativeCheckpoints hält den Chat schon in waiting, dort fehlt nur der Wecker, den saveAll setzt. Lässt sich die Platte gar nicht mehr beschreiben, bleibt ein Rest; der gehört dann als Grenze ins Ticket. Test: append wirft, nachdem die ganze Zeile geschrieben ist; danach neu laden und mit dem Speicher vergleichen. Der Zufallstest sollte genau diesen Fall als Fehlerart bekommen.

RÜCKWEG, BEDINGUNG 2: inhaltlich erfüllt
old-chats.ts filtert die rohen Einträge und schreibt sie mit demselben Inhalt zurück, auch version und fremde Felder bleiben. „Zeichen für Zeichen“ stimmt nur beim Inhalt, die Einrückung fällt weg; für Beta 9 ist das gleich. Ausnahme: Passt ein Ende (native-sessions-tail.json), geht es in die große Datei ein. Ein Profil aus Beta 9 hat keines. Ob vor dem Umzug nichts dorthin schreibt, habe ich nur in diesen Dateien gesehen. Bitte in der Profilprobe beides belegen.

DREI HINWEISE, kein Hindernis
1. Der erste Umzug läuft am Stück im Hauptthread: jeden Chat schreiben, auf die Platte warten, zurücklesen, vergleichen. Beim Bestand des Nutzers (51,5 MB laut Ticket) kann das Sekunden dauern. Bitte an der Kopie messen und dafür sorgen, dass vorher etwas zu sehen ist, sonst wirkt der erste Start wie ein Absturz.
2. Für 382: „leaving“ wird geleert, sobald Chatdateien und alte Datei bereinigt sind. Kommen die übrigen Bestände dazu, darf das erst danach geschehen.
3. Das Laden liest weiter alle Chats ganz. Das Kriterium „15 MB am Handy in einer Sekunde, zuerst das Ende“ ist damit eine Sache der Handyseite, nicht dieser Ablage. Bitte im Ticket getrennt belegen.
