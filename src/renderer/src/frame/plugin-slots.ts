/**
 * Die Beiträge der Renderer-Teile zu den Behältern des Rahmens (erweiterungen/05), als Daten ohne Vue: je
 * Erweiterung (`slotsOf` in `plugins/define.ts`) und für alle, die laufen, zusammengelegt (`mergeSlots`). Der Store
 * `plugin-slots` legt nur die zusammen, die der Schalter der Liste laufen lässt (erweiterungen/08).
 */
import type { AgentProfile } from '../../../shared/agent-inbox/model'
import type { SearchSource } from '../search/app-search'
import type { PluginAreaCount } from './ribbon-counts'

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
    agentProfiles: list.find((one) => one.agentProfiles)?.agentProfiles
  }
}
