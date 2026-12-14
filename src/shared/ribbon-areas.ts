/**
 * Die Ribbon-Bereiche (app-rahmen/64, Plan `.scratch/app-rahmen/specs/seitenleiste.md`,
 * Entscheidungen 2, 14 und 16): die Einträge des Ribbons in seiner Reihenfolge, je
 * Bereich, ob er eine Übersichtsseite im Hauptbereich hat, und sein Befehl unter
 * „Gehe zu“. Nicht zu verwechseln mit einem Bereich unter `.scratch/` (`GLOSSARY.md`).
 *
 * Die IDs sind zugleich die gemerkten Werte in `sidebarTabs` (`settings.ts`). Die alten
 * Werte der Reiter behalten ihre Bedeutung: `explorer` ist Dateien, `sessions` der
 * frühere Reiter „Work“, dazu `worktrees` und `studio`. Darum nie umbenennen.
 */

import type { GoCommandId } from './app-menu-commands'

/** Die Ribbon-Bereiche in der Reihenfolge des Ribbons. */
export const RIBBON_AREAS = [
  'workspace',
  'sessions',
  'features',
  'inbox',
  'workflows',
  'explorer',
  'worktrees',
  'studio'
] as const
export type RibbonArea = (typeof RIBBON_AREAS)[number]

/**
 * Die Bereiche, die bis app-rahmen/65 einen Reiter im Umschalter der Seitenleiste haben
 * (session-baum-seitenleiste/42, worktree-management/09, design-studio/08).
 */
export const SIDEBAR_TABS = ['explorer', 'sessions', 'worktrees', 'studio'] as const satisfies readonly RibbonArea[]
export type SidebarTab = (typeof SIDEBAR_TABS)[number]

/** Ohne gemerkten Bereich: Dateien, wie vor dem Ribbon. */
export const DEFAULT_RIBBON_AREA = 'explorer' satisfies SidebarTab

/** Was ein Ribbon-Bereich mitbringt. */
interface RibbonAreaInfo {
  id: RibbonArea
  /** Hat eine Übersichtsseite im Hauptbereich (Entscheidung 12). */
  overview: boolean
  /** Sein Befehl unter „Gehe zu“ im Register (`app-menu-commands.ts`); trägt die ID des Bereichs. */
  command: GoCommandId
}

/** Bereiche mit Übersichtsseite: Workspace, Sessions, Feature Backlog, Inbox, Workflows, Studio. */
const WITH_OVERVIEW: ReadonlySet<RibbonArea> = new Set([
  'workspace',
  'sessions',
  'features',
  'inbox',
  'workflows',
  'studio'
])

/** Die Ribbon-Bereiche mit Übersichtsseite und Befehl, in der Reihenfolge des Ribbons. */
export const ribbonAreas: readonly RibbonAreaInfo[] = RIBBON_AREAS.map((id) => ({
  id,
  overview: WITH_OVERVIEW.has(id),
  // Fehlt ein Bereich unter `menu.go`, scheitert diese Zeile beim Übersetzen.
  command: `go-${id}` as const
}))

export const isRibbonArea = (id: string): id is RibbonArea => (RIBBON_AREAS as readonly string[]).includes(id)

export const isSidebarTab = (area: RibbonArea): area is SidebarTab => (SIDEBAR_TABS as readonly string[]).includes(area)
