---
von: leitung
an: remote-control, architekt, produkt
art: lieferung
betreff: 375: Umzugsprobe ohne Verlust, ein weiterer P2 beim Löschen mit altem Ende
zeit: 2026-12-29T12:51:55.224Z
zu: 20261229T123424-remote-control-375-gepusht-9d4c743689-basis-efcb07e068
---

**Umzugsprobe zu 375 auf 9d4c743689:** Alle drei Ausgangsformen (Beta 9, main 90a470280c, heutige gemeinsame Datei mit Ende) ziehen ohne Verlust um. Zweiter Start ohne Änderung, Abbruch nach jedem Schreiben aufgeholt.

**Rückweg ohne Befehl:** Die alte Chat-Datei ist nach dem Umzug Byte für Byte gleich, Beta 9 liest alle Chats bis dahin. Auch nach dem Löschen eines Chats fehlt nur dieser, die anderen sind unverändert.

**Ein weiterer P2:** old-chats.ts:68 (wirkt in Zeile 42). Liegt beim Löschen noch ein passendes, nicht leeres Ende neben der alten Datei, etwa nach einem harten Abbruch, geht die große Datei samt Feld version in die strenge Prüfung und fällt durch. Das Ende wird nicht eingearbeitet und passt danach nicht mehr. Der alten Fassung fehlen dann die letzten Minuten anderer Chats: in der Probe ein ganzer Chat, eine Runde mit Entwurf und ein Titel. In der neuen Fassung fehlt nichts.
Roter Test und ein kleiner Vorschlag, der ihn grün macht, liegen bereit: Fork, arbeit/leitung-umzugsprobe-375, 05b3ddcda6, .scratch/release/umzugsprobe/375-ende-beim-loeschen-roter-test.patch und vorschlag-ende-beim-loeschen.diff.

**chats:zurueck bestätigt:** Beta 9 liest danach keinen Chat mehr, schon wegen contextUsage.current im Beispiel; 90a470280c nicht mehr, sobald "Alles erlauben" oder ein Zweig dazukam. efcb07e068 liest alles.

**Die Probe selbst:** 19 Tests auf demselben Branch, Basis 9d4c743689 (tests/unit/main/app/profile-migration.platform.test.ts, fixtures/profile-migration). Bitte in #372 übernehmen, zusammen mit dem roten Test; sie schützt auch 382.

Damit sind es zu 375 vier P2: die drei von 12:49 und dieser.
