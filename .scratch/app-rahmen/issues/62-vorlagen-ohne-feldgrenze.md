---
references:
  - .scratch/app-rahmen/specs/gespeicherte-anordnungen.md
  - .scratch/app-rahmen/issues/58-feste-workspace-plaetze.md
---

# 62: Vorlagen ohne Feldgrenze (fester Modus entfällt)

**What to build:** Eine angewandte Anordnungsvorlage oder gespeicherte Ansicht hat keine Grenze für die Zahl der Felder mehr. Bisher öffnete sie im festen Modus („Fest“): Teilen, Rand-Drops und Verschieben waren gesperrt, und wer bei vollen Plätzen etwas öffnete, bekam den Dialog „Workspace ist voll“. Das war schlechte UX; die Vorlage soll nur eine Anordnung sein, mit der man arbeitet.

**Type:** task

**Status:** ready-for-agent

## Entscheidungen (Nutzer, 2026-12-12)

- Den festen Modus gibt es nicht mehr, auch nicht in Vorlagen. Eine Vorlage ist eine Anordnung, die man verwendet, ohne Feldgrenze.
- Eine angewandte Vorlage und eine benannte Ansicht behalten dauerhafte Plätze (`durable`): Verschwindet ein Inhalt, bleibt sein Platz frei stehen.
- Öffnen füllt in einer solchen Anordnung zuerst einen freien Platz, sonst entsteht wie überall ein neues Feld, ohne Rückfrage.
- „Mit aktuellen Inhalten übernehmen“ geht auch, wenn die Vorlage weniger Plätze hat: Die übrigen Inhalte kommen als weitere Felder an den rechten Rand.
- Gespeicherte Daten mit `fixed: true` (`layouts.json`, Vorlagen, Entwürfe) bleiben lesbar und gelten als `durable`. Geschrieben wird nur noch `durable`.

## Acceptance criteria

- [ ] In einer angewandten Vorlage sind Teilen, Randzonen beim Ziehen, „Feld verschieben“ und das × wie in jeder Anordnung verfügbar.
- [ ] Bei vollen Plätzen öffnet „Neues Terminal“, „Neue Session“, eine Datei oder eine Session ein neues Feld, ohne Dialog; den Dialog „Workspace ist voll“ gibt es nicht mehr.
- [ ] Mit einem freien Platz füllt Öffnen diesen Platz, statt zu teilen.
- [ ] „Mit aktuellen Inhalten übernehmen“ in eine kleinere Vorlage behält alle Inhalte; die Meldung „nur N Plätze“ und „Andere Vorlage wählen …“ entfallen.
- [ ] Die Bezeichnung „· Fest“ in Statusleiste und Umschalter entfällt.
- [ ] Ein gespeicherter Stand mit `fixed: true` lädt weiter und hat dauerhafte Plätze (Unit-Test des Vertrags).
- [ ] Unit-Tests: `workspace-presets.test.ts`, `workspace-plan.test.ts`, angepasste Tests von Umschalter, Bibliothek, Feldmenü; E2E `31-workspace-ansichten` angepasst.

## Comments

- 2026-12-12, Umsetzung im Zweig `worktree-remove-fixed-layouts`. Geprüft: `npm run typecheck`, `oxlint`, ESLint auf allen geänderten Dateien, `npm run format:check`, `npm run quality:change` (keine neue Meldung; Diff-Hinweis „weakened-tests“ in `context-menu.test.ts` ist der entfernte Fall „feste Plätze“). Unit-Tests (`node`, `dom`, `ssr`): dieselben Fehlschläge wie auf `main` (161, in dieser Umgebung schon vorher rot, etwa `FontFace is not defined`, Menüs ohne Popover), keine neuen. Der neue Fall in `PaneMenu.test.ts` scheitert hier wie seine Nachbarn auf `main` am nicht gezeichneten Menü und ist darum nicht wirklich geprüft.
- **Nicht gelaufen:** `npm run check` (Abdeckung, Budget, Build) und das E2E `31-workspace-ansichten`; der Rechner hatte nur rund 2 GB frei, beide brauchen etwa 4 GB. Deshalb sind die Kriterien noch nicht abgehakt und das Ticket bleibt in seiner Spalte.
- Entfernt: `fixed-layout.ts`, `use-fixed-placement.ts`, `WorkspaceCapacityDialog.vue`, der Feldmenüpunkt „Als freie Anordnung weiterarbeiten“, „Platz leeren“, die Platzreservierung neuer Sessions (`SessionPlacement`), die Auswahl nur Session oder nur Terminal im leeren Platz und die zugehörigen Texte.
