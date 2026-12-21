---
stage: build
---

# 24: GitHub hinter einem gemeinsamen Client isolieren

**What to build:** Der Hauptprozess stellt den GitHub-Zugang für persönliche Arbeitsstände, native Sessions und Pull Requests bereit.

**Type:** task

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Ein GitHubClient stellt typisierte Operationen für Login, Lesen, Veröffentlichen und Zusammenarbeit bereit.
- [ ] Nur der CLI-Adapter startet gh. Lokale Git-Prüfungen bleiben im Git-Adapter.
- [ ] Tests prüfen die Grenze und den Betrieb ohne verfügbaren Login.

## Comments

Grundlage sind die [Entscheidungen zum Inkrement](../specs/inkrement-planen.md).
