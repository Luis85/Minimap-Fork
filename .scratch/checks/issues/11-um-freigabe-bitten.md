# 11: Agenten bitten um eine Freigabe

**What to build:** Ein Agent, dem ein Start mit `denied` verweigert wird, kann den Nutzer um die Freigabe genau dieser Fassung bitten.

Plan: [Lokale Checks](../spec.md)

**Type:** task

**Status:** needs-triage

## Hinweise

- Gilt für alle Workflows. Für Autopiloten gibt es das schon als Vorschlag (`autopilots.propose`); Vorbild und möglichst derselbe Weg in die Inbox.
- Wartet auf die Entscheidung V8. Erteilen bleibt `workflows.grant`, nur für den Menschen (Zielarchitektur A23, E51).

## Abnahmekriterien

- [ ] Die Bitte nennt Workflow, Fassung, verlangte Rechte und Grund und erscheint in der Inbox, auch am Handy.
  - Prüfung: standard · Unit- und Komponententest · manual
- [ ] Sie erteilt nichts. Der Nutzer sieht vor dem Klick dieselben Rechte wie im Startdialog.
  - Prüfung: critical · Unit-Test · manual
- [ ] Ändert sich die Fassung, verfällt die Bitte. Dieselbe Bitte steht nicht zweimal da, und je Agent gibt es eine Obergrenze.
  - Prüfung: standard · Unit-Test · manual
- [ ] Der Agent erfährt, ob der Nutzer erteilt oder abgelehnt hat.
  - Prüfung: standard · Aufruf über MCP · manual

## Comments

- 2026-12-29 · Aus der Vorgabe des Nutzers geschnitten, dass Agenten Workflows und Checks vollständig bedienen und beide in die Zielarchitektur passen.
