# 42: Die Factory meldet: bereit zur Review

**What to build:** Sind die Tickets eines Auftrags gebaut und geprüft, meldet sich die Factory einmal beim Nutzer und führt den PR über Review und Abnahme bis zum Merge.

**Type:** task

**Blocked by:** 28, 44

**Status:** needs-triage

Plan: [Vom Konto bis zur laufenden Factory](../specs/work-backlog-factory-reise.md)

**Anforderungen:** A6, A9, A12

Die Meldung kommt von der ausführenden Factory nach [44](44-uebergaben-zwischen-factories.md). Sie ist lokal für ihren eigenen Auftrag oder im Verbund für die übernommene Arbeit zuständig. Der Mensch erhält das Ergebnis und das unabhängige Urteil zur selben Lieferung. Ob das Team selbst mergt, regelt [19](https://github.com/Luis85/Minimap-Fork/blob/f92b88967545893d023bfe72b1b71bb2c5cffc1e/.scratch/delivery-system/issues/19-mergen-und-schliessen-durch-das-team.md).

**Zu entscheiden:** R3.

## Abnahmekriterien

- [ ] Die Meldung kommt genau einmal pro geprüftem Stand, wenn für alle zugehörigen Tickets die Belege vorliegen. Sie führt zum lokalen Draft und gegebenenfalls zum veröffentlichten PR. Ein Neustart wiederholt sie nicht.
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
