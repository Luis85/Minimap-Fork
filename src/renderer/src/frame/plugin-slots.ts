/**
 * Die Beiträge der Renderer-Teile zu den Behältern des Rahmens (erweiterungen/05), als Daten ohne Vue: je
 * Erweiterung (`slotsOf` in `plugins/define.ts`) und für alle, die laufen, zusammengelegt (`mergeSlots`). Der Store
 * `plugin-slots` legt nur die zusammen, die der Schalter der Liste laufen lässt (erweiterungen/08).
 */
import type { AgentProfile } from '../../../shared/agent-profiles/model'
import type { SearchSource } from '../search/app-search'
import type { PluginAreaCount } from './ribbon-counts'

/**
 * Die eigene Ansicht einer Inhaltsart der Felder (erweiterungen/08, `contributes.paneKinds`): erst beim Öffnen
 * geladen; sie bekommt `path`, `pane` und `active`, meldet ihren Stand (`mode`, `ViewMode`) und `close`.
 */
export interface PaneKindView {
  readonly load: () => Promise<{ default: object }>
  /** Der Hinweis über dem Quelltext, wenn die Ansicht ihre Datei nicht darstellt; aus dem eigenen Katalog. */
  readonly banner: (mode: 'invalidAtStart' | 'tooLarge') => string
}

/** Die Behälter, in der Folge der Liste; Komponenten als `object` (`plugins/define.ts`). */
export interface PluginSlots {
  /** Je Erweiterung die Fabrik ihrer Stores, die dem Hauptprozess folgen. */
  readonly followers: readonly (() => readonly { follow(): void }[])[]
  /** Je Erweiterung die Fabrik ihrer Quellen der Suche. */
  readonly searchSources: readonly (() => readonly SearchSource[])[]
  readonly statusItems: readonly object[]
  readonly folderSettings: readonly object[]
  /** Je Ribbon-Bereich seine Liste in der Seitenleiste. */
  readonly sidebarLists: readonly (readonly [area: string, list: object])[]
  /** Je Ribbon-Bereich sein Zähler. */
  readonly ribbonCounts: Readonly<Record<string, () => PluginAreaCount>>
  readonly sessionOverviewItems: readonly object[]
  /** Die Agenten der Workflows: die der ersten Erweiterung, die welche bietet. */
  readonly agentProfiles: (() => readonly AgentProfile[]) | undefined
  /** Je Inhaltsart der Felder (Name im Register) ihre Ansicht. */
  readonly paneKinds: readonly (readonly [kind: string, view: PaneKindView])[]
}

/** Die Beiträge mehrerer Erweiterungen in einem, in ihrer Folge. */
export function mergeSlots(list: readonly PluginSlots[]): PluginSlots {
  return {
    followers: list.flatMap((one) => one.followers),
    searchSources: list.flatMap((one) => one.searchSources),
    statusItems: list.flatMap((one) => one.statusItems),
    folderSettings: list.flatMap((one) => one.folderSettings),
    sidebarLists: list.flatMap((one) => one.sidebarLists),
    ribbonCounts: Object.fromEntries(list.flatMap((one) => Object.entries(one.ribbonCounts))),
    sessionOverviewItems: list.flatMap((one) => one.sessionOverviewItems),
    agentProfiles: list.find((one) => one.agentProfiles)?.agentProfiles,
    paneKinds: list.flatMap((one) => one.paneKinds)
  }
}
