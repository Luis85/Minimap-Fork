# agenten-zugriff/45: Journal der Erteilungen

Geprüft: `e813b4d1c65e1418f6b7df95d0560be8ae730725`, Basis `pr-369/stand-m3` `8a920244bab1430f310d73145651e2c0a70dd9b0`.

**Stand:** noch kein Urteil, die vollen Läufe (Typen, Regeltests, Qualität, Unit, E2E) stehen aus. Code gelesen, dazu eine unabhängige Gegenprüfung mit Proben. Kein P0, kein P1.

## Befunde

- **M2-81 (P2), `src/main/agent-api/grant-journal.ts`, `start`:** `waiting` hängt an `marks`. Sind die Einstellungen beim ersten und auch beim zweiten Start unlesbar, sind die Marken beim zweiten leer. `stored()` schreibt dann kein zweites `began`, und der nächste Start hält das Journal noch für wartend. Eine von Hand eingetragene Stufe heißt dann einmal `before-journal` statt `outside` und steht nicht hervor. Gefahren: mit einem unlesbaren Start `outside`, mit zweien `before-journal`. Behebung: `waiting` daraus ableiten, ob das letzte `began` noch `unread` trägt.
- **M2-82 (P2), `src/main/agent-api/access-register.ts`, `recordGrant`:** Eine Senkung wirkt ohne Zeile, auch wenn ihre Frist länger ist. Läuft „Sehen“ für 15 Minuten und erteilt der Nutzer „Ansicht“ (immer bis zum Ende des Kerns), während das Journal nicht schreibbar ist, gilt „Ansicht“ über die 15 Minuten hinaus, und die Karte meldet Erfolg. Gefahren: `grant` antwortet `ok`, `check('view')` ist 24 Stunden später noch `ok`. Behebung: Endet die neue Frist später als die laufende, wie eine Erteilung behandeln.

## In Ordnung

- Zufallslauf über Einstellungen, Register und Journal (400 Runden, wechselnd scheiternde Dateien, zwei Schreibweisen, Neustarts): Keine gespeicherte Stufe stieg ohne Zeile, und ein Start ohne Änderung schrieb nichts.
- `access.journal` antwortet nur dem Fenster; die Dateien liegen samt gedrehten in der Sperre des Datenordners (65).
- Ein Ende wirkt auch, wenn Journal oder Einstellungen nicht schreibbar sind. Lese- und Schreibfehler werden als Grund zurückgegeben, nicht geworfen.
- Geänderte Erwartungen (`define-operation`, `face-parity`, `tools-offered`) nehmen die neue Operation auf und sind nicht schwächer.

## Offen

- Platz, Form und Worte des Abschnitts *Journal* nimmt der Nutzer ab.
- Nicht gemessen: die Dauer von Start und Seitenabruf bei sehr vielen gedrehten Dateien.
