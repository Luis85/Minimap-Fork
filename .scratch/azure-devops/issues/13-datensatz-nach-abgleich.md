# 13: Datensatz eines Azure-PRs nach einem Abgleich nachtragen

**What to build:** Sieht der Abgleich zuerst, dass ein gekoppelter Azure-PR gemergt ist, steht das danach auch in seinem Datensatz.

**Type:** task

**Blocked by:** 11

**Status:** ready-for-agent

Plan: [Azure DevOps lesen](../specs/azure-devops-lesen.md) · [ADR 0058](../../../docs/adr/0058-pull-requests-ueber-eine-plattform.md)

Der Abgleich der App schreibt für keine Plattform Datensätze, nur das Profil. Bei GitHub trägt der Skill `sync-prs` sie nach; Azure DevOps kennt er nicht. Nach „Merge beim Dienst noch nicht abgeschlossen“ und einem Abgleich zeigt Minimap den PR als gemergt, im Datensatz fehlt aber `merged_at`, und kein weiterer Klick trägt es nach.

Entschieden (Nutzer, 25.12.2026, Entscheidung 42): Der Abgleich der App schreibt den Datensatz.

## Abnahmekriterien

- [ ] Nach einem Abgleich, der den Merge zuerst sieht, stehen Zustand und Zeit des Merges im Datensatz.
  - Prüfung: standard · Test mit Merge außerhalb von Minimap · manual

## Comments

2026-12-25 · Befund aus der Prüfung von Ticket 11.
