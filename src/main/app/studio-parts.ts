import { createRuntimeInventory } from '../studio'
import type { LocalEvents } from '../page/local-events'
import type { ProviderRegistry } from '../providers'
import type { AppParts } from './app-parts'
import type { AppFiles } from '../host'
import type { BrowserHost } from '../ports/browser-host'
import type { CaptureStore } from '../ports/capture-store'
import type { Logger } from '../ports/logger'
import type { StudioToolHost } from '../ports/studio-tool'

import { browserTabsOf } from './browser-sources'
import type { createLifecycle } from './lifecycle'
import { createAppStudioTool } from './studio-tool-parts'

type TabParts = Parameters<typeof browserTabsOf>[0]
type ToolParts = Omit<Parameters<typeof createAppStudioTool>[0], 'host' | 'browser'>

/**
 * Das Studio im Zusammenbau: erst die Browser-Tabs mit ihren Quellen, dann das Werkzeug
 * `report_result`, das deren Prüftab nutzt. Beide gehören dem Lebenszyklus der App;
 * `later` liefert, was erst nach dem Studio entsteht (Sessions, Fenster).
 */
export function createAppStudio(
  sources: TabParts &
    ToolParts & { parts: StudioAppParts; appFiles: AppFiles; own: ReturnType<typeof createLifecycle>['own'] },
  later: Parameters<typeof browserTabsOf>[1]
) {
  const guests = sources.own(browserTabsOf(sources, later))
  const browser = guests.studio
  const host = sources.parts.studioTool?.(sources.appFiles)
  const studioTool = sources.own(
    createAppStudioTool({
      ...sources,
      host,
      browser: { ...browser, checkTab: (id) => (guests.isChat(id) ? undefined : browser.checkTab(id)) }
    })
  )
  return { browser, studioTool, guests }
}

export function studioRuntimes(
  parts: Pick<AppParts, 'extensionHost' | 'runtimeInventory'>,
  events: LocalEvents,
  providers: Pick<ProviderRegistry, 'targets'>,
  own: ReturnType<typeof createLifecycle>['own']
) {
  const ids = providers.targets('all').map((t) => t.instanceId)
  const runtimes = own(createRuntimeInventory(events, ids, !!parts.extensionHost))
  parts.runtimeInventory?.(runtimes.read)
  return runtimes
}

/** Die Teile des Design Studios, die die Hülle beisteuert (design-studio/09, 10, 14, 24). */
export interface StudioAppParts {
  /** Nur die Lesesicht für den lokalen Studio-Zusammenbau. */
  runtimeInventory?: (read: ReturnType<typeof createRuntimeInventory>['read']) => void
  /** Die Gastseiten des Studios (Port `BrowserHost`, design-studio/09 und 10). */
  browserHost(log: Pick<Logger, 'error'>, consoleLine?: (tabId: string, line: string) => void): BrowserHost
  /** Die Aufnahmen des Studios in den lokalen App-Daten (Port `CaptureStore`, design-studio/14). */
  captureStore(file: AppFiles['file']): CaptureStore
  /** Pipe und Dateien des Studio-Werkzeugs `report_result` (design-studio/24); ohne bleibt das Studio beim Dateiweg. */
  studioTool?(appFiles: AppFiles): StudioToolHost
}
