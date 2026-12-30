---
stage: verify
---

# 11: Agenten bitten um eine Freigabe

**What to build:** Ein Agent, dem ein Start mit `denied` verweigert wird, kann den Nutzer um die Freigabe genau dieser Fassung bitten.

Plan: [Lokale Checks](../spec.md)

**Type:** task

**Status:** ready-for-agent

## Hinweise

- Gilt für alle Workflows. Für Autopiloten gibt es das schon als Vorschlag (`autopilots.propose`); Vorbild und möglichst derselbe Weg in die Inbox.
- Erteilen bleibt `workflows.grant`, nur für den Menschen (Zielarchitektur A23, E51).

## Abnahmekriterien

- [x] Die Bitte nennt Workflow, Fassung, verlangte Rechte und Grund und erscheint in der Inbox, auch am Handy.
  - Prüfung: standard · Unit- und Komponententest · manual
  - Beleg: test · tests/unit/main/checks/grant-requests.test.ts, tests/unit/renderer/src/components/workflows/grants/GrantRequests.test.ts, tests/unit/renderer/src/phone/Grants.test.ts
- [x] Sie erteilt nichts. Der Nutzer sieht vor dem Klick dieselben Rechte wie im Startdialog.
  - Prüfung: critical · Unit-Test · manual
  - Beleg: test · tests/unit/main/checks/grant-requests.test.ts „erteilt nichts und zeigt dem Menschen Grund, Rechte und die Dateien hinter der Fassung“; GrantRequests.test.ts, Grants.test.ts, tests/unit/main/remote-control/grants.test.ts
- [x] Ändert sich die Fassung, verfällt die Bitte. Dieselbe Bitte steht nicht zweimal da, und je Agent gibt es eine Obergrenze.
  - Prüfung: standard · Unit-Test · manual
  - Beleg: test · tests/unit/main/checks/grant-requests.test.ts
- [x] Der Agent erfährt, ob der Nutzer erteilt oder abgelehnt hat.
  - Prüfung: standard · Aufruf über MCP · manual
  - Beleg: test · tests/unit/main/app/serve-core.checks.test.ts „ein Agent bedient Checks über MCP wie über die CLI“ (Bitte und Stand über MCP), tests/unit/main/checks/grant-requests.test.ts (erteilt und abgelehnt)

## Comments

- 2026-12-29 · Aus der Vorgabe des Nutzers geschnitten, dass Agenten Workflows und Checks vollständig bedienen und beide in die Zielarchitektur passen.
- 2026-12-29 · Der Nutzer entschied: Freigeben geht auch am Handy, mit derselben Ansicht von Rechten und Änderungen und einer zusätzlichen Bestätigung.
- 2026-12-29 · Gebaut. Am Handy braucht es das Recht „Freigaben und Terminaleingaben“; fehlt dort Inhalt, geht es nur am Rechner. Keine Benachrichtigung aufs Handy. Von Hand noch nicht geprüft.
- 2026-12-29 · Der ganze Weg läuft als E2E-Test in der App mit offenen Sessions im Ordner: Bitte über MCP, Freigabe am Rechner, geändertes Skript, Freigabe am gekoppelten Handy (`tests/e2e/jobs/18-vom-handy-weiterarbeiten/check-vom-handy-freigeben.e2e.mjs`).
