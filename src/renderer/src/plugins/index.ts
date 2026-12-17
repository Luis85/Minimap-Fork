/**
 * Die Renderer-Teile der Kern-Erweiterungen (erweiterungen/03), in der Folge von `corePlugins`
 * (`src/shared/plugins/index.ts`). `satisfies` prüft, dass jede Erweiterung der Liste hier ihren Teil hat.
 */
import type { CorePlugins } from '../../../shared/plugins'
import type { RibbonArea } from '../../../shared/ribbon-areas'
import { usePluginScopes } from '../composables/use-plugin-scopes'
import { usePluginStates } from '../composables/use-plugin-states'
import { usePluginSlotsStore } from '../stores/plugin-slots'
import { useViewStore } from '../stores/view'
import { slotsOf, type PageLoader, type RendererPartsOf } from './define'
import { inboxRenderer } from './inbox'
import { systemMonitorRenderer } from './system-monitor'

export const rendererPlugins = [systemMonitorRenderer, inboxRenderer] as const satisfies RendererPartsOf<CorePlugins>

/** Je Seite der Kern-Erweiterungen ihr Name und ihr Lader; `MainPages.vue` macht daraus die Komponenten. */
export const pluginPages: readonly (readonly [string, PageLoader])[] = rendererPlugins.flatMap(({ pages }) =>
  Object.entries<PageLoader>(pages)
)

/**
 * Die Handler der Befehle aller Kern-Erweiterungen, je Erweiterung in ihrem Effekt-Bereich (`usePluginScopes`);
 * im Setup der Umgebung zu rufen (`EnvironmentView.vue`), dort enden die Bereiche mit ihr. Die Bereiche folgen dem
 * Schalter der Liste (erweiterungen/07); geht eine Erweiterung aus, schließt ihre offene Seite zum Raster.
 */
export function pluginWindowCommands(): Readonly<Record<string, () => void>> {
  const { running } = usePluginStates()
  const view = useViewStore()
  const closePages = (id: string): void => {
    const pages = rendererPlugins.find(({ plugin }) => plugin.id === id)?.pages ?? {}
    if (view.page !== undefined && Object.hasOwn(pages, view.page)) void view.navigate({ type: 'grid' })
  }
  return usePluginScopes(rendererPlugins, { running: () => running.value, stopped: closePages }).commands
}

/** Die Beiträge zu den Behältern des Rahmens (erweiterungen/05), in der Folge der Liste. */
const slots = slotsOf(rendererPlugins)

/** Die Wörter der Erweiterungen in der Fußzeile. */
export const pluginStatusItems: readonly object[] = slots.statusItems

/** Je Ribbon-Bereich der Erweiterungen seine Liste in der Seitenleiste (erweiterungen/18, `SidePanel.vue`). */
export const pluginSidebarLists = slots.sidebarLists as readonly (readonly [area: RibbonArea, list: object])[]

/**
 * Gibt Stores, Suche, Einstellungen und Zählern des Ribbons ihre Beiträge (Store `plugin-slots`): Sie stehen nicht im Rahmen, und nur
 * der Rahmen kennt die Renderer-Teile. Im Setup der Umgebung zu rufen, vor `useEnvironmentFollowers`.
 */
export function providePluginSlots(): void {
  const store = usePluginSlotsStore()
  store.followers = slots.followers
  store.searchSources = slots.searchSources
  store.folderSettings = slots.folderSettings
  store.ribbonCounts = slots.ribbonCounts
  store.sessionOverviewItems = slots.sessionOverviewItems
  store.agentProfilesOf = slots.agentProfiles
}
