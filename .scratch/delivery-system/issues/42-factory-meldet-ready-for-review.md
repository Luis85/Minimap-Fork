# 42: Die Factory meldet: bereit zur Review

**What to build:** Sind alle Tickets eines übergebenen Pull Requests gebaut und geprüft, meldet sich die Factory einmal beim Nutzer und führt den PR bis zur Abnahme. Gemergt wird in der Main-Factory.

**Type:** task

**Blocked by:** 28, 44

**Status:** needs-triage

Plan: [Vom Konto bis zur laufenden Factory](../specs/work-backlog-factory-reise.md)

**Anforderungen:** A6, A9

Die Meldung kommt von der Subfactory, die den PR verantwortet, über den Vertrag aus [44](44-uebergaben-zwischen-factories.md). Der Entwurf aus Ticket 36 endet bei der lokalen Abnahme eines einzelnen Tickets. Hier geht es um den ganzen PR und den Weg danach. Ob das Team selbst mergt, regelt [19](19-mergen-und-schliessen-durch-das-team.md).

## Abnahmekriterien

- [ ] Die Meldung kommt genau einmal, wenn das letzte Ticket geprüft ist, und führt direkt zum PR. Ein Neustart wiederholt sie nicht.
  - Prüfung: critical · Test
- [ ] Sie nennt in wenigen Sätzen, was gebaut wurde, was belegt ist, was offen ist und wie man es in höchstens fünf Minuten ausprobiert.
  - Prüfung: review · Nutzer prüft einen echten PR damit · manual
- [ ] Feedback aus der Review geht als Nacharbeit an denselben PR zurück. Danach meldet sich die Factory erneut.
  - Prüfung: critical · Test
- [ ] Ohne Abnahme und grüne Prüfungen zum selben Stand gibt es keinen Merge.
  - Prüfung: critical · Test mit veraltetem Prüfurteil
- [ ] Nach dem Merge stimmen Spalte und Status aller Tickets des PRs.
  - Prüfung: standard · Test

## Comments

- 2027-01-01 · Aus dem Auftrag des Nutzers angelegt.
- 2027-01-01 · R3 ist entschieden: Die Main-Factory mergt mit dem Ja des Nutzers.
