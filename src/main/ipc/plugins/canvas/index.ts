/**
 * Haupt-Teil der Canvas (erweiterungen/08): Er baut ihren Dienst, die Canvas je Fenster (`createCanvasWatch`), selbst
 * aus Teilen des Kerns und meldet den Bereich `canvas` an; der Zusammenbau kennt die Canvas nicht. Abgeschaltet
 * enden ihre Routen, offene Canvas-Felder zeigen die Datei als Text.
 *
 * `canvas.saved` (architecture/127) entsteht hier, mit dem `scope` der Erweiterung: Die Route ruft `saved`, wenn
 * ihr Speichern die Datei schrieb. Abgeschaltet meldet sie nichts.
 */
import type { AbsolutePath, EntryPath } from '../../../../shared/brands'
import { canvasWithContract } from '../../../../shared/plugins/canvas/contract'
import type { ConnectionScopes } from '../../../page/connection-scope'
import type { ImageResources } from '../../../page/image-resources'
import type { EnvironmentFiles } from '../../../ports/environment-files'
import type { Logger } from '../../../ports/logger'
import type { WindowRegistry } from '../../../ports/window-registry'
import { routeCanvas } from './routes'
import { createCanvasWatch } from './watch'
import { defineMainPlugin } from '../define'

/** Was der Teil aus dem Zusammenbau braucht; `routeAll` prüft beim Übersetzen, dass `RouteDependencies` es hat. */
interface CanvasParts {
  files: EnvironmentFiles
  images: ImageResources
  registry: Pick<WindowRegistry, 'environmentOf'>
  scopes: Pick<ConnectionScopes, 'scopeOf'>
  log: Pick<Logger, 'error'>
}

export const canvasMain = defineMainPlugin(canvasWithContract, {
  // Die Wächter gehören dem Bereich der Erweiterung: Abgeschaltet enden sie in allen Fenstern (Q11).
  provides: (parts: CanvasParts, _used, scope) => ({
    watch: scope.own(
      createCanvasWatch({ files: parts.files, images: parts.images, scopeOf: parts.scopes.scopeOf, log: parts.log })
    ),
    saved(environment: AbsolutePath, canvas: EntryPath): void {
      scope.publish('canvas.saved', { environment, canvas })
    }
  }),
  routes: (router, parts: CanvasParts, { provided }) => ({
    canvas: routeCanvas(router, parts.files, parts.registry, parts.scopes.scopeOf, parts.log, provided)
  })
})
