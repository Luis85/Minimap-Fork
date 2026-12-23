---
stage: build
---

# 03: Sandbox-Projekt erkennbar anzeigen

**What to build:** Eine Sandbox trägt überall, wo ein Ordner genannt wird, den Chip „Sandbox“ und wird nie mit einem echten Projekt verwechselt.

Plan: [Entscheidungen](../specs/sandbox-projekt.md) 9, 14; [ADR 0048](../../../docs/adr/0048-sandbox-projekte-im-eigenen-ordner.md).

**Type:** task

**Blocked by:** 02

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Karte in „Zuletzt geöffnet“ mit dem Chip „Sandbox“ in der Zeile der Angaben, dazu „Unverändert“ oder „n Änderungen“; Form wie im Clickdummy, aus `RecentCard.vue` heraus, ohne Erklärsatz
  - Prüfung: standard · Komponententest der Karte; Screenshot mit `npm run live` wie Clickdummy-Zustand `start` · studio
- [ ] Chip „Sandbox“ neben dem Namen im Ordnerumschalter und in der Statusleiste
  - Prüfung: standard · Komponententests; Screenshot bei 700 px Breite ohne Umbruch des Namens · studio
- [ ] Der Eintrag in `environments.json` trägt, dass er eine Sandbox ist (Schema erweitert, alte Einträge bleiben gültig); verschwindet mit dem Löschen der Sandbox
  - Prüfung: standard · Unit-Test des Schemas mit altem und neuem Eintrag · manual
- [ ] „Änderungen“ nach Entscheidung 9: Commit nach dem ersten, nicht committete Änderung oder Worktree; Sessions zählen nicht
  - Prüfung: standard · Unit-Test über einen Git-Fake für jeden der drei Fälle · manual

## Comments

- 2026-12-20: Übergabe an den Autopilot.
- 2026-12-22: Gebaut in Welle 2 (2dd263f58 bis c439ddc8d), Prüfung am Ende. Offen bis dahin: Ansicht bei 700 px und Vergleich mit dem Clickdummy; der Eintrag verschwindet mit dem Löschen aus 04.
