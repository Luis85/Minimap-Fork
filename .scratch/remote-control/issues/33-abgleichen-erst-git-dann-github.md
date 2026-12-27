---
stage: verify
resolved_from: ready-for-agent
---

# 33: Abgleichen: erst Git, dann GitHub

**What to build:** „Abgleichen“ holt zuerst vom Git-Server und dann von GitHub, falls es erreichbar ist; dasselbe geschieht von selbst, solange das Backlog offen ist.

**Type:** task

**Blocked by:** 32

**Status:** resolved

Plan: [Von der Idee zum Backlog](../specs/idee-bis-pr.md) · Entscheidungen 25, 28, 29

**Anforderungen:** A6

## Abnahmekriterien

- [x] Nach „Abgleichen“ steht ein Pull Request, den ein anderer Rechner gepusht hat, im Backlog, auch ohne GitHub.
  - Prüfung: standard · Test mit echtem Git · studio
- [x] Scheitert Git oder GitHub, steht der Grund da, und der Stand des anderen gilt.
  - Prüfung: standard · Unit- und Komponententest · studio
- [x] Der Knopf steht auch in Projekten ohne GitHub.
  - Prüfung: standard · Komponententest · studio
- [x] Das Holen ändert nur `refs/remotes/origin`, fragt nie nach Zugangsdaten und läuft höchstens alle 25 Sekunden, auf Knopfdruck sofort und nie zweimal zugleich.
  - Prüfung: critical · Unit-Test und Test mit echtem Git · studio

## Comments

- Gebaut in PR #372.
- Beleg: „Entwurf grün“ für `7296677a7` ([Lauf 51766594171](https://github.com/MichaelKayos/Minimap/actions/runs/51766594171)), mit den betroffenen Unit- und E2E-Tests. `quality:change` lief nicht; Komplexität und CRAP misst erst der volle Lauf.
- 27.12.2026, Projektleitung: Mit Zusage des Nutzers geschlossen, zusammen mit 36 weiteren. Grundlage: alle Kriterien abgehakt, kein Vermerk über Offenes im Verlauf; nicht einzeln neu am Code geprüft.
