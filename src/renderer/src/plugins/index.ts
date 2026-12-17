/**
 * Die Renderer-Teile der Kern-Erweiterungen (erweiterungen/03), in der Folge von `corePlugins`
 * (`src/shared/plugins/index.ts`). `satisfies` prüft, dass jede Erweiterung der Liste hier ihren Teil hat.
 */
import type { CorePlugins } from '../../../shared/plugins'
import { usePluginScopes } from '../composables/use-plugin-scopes'
import type { PageLoader, RendererPartsOf } from './define'
import { systemMonitorRenderer } from './system-monitor'

export const rendererPlugins = [systemMonitorRenderer] as const satisfies RendererPartsOf<CorePlugins>

/** Je Seite der Kern-Erweiterungen ihr Name und ihr Lader; `MainPages.vue` macht daraus die Komponenten. */
export const pluginPages: readonly (readonly [string, PageLoader])[] = rendererPlugins.flatMap(({ pages }) =>
  Object.entries<PageLoader>(pages)
)

/**
 * Die Handler der Befehle aller Kern-Erweiterungen, je Erweiterung in ihrem Effekt-Bereich (`usePluginScopes`);
 * im Setup der Umgebung zu rufen (`EnvironmentView.vue`), dort enden die Bereiche mit ihr.
 */
export const pluginWindowCommands = (): Readonly<Record<string, () => void>> =>
  usePluginScopes(rendererPlugins).commands
