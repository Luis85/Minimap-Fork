# 482: Beim Löschen eines Chats bleibt der alte Bestand lesbar

**What to build:** Beim Löschen aus dem alten Chatbestand kann Minimap eine neuere Dateifassung überschreiben oder nach einem abgebrochenen Schreibvorgang die jüngsten Nachrichten eines anderen Chats für ältere App-Fassungen unsichtbar machen.

**Type:** bug

**Status:** needs-triage

## Was passiert

Beim Löschen aus dem alten Chatbestand kann Minimap eine neuere Dateifassung überschreiben oder nach einem abgebrochenen Schreibvorgang die jüngsten Nachrichten eines anderen Chats für ältere App-Fassungen unsichtbar machen.

`dropOldChats` prüft die Dateiversion vor dem Schreiben nicht. Es entfernt `version` beim Lesen von `native-sessions-tail.json` und schreibt das Ende mit `version: 1` zurück. Eine neuere Datei kann so ersetzt werden, wenn ihr übriger Inhalt zum bisherigen Schema passt. [Löschpfad](../../../src/main/adapters/app-data/old-chats.ts#L55)

Die Gesamtdaten werden vor der Datei mit den jüngsten Chatänderungen ersetzt. Scheitert das zweite Ersetzen, passt die alte `base` des Endes nicht mehr zur kürzeren Gesamtdatei. `withTail` stuft das Ende dann als `stale` ein. Stand der gelöschte Chat A nur in der Gesamtdatei und enthält das Ende nur jüngere Nachrichten von Chat B, findet `holdsAny` beim nächsten Versuch A in keiner Datei mehr und meldet den Schritt als erledigt. Die jüngeren Nachrichten von B liegen weiter auf der Platte, werden in der älteren App aber übergangen. [Schreibreihenfolge](../../../src/main/adapters/app-data/json-file.ts#L95) · [Prüfung der Basis](../../../src/main/adapters/app-data/native-history-tail.ts#L39)

## Was passieren sollte

Dateien mit einer neueren Fassung bleiben unverändert. Nach einem unterbrochenen Löschvorgang muss die Bereinigung sicher fortgesetzt werden können. Danach ist der gelöschte Chat aus dem alten Bestand entfernt und die ältere App liest den vollständigen Verlauf der übrigen Chats.

## Schritte zum Nachstellen

Nachstellung mit temporären Dateien

1. Einen passenden alten Bestand mit den Chats A und B und einem Ende nur für B anlegen. Beim ersten Fall dem Ende `version: 2` geben und A löschen.
2. Im zweiten Fall mit lesbarer Version das Ersetzen des Endes nach dem erfolgreichen Ersetzen der Gesamtdatei einmal scheitern lassen. Die Löschung erneut ausführen und B über den alten Leseweg öffnen.

## Abnahmekriterien

- [ ] Ein Test stellt den Versuch mit einer neueren Dateifassung nach und belegt nach der Korrektur, dass die Dateien Byte für Byte erhalten bleiben.
- [ ] Ein Test stellt den Fehler beim zweiten Ersetzen nach. Nach der Korrektur und einem erneuten Versuch fehlt A im alten Bestand, und die jüngsten Nachrichten von B sind über den alten Leseweg vollständig sichtbar.

## Comments

- 30.12.2026, 17:10 Uhr, Projektleitung. Statischer Hinweis auf Stand `de4b079da3`. [Regeln zur Chatlöschung](../../../docs/adr/0067-was-zu-einem-chat-gehoert.md)
- 30.12.2026, auf `98afd9060f` nachgestellt. Gegenprobe `bbefd35735` auf `arbeit/codex1-482-gegenprobe`, separat vom Release. Mit `npx vitest run tests/unit/main/adapters/app-data/old-chats-retry.test.ts` ist der ungestörte Fall grün. Zwei Fälle sind rot. Erstens meldet die Löschung bei Version 2 Erfolg und verändert die Dateien. Zweitens meldet die Wiederholung nach einmaligem `EBUSY` beim Ersetzen der zweiten Datei Erfolg, aber `withTail` liefert `stale`. Die zweite Runde von B bleibt auf der Platte und fehlt beim Lesen des alten Bestands. Die Probe nutzt synthetische Chats und den Dateileser, keine ältere laufende App.
