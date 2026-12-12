import type { AppFiles } from '../host'
import type { BrowserHost } from '../ports/browser-host'
import type { CaptureStore } from '../ports/capture-store'
import type { Logger } from '../ports/logger'
import type { StudioToolHost } from '../ports/studio-tool'

export { browserTabsOf } from './browser-sources'
export { createAppStudioTool } from './studio-tool-parts'

/** Die Teile des Design Studios, die die Hülle beisteuert (design-studio/09, 10, 14, 24). */
export interface StudioAppParts {
  /** Die Gastseiten des Studios (Port `BrowserHost`, design-studio/09 und 10). */
  browserHost(log: Pick<Logger, 'error'>): BrowserHost
  /** Die Aufnahmen des Studios in den lokalen App-Daten (Port `CaptureStore`, design-studio/14). */
  captureStore(file: AppFiles['file']): CaptureStore
  /** Pipe und Dateien des Studio-Werkzeugs `report_result` (design-studio/24); ohne bleibt das Studio beim Dateiweg. */
  studioTool?(appFiles: AppFiles): StudioToolHost
}
