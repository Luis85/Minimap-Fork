import type { AppFiles } from '../host'
import type { CaptureStore } from '../ports/capture-store'
import type { StudioToolHost } from '../ports/studio-tool'
import { sessionToolsWith, type SessionToolsRegister } from '../sessions'
import { studioSessionTools } from '../studio'

import { browserTabsOf } from './browser-sources'
import type { Guests } from './guest-parts'
import type { createLifecycle } from './lifecycle'
import { createAppStudioTool } from './studio-tool-parts'

type TabParts = Parameters<typeof browserTabsOf>[0]
type ToolParts = Omit<Parameters<typeof createAppStudioTool>[0], 'host' | 'browser'>

/**
 * Das Studio im Zusammenbau: erst die Anmeldung seiner Browser-Tabs mit ihren Quellen bei den Gästen des Kerns
 * (erweiterungen/30), dann das Werkzeug `report_result`, das deren Prüftab nutzt. Beide gehören dem Lebenszyklus
 * der App; `later` liefert, was erst nach dem Studio entsteht (Sessions, Fenster, das Register der Fähigkeiten).
 * `sessionTools`: das Werkzeug als Anbieter von `session-tools` vor denen des Registers (erweiterungen/36), bis der
 * Haupt-Teil von `design-studio` es selbst anbietet.
 */
export function createAppStudio(
  sources: TabParts &
    ToolParts & {
      parts: StudioAppParts
      appFiles: AppFiles
      own: ReturnType<typeof createLifecycle>['own']
      guests: Guests
    },
  later: () => ReturnType<Parameters<typeof browserTabsOf>[1]> & { capabilities: SessionToolsRegister }
) {
  const { guests } = sources
  sources.own(browserTabsOf(sources, later))
  const browser = guests.studio
  const host = sources.parts.studioTool?.(sources.appFiles)
  const studioTool = sources.own(
    createAppStudioTool({
      ...sources,
      host,
      browser: { ...browser, checkTab: (id) => (guests.isChat(id) ? undefined : browser.checkTab(id)) }
    })
  )
  const register: SessionToolsRegister = { all: (name) => later().capabilities.all(name) }
  return { browser, studioTool, sessionTools: sessionToolsWith(studioSessionTools(studioTool), register) }
}

/** Die Teile des Design Studios, die die Hülle beisteuert (design-studio/14, 24); die Gäste stellt der Kern. */
export interface StudioAppParts {
  /** Die Aufnahmen des Studios in den lokalen App-Daten (Port `CaptureStore`, design-studio/14). */
  captureStore(file: AppFiles['file']): CaptureStore
  /** Pipe und Dateien des Studio-Werkzeugs `report_result` (design-studio/24); ohne bleibt das Studio beim Dateiweg. */
  studioTool?(appFiles: AppFiles): StudioToolHost
}
