/**
 * Die Nutzer-Erweiterungen für das Fenster (erweiterungen/10, 11, Q16, Q7): die Liste aus Nutzerdaten und dem Ordner
 * des Fensters, jedes Mal neu gelesen, ohne Ordner (Startseite) nur die Nutzerdaten. Vertrauen und Zurücknehmen gelten
 * immer dem Ordner des Fensters, das fragt; ohne Ordner `no-folder`.
 */
import { userExtensions } from '../../../shared/contract/user-extensions'
import type { Disposable } from '../../ports/disposable'
import type { WindowRegistry } from '../../ports/window-registry'
import type { UserExtensions } from '../plugins/user-extensions'
import type { AppRouter } from '../sender'

const noFolder = { reason: 'no-folder' } as const

export function routeUserExtensions(
  router: AppRouter,
  extensions: Pick<UserExtensions, 'list' | 'trust' | 'revokeTrust'>,
  registry: Pick<WindowRegistry, 'environmentOf'>
): Disposable {
  const folderOf = (sender: Parameters<WindowRegistry['environmentOf']>[0]) => registry.environmentOf(sender)?.path
  return router.area(userExtensions, {
    list: (_input, sender) => extensions.list(folderOf(sender)),
    trust: ({ hashes }, sender) => {
      const folder = folderOf(sender)
      return folder ? extensions.trust(folder, hashes) : noFolder
    },
    revokeTrust: (_input, sender) => {
      const folder = folderOf(sender)
      return folder ? extensions.revokeTrust(folder) : noFolder
    }
  })
}
