# 44: Dieselben Übergaben lokal und zwischen Factories verwenden

**What to build:** Beschreibe an einem Auftrag, wie die lokale Factory und die Main-Factory mit Subfactories Arbeit übergeben, die Verantwortung übernehmen, Fragen beantworten und Ergebnisse melden. In beiden Fällen muss der Mensch denselben Auftrag wiederfinden.

**Type:** task

**Status:** needs-triage

Plan: [Vom Konto bis zur laufenden Factory](../specs/work-backlog-factory-reise.md)

**Anforderungen:** A3, A8, A9, A12

Der [gemeinsame Entwurf](../specs/work-backlog-factory-uebergaben.md) beschreibt die vier Vorgänge und die [Gegenproben](../specs/work-backlog-factory-uebergaben.md#ein-nachweis-je-auftrag). Lokal kann eine Factory beide Rollen ausüben. Im Verbund nutzen externe Sessions das Kanalformat aus [25](https://github.com/Luis85/Minimap-Fork/blob/f92b88967545893d023bfe72b1b71bb2c5cffc1e/.scratch/delivery-system/issues/25-kanalformat-als-vertrag.md). Das Format und die fachliche Zuständigkeit sind getrennt zu prüfen.

Vorschlag mit Bezug auf [PR 43](https://github.com/Luis85/Minimap-Fork/blob/fe52c16a1bee00bd8a5d07f5892477077e4739f6/.scratch/remote-control/specs/factory-am-handy.md): Tickets ordnen, ein benanntes Paket gemeinsam übernehmen, den PR als Lieferung führen. Wer den gültigen Anspruch nachweist, verantwortet den ganzen Auftrag. Noch zu prüfen ist, wie die bestehende Reservierung mit der Übernahme über Git zusammenspielt.

## Abnahmekriterien

- [ ] Derselbe CSV-Auftrag durchläuft lokal und im Verbund dieselben vier Übergaben. Die lokalen Schritte funktionieren ohne Netz, die Main-Factory startet im Verbund keinen Worker.
  - Prüfung: review · Q17 vor der Vergabe, Q18 danach und die Meldung zu E1 in beiden Varianten vergleichen · manual
- [ ] Bei gleichzeitigem Zugriff, verlorener Bestätigung oder Neustart gibt es höchstens eine zuständige Factory. Ein Wechsel der Betriebsart gibt laufende Arbeit nicht frei.
  - Prüfung: critical · Zwei konkurrierende Übernahmen, ausbleibende Antwort, anschließend eine verspätete Meldung zur alten Vergabe · manual
- [ ] Eine Session ohne Minimap kann alle vier Schritte allein mit Git und dem Befehl des Delivery Systems ausführen.
  - Prüfung: critical · Durchlauf von Hand mit zwei Klonen
- [ ] Jede Frage nennt Arbeit, Empfehlung und was bis zur Antwort wartet. Dieselbe Antwort wirkt genau einmal.
  - Prüfung: critical · Test
- [ ] Jede Factory schreibt nur ihr eigenes Journal. Andere sehen die freigegebenen Verweise und nur Inhalte, für die sie Leserecht haben.
  - Prüfung: standard · Test
- [ ] Zugangsdaten, Kontonamen und private Pfade gelangen nicht in den Austausch.
  - Prüfung: critical · Test mit erkennbaren Platzhaltern
- [ ] Eine ältere Fassung des Vertrags wird erkannt und benannt, statt still falsch gelesen.
  - Prüfung: critical · Test

## Comments

- 2027-01-01 · Aus dem zweiten Auftrag des Nutzers angelegt.
- 2027-01-01 · [R5](../specs/work-backlog-factory-reise.md#entscheidungen) · Lokal und im Verbund sind dieselben vier Übergaben zu prüfen. Die Umsetzung bleibt offen.
