# agenten-zugriff/45: Journal der Erteilungen

Geprüft: `e813b4d1c65e1418f6b7df95d0560be8ae730725`, Basis `pr-369/stand-m3` `8a920244bab1430f310d73145651e2c0a70dd9b0`.

**Urteil: frei.** Kein P0, kein P1, zwei P2 für das nächste Bündel. Code gelesen, dazu eine unabhängige Gegenprüfung mit Proben. Das Paket geht zusammen mit agenten-zugriff/46 in einen Schnitt (E84).

## Befunde

- **M2-81 (P2), `src/main/agent-api/grant-journal.ts`, `start`:** `waiting` hängt an `marks`. Sind die Einstellungen beim ersten und auch beim zweiten Start unlesbar, sind die Marken beim zweiten leer. `stored()` schreibt dann kein zweites `began`, und der nächste Start hält das Journal noch für wartend. Eine von Hand eingetragene Stufe heißt dann einmal `before-journal` statt `outside` und steht nicht hervor. Gefahren: mit einem unlesbaren Start `outside`, mit zweien `before-journal`. Behebung: `waiting` daraus ableiten, ob das letzte `began` noch `unread` trägt.
- **M2-82 (P2), `src/main/agent-api/access-register.ts`, `recordGrant`:** Eine Senkung wirkt ohne Zeile, auch wenn ihre Frist länger ist. Läuft „Sehen“ für 15 Minuten und erteilt der Nutzer „Ansicht“ (immer bis zum Ende des Kerns), während das Journal nicht schreibbar ist, gilt „Ansicht“ über die 15 Minuten hinaus, und die Karte meldet Erfolg. Gefahren: `grant` antwortet `ok`, `check('view')` ist 24 Stunden später noch `ok`. Behebung: Endet die neue Frist später als die laufende, wie eine Erteilung behandeln.

## In Ordnung

- Zufallslauf über Einstellungen, Register und Journal (400 Runden, wechselnd scheiternde Dateien, zwei Schreibweisen, Neustarts): Keine gespeicherte Stufe stieg ohne Zeile, und ein Start ohne Änderung schrieb nichts.
- `access.journal` antwortet nur dem Fenster; die Dateien liegen samt gedrehten in der Sperre des Datenordners (65).
- Ein Ende wirkt auch, wenn Journal oder Einstellungen nicht schreibbar sind. Lese- und Schreibfehler werden als Grund zurückgegeben, nicht geworfen.
- Geänderte Erwartungen (`define-operation`, `face-parity`, `tools-offered`) nehmen die neue Operation auf und sind nicht schwächer.

## Läufe

- Typen, Regeltests, `quality:static`, `quality:change` und Format grün. Unit-Tests mit Coverage: 44.423 grün, 61 rot, dieselben Fälle wie sonst auf dieser Maschine. `quality:health` meldet keine Funktion dieses Pakets.
- E2E 79 von 79 grün: Rückfrage, Kern, Sessions, Ticketfolge, Tokens und Umgebungen ohne Fenster, Start nach einem Absturz, Job 05 und 16.
- Nicht gefahren: CI, macOS, Windows.

## Zusammenführen

Mit `stand-m3` `2baa9cb7c1c6448b8859846714a56b477681683e` gibt es Konflikte in `src/main/app/agent-api-parts.ts` und `agent-api-wiring.ts`. Beide Seiten müssen bleiben: das Journal und die Sperre des Datenordners. Der aufgelöste Merge `04bc5410c6b17e62ed1d88bd445f45036b4b0424` stimmt: Beide Seiten stehen nebeneinander, sonst keine Abweichung; Typen, Regeltests, `quality:static` und `quality:change` grün, Unit-Tests der betroffenen Ordner bis auf den bekannten Fall `git-panel-native`.

## Offen

- Platz, Form und Worte des Abschnitts *Journal* nimmt der Nutzer ab.
- Nicht gemessen: die Dauer von Start und Seitenabruf bei sehr vielen gedrehten Dateien.

**Nachtrag E2E:** Auf `stand-m3` `4de595eb8867aae43b5ad2a67765bbbbd8bc0eb5` sind alle Eigenschaften (auch die ohne Fenster) und die Jobs 04, 07 und 16 grün, 148 von 148.

## Nachprüfung M2-81 und M2-82: `d7172f3898992e4ff3452391d093f4fb31264eb4`

**Urteil: mergebar, beide erledigt.** Basis `stand-m3` `d3043e4d8e29790f00e1554521398748eb7c6a90`. Code und Tests gelesen, ohne neuen Befund; keine bestehende Erwartung geändert.

- **M2-82:** Endet eine neue Frist später als die laufende, braucht auch eine niedrigere Stufe zuerst ihre Zeile. Alle 81 Paare aus Stufe und Frist sind ohne schreibbares Journal geprüft.
- **M2-81:** Ob das Journal noch wartet, sagt seine letzte Marke, nicht der wievielte Start es ist.
- **Benannte Grenze:** Schreibt Minimap nach einer kaputten `settings.json` nur eine andere Einstellung neu, heißt eine danach von Hand eingetragene Stufe noch `before-journal`.
- **Läufe:** Typen, Regeltests, `quality:static`, `quality:change` grün; keine geänderte Funktion über der Schwelle; Unit-Tests 3109 grün, 1 rot (`git-panel-native`, bekannt); E2E 46 von 46, darunter Rückfrage, Tokens und Kern ohne Fenster.
