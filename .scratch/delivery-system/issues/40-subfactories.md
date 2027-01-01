# 40: Eine Subfactory verbinden

**What to build:** Eine Factory in einem anderen Konto meldet sich bei der Main-Factory an, nimmt Arbeit vom Stapel und ist ab dann dafür verantwortlich.

**Type:** task

**Blocked by:** 29, 37, 44

**Status:** needs-triage

Plan: [Vom Konto bis zur laufenden Factory](../specs/work-backlog-factory-reise.md)

**Anforderungen:** A3, A4, A8

Minimap startet die Cloud-Session nicht. Es zeigt den fertigen Startprompt und wartet auf die Anmeldung, wie in [Ticket 15](15-workflow-factory-einrichten.md) für Rollen vorgesehen. Eine lokale Factory nutzt denselben Weg.

Eine Ebene reicht: Subfactories haben hier keine eigenen Subfactories, die Minimap kennen müsste.

## Abnahmekriterien

- [ ] Greifen zwei Subfactories zugleich nach derselben Arbeit, bekommt sie genau eine. Die andere nimmt die nächste.
  - Prüfung: critical · Test gegen echtes Git mit zwei Klonen
- [ ] Jedes Ticket in Arbeit nennt genau eine verantwortliche Factory.
  - Prüfung: critical · Test
- [ ] Nichts verlangt von einer Subfactory, Worker, Modelle oder innere Schritte offenzulegen.
  - Prüfung: standard · Durchsicht des Formats
- [ ] Meldet sich eine Subfactory nicht mehr, ist das mit Zeitpunkt zu sehen. Ihre Arbeit wird erst frei, wenn der Nutzer oder eine vereinbarte Frist sie freigibt. Eine späte Lieferung geht nicht verloren.
  - Prüfung: critical · Test mit verstummter Factory
- [ ] Eine Anmeldung oder Nachricht von außen gilt nie als Freigabe und startet auf dem Tablet nichts.
  - Prüfung: critical · Test

## Comments

- 2027-01-01 · Aus dem Auftrag des Nutzers angelegt.
- 2027-01-01 · Vom späteren Entwurf zum Kern des Ziels geworden, zweiter Auftrag.
