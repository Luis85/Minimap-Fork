# 14: Zwischen den Backlogs der Teams umschalten

**What to build:** Auf der Seite „Azure DevOps“ wechselt ein Umschalter zwischen dem ganzen Projekt und den Backlogs seiner Teams.

**Type:** task

**Blocked by:** 05

**Status:** needs-info

Plan: [Azure DevOps lesen](../specs/azure-devops-lesen.md) · ändert Entscheidung 5

**Anforderungen:** A7, A10, A13

## Abnahmekriterien

- [ ] Der Umschalter nennt „Alle Teams“ und jedes Team des Projekts; mit nur einem Team fehlt er.
  - Prüfung: standard · Kein, ein und mehrere Teams · manual
- [ ] Ein Team zeigt genau die offenen Work Items aus seinen Bereichen und seiner Backlog-Iteration, Unterbereiche nur, wenn das Team sie einschließt.
  - Prüfung: critical · Vergleich mit dem Backlog in Azure DevOps bei zwei Teams mit überlappenden Bereichen · manual
- [ ] Übergeordnete Work Items eines anderen Teams bleiben als Kontext sichtbar und sind als solche benannt.
  - Prüfung: standard · Epic bei Team A, Story bei Team B · manual
- [ ] Umschalten löst keinen Aufruf von az aus und ist per Tastatur bedienbar; die Wahl bleibt je Ordner auf diesem Rechner erhalten.
  - Prüfung: standard · Kein az-Aufruf beim Wechsel, Wahl nach Neustart · manual
- [ ] Suche, Filter nach Typ und Status und die Zahl der offenen Work Items gelten für das gewählte Team.
  - Prüfung: standard · Zahl je Team · manual
- [ ] Lassen sich die Teams nicht lesen oder wurde ein gewähltes Team gelöscht, bleibt „Alle Teams“ nutzbar, und der Grund steht als Wort da.
  - Prüfung: standard · Test je Fall · manual

## Comments

2026-12-25 · Vom Nutzer gefordert: mehrere Teams und Backlogs, mit einem Umschalter in der Backlog-Ansicht.

2026-12-25 · Am Testprojekt gelesen: `_apis/projects/<projekt>/teams` nennt die Teams, `<team>/_apis/work/teamsettings/teamfieldvalues` die Bereiche (`value`, `includeChildren`), `<team>/_apis/work/teamsettings` die Backlog-Iteration. Bereich und Iteration stehen schon in jeder Datei des Backlogs. Das Testprojekt hat bisher nur ein Team. Ein Projekt kann die Teams statt über den Bereich über ein eigenes Feld trennen (`field`); das ist noch zu klären.
