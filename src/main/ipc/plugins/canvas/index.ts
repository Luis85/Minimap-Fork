/**
 * Haupt-Teil der Canvas (erweiterungen/08): Er baut ihren Dienst, die Canvas je Fenster (`createCanvasWatch`), selbst
 * aus Teilen des Kerns und meldet den Bereich `canvas` an; der Zusammenbau kennt die Canvas nicht. Abgeschaltet
 * enden ihre Routen, offene Canvas-Felder zeigen die Datei als Text.
 */
import { canvasPlugin } from '../../../../shared/plugins/canvas'
import type { ConnectionScopes } from '../../../page/connection-scope'
import type { ImageResources } from '../../../page/image-resources'
import type { EnvironmentFiles } from '../../../ports/environment-files'
import type { Logger } from '../../../ports/logger'
import type { WindowRegistry } from '../../../ports/window-registry'
import { routeCanvas } from './routes'
import { createCanvasWatch } from './watch'
import type { CoreContext } from '../core-context'
import { defineMainPlugin } from '../define'

/** Was der Teil aus dem Zusammenbau braucht (`core`); `routeAll` prüft beim Übersetzen, dass `RouteDependencies` es hat. */
interface CanvasCore {
  files: EnvironmentFiles
  images: ImageResources
  registry: Pick<WindowRegistry, 'environmentOf'>
  scopes: Pick<ConnectionScopes, 'scopeOf'>
  log: Pick<Logger, 'error'>
}

export const canvasMain = defineMainPlugin(canvasPlugin, {
  // Die Wächter gehören dem Bereich der Erweiterung: Abgeschaltet enden sie in allen Fenstern (Q11).
  provides: ({ core, own }: CoreContext<CanvasCore>) =>
    own(createCanvasWatch({ files: core.files, images: core.images, scopeOf: core.scopes.scopeOf, log: core.log })),
  routes: (router, { core }, { provided }) => ({
    canvas: routeCanvas(router, core.files, core.registry, core.scopes.scopeOf, core.log, provided)
  })
})
