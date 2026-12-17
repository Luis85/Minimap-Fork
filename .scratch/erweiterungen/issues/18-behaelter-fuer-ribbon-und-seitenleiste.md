---
stage: build
---
# 18: Behälter für Ribbon, Seitenleiste und Dienste für den Kern

**What to build:** Die letzten Behälter, die die Inbox braucht, bevor Ticket 08 sie herausnehmbar macht: Ribbon-Bereiche mit Zählern, Listen der Seitenleiste und ein Beitrag, über den der Kern einen Dienst einer Erweiterung optional nutzt (Workflow-Zustellung über `inboxWriter`). Abgespalten aus Ticket 05 (Kriterien 3–5 dort teilweise).

**Type:** task

**Blocked by:** 05

**Status:** ready-for-agent

Plan: [spec.md](../spec.md), [Architektur](../specs/architektur.md) §3, Kommentar in [05](05-routen-und-zusammenbau-je-erweiterung.md) („Anleitung für 08“).

## Entscheidungen

1. Ribbon-Bereiche stehen in den Daten (`ribbonAreas: { <bereich>: { overview, page, before, icon } }`); Seitenleisten-Liste und Zähler im Renderer-Teil (`sidebarLists`, `ribbonCount`). Gespeicherte `sidebarTabs` bleiben gültig.
2. Der Kern nutzt einen Dienst einer Erweiterung nur über einen Beitrag in `MainContributions` (z. B. `agentDelivery`), nie über einen Import. Fehlt die Erweiterung, ist der Beitrag leer und der Kern verhält sich wie ohne sie (Orchestrator, 2026-12-17).

## Abnahmekriterien

- [ ] Ribbon-Bereiche, ihre Reihenfolge, Übersicht, Seite, Kürzel (`go-<bereich>`, `AREA_STEPS`) und Zähler (`attentionTotal`) kommen für Erweiterungen aus der Liste; Reihenfolge und Verhalten der App bleiben, bestehende Tests ohne geänderte Erwartung grün.
- [ ] Listen der Seitenleiste (Panel, `focusers`, Überschrift) kommen für Erweiterungen aus dem Renderer-Teil.
- [ ] Gespeicherte Bereiche (`STORED_RIBBON_AREAS`/`sidebarTabs`) eines entfernten Bereichs fallen beim Lesen still auf die Vorgabe zurück (Valibot, kein Fehler).
- [ ] Der Kern nutzt die Workflow-Zustellung über einen Beitrag; ohne Beitrag läuft der Workflow wie ohne Inbox. Test mit und ohne Beitrag.
- [ ] Eine Probe-Erweiterung (nur in Tests) mit Ribbon-Bereich, Liste, Zähler und Zustellungs-Beitrag kommt an und lässt sich ohne fremde Datei unter `src/` entfernen.
- [ ] Rezept `docs/howto/neue-kern-erweiterung.md` und `docs/architecture.md` nennen die neuen Behälter.

## Comments

2026-12-17 (Orchestrator): Neu angelegt im Lauf PR #49 aus dem Bericht zu Ticket 05; betroffene Dateien laut Schreiber: `frame/ribbon.ts` (`RIBBON_AREAS`, `STORED_RIBBON_AREAS`, `WITH_OVERVIEW`, `PAGE_AREAS`), `frame/go-commands.ts`, `ribbon-entries.ts`, `ribbon-counts.ts`, `use-ribbon-counts`, `SidePanel.vue`, `SidebarHeading`, `OverviewArea` in `use-sidebar-actions`, `src/main/app/workflow-actors.ts`.

2026-12-17 (Orchestrator): gebaut in Welle 6 (Lauf PR #49), Prüfung am Ende. Commits 22e94723d, 8a4c94e87, 1c0cd61d5, 39d1ac267, 35a4a6ffe, c06e48191, 817462a78. check:fast: Vitest 9532 grün; tsc, vue-tsc, oxlint einzeln grün; Lint-Tests gezielt 84; quality:change und fallow-Grenzen ohne Befund; Probe „Entfernen“ typgeprüft (fand einen echten Fehler in `go()`, behoben). Abweichungen: Daten zusätzlich `title(m)` und `focus?`; `overview: true` verlangt `page`; `sidebarLists` optional; Kopfzeilen von Erweiterungs-Bereichen noch ohne Aktionen. Zustellung: `agentDelivery` in `MainContributions`, ohne Beitrag `reject`.
