# agenten-zugriff/39: `catalog.list` und `catalog.describe`

Geprüft am 25. Dezember 2026: `ad0b51aed9faf163d9348bc4c0eeacf5fd1d8c94` (`pr-369/agenten-zugriff-39`), Umfang `git diff 32f5f53b8...ad0b51aed`. Zwei Prüfer, ein Gegenprüfer, sechs Meldungen, drei verschiedene Befunde bestätigt.

**Urteil: hält wegen KATALOG-1 (P1).** Kriterien 2 bis 5 sind erfüllt.

- **KATALOG-1 (P1).** `src/main/agent-api/gate.ts:245`: Ein Aufrufer ohne Stufe löst mit beiden Operationen eine Anfrage auf Zugriff aus. Nachgestellt mit echtem Tor und Register: Antwort `access-pending`, danach steht eine offene Anfrage für `view` im Register. Kriterium 1 und E184 verbieten das. Zwei Tests halten es als Soll fest (`serve-core.status.test.ts:137`, `face-parity.test.ts:169`); der neue Test „weder Liste noch Beschreibung …“ prüft nur Aufrufer mit Stufe.
  Vorschlag, ohne 43 baubar: ein Merkmal am Katalogeintrag, mit dem `reached` dort `peek` statt `check` fragt. Fehlt `peek`, antwortet das Tor `operation-failed` und fällt nicht auf `check` zurück. Tests: ohne Stufe und nach Ablauf `no-access` und keine Anfrage; wörtlich fest, dass nur diese zwei Operationen das Merkmal tragen. Als Probe an einer Kopie des Tors gefahren: `no-access`, keine Anfrage, mit `view` die normale Antwort.
- **KATALOG-2 (P2).** Die Restarbeit steht nur im Kommentar von 39. Kein Kriterium in 41 bis 45, 52 oder workflow-board/67 verlangt sie, und 43 fasst die Zugriffsprüfung nicht zusammen, wie der Kommentar annimmt. `pakete-m2.md:248` liest Kriterium 1 als „meint die Handler“; das ist zu berichtigen. Entfällt sonst mit KATALOG-1.
- **KATALOG-3 (P2).** `src/main/agent-api/catalog/handlers.ts:31, 53`: 16 Beschreibungen nennen MCP-Namen (`view_show`, `ecs_simulate`), die `catalog.describe` nicht kennt (`not-found`). Die Hilfe der CLI übersetzt sie schon (`descriptionOf`, `cli-face.ts:413`).

**Frage ohne Entscheidung:** Soll ein Aufrufer ganz ohne Stufe die Liste sehen? Kriterium 1 verlangt `view`, also bekommt er eine Absage ohne Anfrage. Das genügt dem Wortlaut von Ticket und E184 und hält das Paket nicht auf. Die Liste ohne Stufe zu zeigen wäre eine Änderung am Kriterium und braucht den Nutzer.

**Ohne Befund:** `not-found` ist für unbekannt, nur für eigene Läufe und Erweiterung aus dieselbe Antwort. Die Paritätstests sind nicht schwächer: Operationen mit `mcpTool` fragen weiter alle vier Zugänge, Aufrufe ohne Werkzeug stehen wörtlich in `tools-offered.test.ts`. Dass ein Minimap-Agent `catalog.list` lesen darf, trägt A22. `describe` wirft für keine der 35 Operationen; größte Antwort 36 KB bei 4 MiB Grenze.

Prüfer: 632 Unit-Tests und das Typenpaket grün. Nicht gefahren: check:fast, check:push, quality:change, E2E, Windows, macOS.
