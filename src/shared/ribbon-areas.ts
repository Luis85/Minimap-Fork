/**
 * Die Ribbon-Bereiche (app-rahmen/64, Plan `.scratch/app-rahmen/specs/seitenleiste.md`,
 * Entscheidungen 2, 14 und 16): die Einträge des Ribbons in seiner Reihenfolge, je
 * Bereich, ob er eine Übersichtsseite im Hauptbereich hat, und sein Befehl unter
 * „Gehe zu“. Nicht zu verwechseln mit einem Bereich unter `.scratch/` (`GLOSSARY.md`).
 *
 * Die IDs sind zugleich die gemerkten Werte in `sidebarTabs` (`settings.ts`). Die alten
 * Werte der Reiter behalten ihre Bedeutung: `explorer` ist Dateien, dazu `worktrees` und
 * `studio`. Darum nie umbenennen. Der frühere Bereich Sessions (`sessions`, davor der
 * Reiter „Work“) ist im Workspace aufgegangen: Sein Session-Baum steht dort unter den
 * Workspaces. Ein gemerktes `sessions` liest sich weiter und gilt als Workspace
 * (`STORED_RIBBON_AREAS`, `ribbonAreaOf`).
 *
 * Arbeitsstände (`workContexts`, M15 Ticket 53) haben den Bereich Worktrees abgelöst (Ticket 74,
 * D46, ADR 0032): Ein Eintrag im Ribbon, die Worktrees stehen als Gruppe in seiner Seitenleiste.
 * Alle anderen behalten ihre Plätze. Ein gemerktes `worktrees` liest sich weiter und gilt als
 * Arbeitsstände, in `sidebarTabs` wie in Reihenfolge und Ausblenden des Ribbons.
 */

import type { GoCommandId } from './app-menu-commands'

/** Die Ribbon-Bereiche in der Reihenfolge des Ribbons. */
export const RIBBON_AREAS = [
  'workspace',
  'features',
  'inbox',
  'workflows',
  'explorer',
  'workContexts',
  'studio'
] as const
export type RibbonArea = (typeof RIBBON_AREAS)[number]

/** Was Reihenfolge und Ausblenden des Ribbons annehmen: die Bereiche und der frühere Bereich Worktrees. */
export const LISTED_RIBBON_AREAS = [...RIBBON_AREAS, 'worktrees'] as const
export type ListedRibbonArea = (typeof LISTED_RIBBON_AREAS)[number]

/** Was `sidebarTabs` annimmt: die Bereiche und die früheren Bereiche Worktrees und Sessions. */
export const STORED_RIBBON_AREAS = [...LISTED_RIBBON_AREAS, 'sessions'] as const
type StoredRibbonArea = (typeof STORED_RIBBON_AREAS)[number]

/** Was ein früherer Bereich heute ist: Sessions steht im Workspace, Worktrees unter Arbeitsstände. */
const FORMER: Record<Exclude<StoredRibbonArea, RibbonArea>, RibbonArea> = {
  sessions: 'workspace',
  worktrees: 'workContexts'
}

/** Der Bereich zu einem gemerkten Wert; ein früherer gilt als der, in dem er aufgegangen ist. */
export const ribbonAreaOf = (stored: StoredRibbonArea): RibbonArea => (isRibbonArea(stored) ? stored : FORMER[stored])

/** Eine gemerkte Liste des Ribbons als Bereiche: frühere übersetzt, jeder einmal, an seiner ersten Stelle. */
export const ribbonAreasOf = (stored: readonly ListedRibbonArea[]): RibbonArea[] => [
  ...new Set(stored.map(ribbonAreaOf))
]

/** Ohne gemerkten Bereich: Workspace (app-rahmen/65). */
export const DEFAULT_RIBBON_AREA: RibbonArea = 'workspace'

/** Was ein Ribbon-Bereich mitbringt. */
interface RibbonAreaInfo {
  id: RibbonArea
  /** Hat eine Übersichtsseite im Hauptbereich (Entscheidung 12). */
  overview: boolean
  /** Sein Befehl unter „Gehe zu“ im Register (`app-menu-commands.ts`); trägt die ID des Bereichs. */
  command: GoCommandId
}

/** Bereiche mit Übersichtsseite: alle außer Dateien. */
const WITH_OVERVIEW: ReadonlySet<RibbonArea> = new Set([
  'workspace',
  'features',
  'inbox',
  'workflows',
  'workContexts',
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
