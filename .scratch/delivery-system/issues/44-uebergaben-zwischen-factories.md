# 44: Übergaben zwischen Factories festlegen

**What to build:** Ein kurzer Vertrag beschreibt, was Main-Factory und Subfactory austauschen: Übergabe, Anspruch, Frage mit Antwort und Meldung. Dazu kommt das eigene Journal je Factory.

**Type:** task

**Status:** needs-triage

Plan: [Vom Konto bis zur laufenden Factory](../specs/work-backlog-factory-reise.md)

**Anforderungen:** A3, A8, A9

Baut auf dem Kanalformat aus [25](25-kanalformat-als-vertrag.md) auf und erfindet kein zweites. Der Ablauf im Entwurf [docs/factory-ablauf.md](https://github.com/Luis85/Minimap-Fork/pull/43) ist die Vorlage: Dort belegt ein Push auf `ticket/<bereich>-<nn>` die Arbeit, und die Auftragsliste ist der Stapel.

Zu klären ist, ob der Stapel aus Pull Requests oder aus Tickets besteht. Vorschlag: Übergeben und geordnet wird der Pull Request, die Tickets darin teilt sich die Subfactory selbst ein.

## Abnahmekriterien

- [ ] Eine Session ohne Minimap kann alle vier Schritte allein mit Git und dem Befehl des Delivery Systems ausführen.
  - Prüfung: critical · Durchlauf von Hand mit zwei Klonen
- [ ] Jede Frage nennt Arbeit, Empfehlung und was bis zur Antwort wartet. Dieselbe Antwort wirkt genau einmal.
  - Prüfung: critical · Test
- [ ] Das Journal einer Factory ist für die anderen lesbar und wird nur von ihr geschrieben.
  - Prüfung: standard · Test
- [ ] Zugangsdaten, Kontonamen und private Pfade gelangen nicht in den Austausch.
  - Prüfung: critical · Test mit erkennbaren Platzhaltern
- [ ] Eine ältere Fassung des Vertrags wird erkannt und benannt, statt still falsch gelesen.
  - Prüfung: critical · Test

## Comments

- 2027-01-01 · Aus dem zweiten Auftrag des Nutzers angelegt.
