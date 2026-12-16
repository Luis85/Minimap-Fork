import { appMenuKeys } from '../../../shared/app-menu-commands'
import { ariaKeys } from '../../../shared/command-keys'
import type { HostInfo } from '../../../shared/host'
import type { Messages } from '../../../shared/i18n'
import { ribbonAreas, type RibbonArea } from '../../../shared/ribbon-areas'
import { shortcutsFor } from '../menus/shortcuts'
import { badgeText, type AreaCount, type AreaCounts } from './ribbon-counts'

/** Je Bereich sein Symbol (Clickdummy `PLACE_ICON`). */
const ICONS = {
  workspace: 'split',
  sessions: 'cards',
  features: 'board',
  inbox: 'inbox',
  workflows: 'workflow',
  explorer: 'folder',
  worktrees: 'branch',
  studio: 'studio'
} as const satisfies Record<RibbonArea, string>

/** Ein Knopf des Ribbons, wie ihn RibbonButton.vue zeigt. */
interface RibbonEntry {
  /** Die Id des Knopfs. */
  id: string
  icon: (typeof ICONS)[RibbonArea] | 'settings' | 'left' | 'right'
  name: string
  /** Der Name für Vorleser, mit dem Wort des Zählers. */
  label: string
  title: string
  keys?: string | undefined
  current?: 'true' | 'page' | undefined
  word?: AreaCount | undefined
  badge?: string | undefined
  /** Nur am Knopf Ein-/Ausklappen: das Ribbon, das er auf- und zuklappt. Den Zustand nennt sein wechselndes Label. */
  controls?: string | undefined
  run: () => unknown
}

/** Was das Ribbon gerade zeigt. */
export interface RibbonState {
  host: Pick<HostInfo, 'id'>
  current: RibbonArea | undefined
  /** Die Einstellungen stehen im Hauptbereich. */
  onSettings: boolean
  expanded: boolean
  /** Im schmalen Fenster fehlt Ein-/Ausklappen. */
  narrow: boolean
  counts: AreaCounts
  badges: Partial<Record<RibbonArea, number>>
  /** Der Knopf mit dem Fokus; ohne Fokus im Ribbon trägt der gewählte Bereich den Tabstopp. */
  focused: number | undefined
}

/** Was ein Klick auf einen Knopf auslöst. */
export interface RibbonActions {
  pick: (area: RibbonArea, index: number) => unknown
  settings: () => unknown
  setExpanded: (expanded: boolean) => unknown
}

type RibbonTexts = Messages['sidebar']['ribbon']

/**
 * Je Bereich Name, Symbol, Zähler und, wo es eins gibt, sein Kürzel (Entscheidung 16: nur
 * Dateien, Sessions, Feature Backlog). Das Wort des Zählers steht ausgeklappt unter dem
 * Namen und immer im Namen des Knopfs; eingeklappt trägt das Symbol nur die Zahl
 * (Entscheidung 13, app-rahmen/69).
 */
function areaEntries(texts: RibbonTexts, state: RibbonState, actions: RibbonActions): RibbonEntry[] {
  const shortcut = shortcutsFor(state.host)
  return ribbonAreas.map(({ id, command }, index) => {
    const name = texts.areas[id]
    const keys = appMenuKeys(state.host.id, command)
    const count = state.counts[id]
    const badge = state.badges[id]
    return {
      id: `ribbon-${id}`,
      icon: ICONS[id],
      name,
      label: count?.spoken ? texts.areaLabel(name, count.text) : name,
      title: keys ? shortcut.titled(name, command) : name,
      keys: keys ? ariaKeys(keys) : undefined,
      current: state.current === id ? 'true' : undefined,
      word: count,
      badge: badge ? badgeText(badge) : undefined,
      run: () => actions.pick(id, index)
    }
  })
}

/** Unten: Einstellungen und, außer im schmalen Fenster, Ein-/Ausklappen. */
function endEntries(texts: RibbonTexts, state: RibbonState, actions: RibbonActions): RibbonEntry[] {
  const settings: RibbonEntry = {
    id: 'ribbon-settings',
    icon: 'settings',
    name: texts.settings,
    label: texts.settings,
    title: texts.settings,
    current: state.onSettings ? 'page' : undefined,
    run: () => actions.settings()
  }
  if (state.narrow) return [settings]
  const toggleLabel = state.expanded ? texts.collapse : texts.expand
  const toggle: RibbonEntry = {
    id: 'ribbon-toggle',
    icon: state.expanded ? 'left' : 'right',
    name: toggleLabel,
    label: toggleLabel,
    title: toggleLabel,
    controls: 'environment-ribbon',
    run: () => actions.setExpanded(!state.expanded)
  }
  return [settings, toggle]
}

/** Die Stelle des gewählten Bereichs; dorthin kehrt der Fokus zurück. */
export const currentIndex = (current: RibbonArea | undefined): number =>
  ribbonAreas.findIndex(({ id }) => id === current)

/** Die beiden Listen des Ribbons, jeder Knopf mit seiner Stelle für den Tabstopp (ein Tabstopp für alle). */
export function ribbonGroups(texts: RibbonTexts, state: RibbonState, actions: RibbonActions) {
  const tabStop = state.focused ?? currentIndex(state.current)
  const areas = areaEntries(texts, state, actions)
  const placed = (entries: RibbonEntry[], offset: number) =>
    entries.map((entry, at) => ({ ...entry, index: offset + at, tabindex: tabStop === offset + at ? 0 : -1 }))
  return [
    { key: 'ribbon-areas', entries: placed(areas, 0) },
    { key: 'ribbon-end', entries: placed(endEntries(texts, state, actions), areas.length) }
  ]
}
