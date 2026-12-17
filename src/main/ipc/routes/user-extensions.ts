/**
 * Die Liste der Nutzer-Erweiterungen für das Fenster (erweiterungen/10, Q16): Nutzerdaten und der Ordner des
 * Fensters, jedes Mal neu gelesen. Ohne Ordner (Startseite) nur die Nutzerdaten.
 */
import { userExtensions } from '../../../shared/contract/user-extensions'
import type { Disposable } from '../../ports/disposable'
import type { WindowRegistry } from '../../ports/window-registry'
import type { UserExtensions } from '../plugins/user-extensions'
import type { AppRouter } from '../sender'

export function routeUserExtensions(
  router: AppRouter,
  extensions: Pick<UserExtensions, 'list'>,
  registry: Pick<WindowRegistry, 'environmentOf'>
): Disposable {
  return router.area(userExtensions, {
    list: (_input, sender) => extensions.list(registry.environmentOf(sender)?.path)
  })
}
