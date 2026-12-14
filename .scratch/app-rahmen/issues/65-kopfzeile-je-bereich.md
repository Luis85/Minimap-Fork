---
references:
  - .scratch/app-rahmen/specs/seitenleiste.md
  - .scratch/app-rahmen/prototype/seitenleiste/README.md
---

# 65: Kopfzeile je Bereich mit Weg zur Übersicht

**What to build:** Jeder Bereich hat oben in der Seitenleiste eine Kopfzeile mit seinem Namen und höchstens seinen Aktionen, bündig 16 px vom Rand mit dem Inhalt darunter. Bei Bereichen mit Übersichtsseite ist der Name ein leiser Knopf zur Übersicht, mit `aria-current` und, bei offenem Eintrag, dem Pfeil zurück davor.

**Type:** task

**Blocked by:** 64

**Status:** ready-for-agent

## Ausgangslage

Plan: [`specs/seitenleiste.md`](../specs/seitenleiste.md), Entscheidungen 6 und 12; Clickdummy D: `AREA_ACTIONS`, `headingD`, `showsOverview`, `showsDetail` in [`clickdummy.html`](../prototype/seitenleiste/clickdummy.html), README „Entscheidungen“ 13 und 14. Stand nach 64:

- Aktionen stehen heute an verschiedenen Stellen: „Alle zuklappen“ im Explorer neben „Datei suchen“ (Slot `beside-search` in `FileExplorer.vue` über `ExplorerSearchHeader.vue`), bei Sessions am Ende der Zeile „Inbox“ (in 64 mit `SidebarViews.vue` entfallen); das Plus für Workspace (Umschalter, `stores/workspace-switcher.ts`), „Neue Session mit Optionen …“, „Neues Feature …“ und „Neuer Workflow“ hingen an den Zeilen von `SidebarViews.vue` (`use-sidebar-actions.ts`).
- `components/studio/StudioPanel.vue` hat eine eigene Kopfzeile (`h2` „Studio“ und Plus mit Menü), `components/sessions/WorktreeList.vue` eine Zeile „n Worktrees“ ohne Aktion.
- Das Muster für den Rückweg ist `.back-link` (`styles/buttons.css`, `styles/pages.css`, `FeatureEpicHeader.vue`): Pfeil und Name des Ziels.
- Was der Hauptbereich zeigt: `stores/view.ts` (`page`, `view.kind`, `workflowView`); eine offene Session steht in einem Feld oder im Vollbild, ein Feature im Board, ein Lauf unter `workflows` mit `run`.

## Was gebaut wird

1. **Kopfzeile** als eine Komponente für alle Bereiche (etwa `components/frame/SidebarHeading.vue`): `h2` mit dem Namen, rechts die Aktionen als `icon-button square`. Name und Inhalt beginnen bei 16 px (Entscheidung 6); die Bäume und Listen der Bereiche rücken dafür auf diese Linie.
2. **Aktionen je Bereich** (Clickdummy `AREA_ACTIONS`):
   - Workspace: Plus (Umschalter der Workspaces)
   - Sessions: Plus („Neue Session mit Optionen …“), Platz für Filtern (kommt mit 71), Alle zuklappen
   - Feature Backlog: Plus („Neues Feature …“)
   - Inbox: keine
   - Workflows: Plus („Neuer Workflow“)
   - Dateien: Alle zuklappen (zieht aus dem Suchfeld des Explorers hierher)
   - Worktrees: keine, bis „Neuer Worktree“ als eigene Aktion entschieden ist (Spec, Offen)
   - Studio: Plus mit dem Menü von heute; die eigene Kopfzeile von `StudioPanel.vue` entfällt
3. **Name als Weg zur Übersicht** bei Sessions, Feature Backlog, Inbox, Workflows und Studio: ein leiser Knopf wie `.back-link`, Fläche bei Hover, Fokusring, `aria-current="page"`, solange die Übersicht im Hauptbereich steht. Workspace, Dateien und Worktrees: Name bleibt Text.
4. **Pfeil zurück:** Ist eine Session, ein Feature oder ein Lauf des Bereichs offen, steht vor dem Namen der Pfeil, der Knopf heißt dann „← Sessions“ (für Vorleser „Zurück zu Sessions“ oder wie `.back-link` heute). Studio bekommt den Pfeil erst mit einer Übersicht ohne gewählten Prototyp (Spec, Offen). Die Inbox zeigt Liste und Nachricht auf einer Seite und braucht ihn nicht. Der Link „← Feature Backlog“ und „← Workflows“ auf den Seiten bleibt stehen (Spec, Offen).

## Abnahmekriterien

- [ ] Jeder der acht Bereiche hat eine Kopfzeile mit Namen als `h2` und genau den Aktionen der Liste oben; die Seitenleiste ist als Region nach der Überschrift benannt (Unit-Test je Bereich)
- [ ] Überschrift und erste Zeile des Inhalts beginnen in allen Bereichen bei 16 px vom linken Rand der Seitenleiste (Unit- oder E2E-Test über die berechnete Lage, mindestens Sessions, Dateien, Worktrees, Studio)
- [ ] Bei Sessions, Feature Backlog, Inbox, Workflows und Studio öffnet ein Klick auf den Namen (oder Tab und Enter) die Übersicht; solange sie steht, trägt der Knopf `aria-current="page"` (Unit-Test)
- [ ] Mit offener Session, offenem Feature oder offenem Lauf steht der Pfeil vor dem Namen, und der Knopf führt zur Übersicht des Bereichs (Unit-Test)
- [ ] „Alle zuklappen“ in Dateien und Sessions wirkt wie vorher; Plus in Workspace, Sessions, Feature Backlog, Workflows und Studio öffnet dasselbe wie vorher die Zeilen von `SidebarViews.vue` und `StudioPanel.vue` (Unit-Test, bestehende Tests angepasst)
- [ ] Alle Namen und Tooltips aus dem Katalog de und en
- [ ] `npm run check` und `npm run quality:change` grün

## Comments
