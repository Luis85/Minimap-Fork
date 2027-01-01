# 44: Übergaben zwischen Factories festlegen

**What to build:** Ein kurzer Vertrag beschreibt, was Main-Factory und Subfactory austauschen: Übergabe, Anspruch, Frage mit Antwort und Meldung. Dazu kommt das eigene Journal je Factory.

**Type:** task

**Status:** ready-for-human

Plan: [Vom Konto bis zur laufenden Factory](../specs/work-backlog-factory-reise.md)

**Anforderungen:** A3, A8, A9

Baut auf dem Kanalformat aus [25](25-kanalformat-als-vertrag.md) auf und erfindet kein zweites. Der Ablauf im Entwurf [docs/factory-ablauf.md](https://github.com/Luis85/Minimap-Fork/pull/43) ist die Vorlage: Dort belegt ein Push auf `ticket/<bereich>-<nn>` die Arbeit, und die Auftragsliste ist der Stapel.

Der Stapel besteht aus Tickets. Ein Paket ist eine Gruppe von Tickets für eine Factory und nennt den Pull Request mit seinen Unterlagen.

## Abnahmekriterien

- [x] Eine Session ohne Minimap kann alle vier Schritte allein mit Git und dem Befehl des Delivery Systems ausführen.
  - Prüfung: critical · Durchlauf von Hand mit zwei Klonen
  - Beleg: test · `tests/unit/scripts/session-channel-factories.platform.test.ts`, „geht von der Übergabe bis zur Meldung“ und „bekommt genau eine von zwei Factories“, echtes Git mit je einem Klon · 56abca7e22
- [x] Jede Frage nennt Arbeit, Empfehlung und was bis zur Antwort wartet. Dieselbe Antwort wirkt genau einmal.
  - Prüfung: critical · Test
  - Beleg: test · `tests/unit/scripts/session-channel-factories.platform.test.ts`, „nennt Arbeit, Empfehlung und was wartet“ und „jede Antwort kommt einmal an“ · 56abca7e22
- [x] Das Journal einer Factory ist für die anderen lesbar und wird nur von ihr geschrieben.
  - Prüfung: standard · Test
  - Beleg: test · `tests/unit/scripts/session-channel-factories.platform.test.ts`, „schreibt nur die eigene Factory, lesen können es alle“ · 56abca7e22
- [x] Zugangsdaten und private Pfade lehnt der Befehl ab. Kontonamen verbietet die Anleitung.
  - Prüfung: critical · Test mit erkennbaren Platzhaltern
  - Beleg: test · `tests/unit/scripts/session-channel-factories.platform.test.ts`, „behandelt … richtig“ · cff2160351
- [x] Eine ältere Fassung des Vertrags wird erkannt und benannt, statt still falsch gelesen.
  - Prüfung: critical · Test
  - Beleg: test · Die Übergaben nutzen das Format des Kanals und seine Nummer, `tests/unit/scripts/session-channel-format.platform.test.ts`, „unbekannt“ · 56abca7e22

## Comments

- 2027-01-01 · Aus dem zweiten Auftrag des Nutzers angelegt.
- 2027-01-01 · Geordnet werden Tickets, nicht Pull Requests: Empfehlung des Architekten, gemeldet von der Inbox. Mein Vorschlag war umgekehrt; er hätte neben der Ticketfolge (workflow-board/101) eine zweite Reihenfolge geschaffen.
- Zum Kriterium zu privaten Angaben: Zugangsdaten, E-Mail-Adressen und Pfade lehnt der Befehl ab, auch unter Linux (neu, mit Test). Namen von Konten erkennt er nicht; das steht als Regel in der Anleitung. Das genügt, hat der Nutzer am 01.01.2027 in der Orchestrator-Session angenommen (vom Orchestrator gemeldet).
- Gibt jemand eine zweite, andere Antwort, gilt nach der Anleitung die erste. Der Befehl verhindert die zweite nicht.
- Der Ablauf ist mit drei Klonen auf einem Rechner belegt, nicht mit echten Sessions in zwei Cloud-Konten (Ticket 45).
