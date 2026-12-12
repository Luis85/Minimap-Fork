/** „Zuletzt verwendet“ je Ordner (suche/05, Q24): der Ordner ist immer der des Fensters. */
import { recent } from '../../../shared/contract/recent'
import type { RecentItem } from '../../../shared/recent-items'
import { relativePath } from '../../../shared/workflow/paths'
import { listRecentItems, rememberRecentItem } from '../../environment'
import type { AbsolutePath } from '../../../shared/brands'
import type { AppData } from '../../ports/app-data'
import type { Disposable } from '../../ports/disposable'
import type { EnvironmentFiles } from '../../ports/environment-files'
import type { Logger } from '../../ports/logger'
import type { WindowRegistry } from '../../ports/window-registry'
import type { AppRouter } from '../sender'

/** Gibt es die Datei noch? Eine verschwundene fällt still aus der Liste (gemerkt bleibt sie). */
async function present(files: Pick<EnvironmentFiles, 'kind'>, root: AbsolutePath, item: RecentItem): Promise<boolean> {
  if (item.kind !== 'file') return true
  const entry = relativePath(item.id)
  return entry !== undefined && (await files.kind(root, entry)) === 'file'
}

export function routeRecent(
  router: AppRouter,
  appData: AppData,
  files: Pick<EnvironmentFiles, 'kind'>,
  registry: Pick<WindowRegistry, 'environmentOf'>,
  log: Pick<Logger, 'error'>
): Disposable {
  return router.area(recent, {
    list: async (_input, sender) => {
      const root = registry.environmentOf(sender)?.path
      if (!root) return []
      const items = listRecentItems(appData, root)
      const kept = await Promise.all(items.map((item) => present(files, root, item)))
      return items.filter((_item, index) => kept[index])
    },
    note: (opened, sender) => {
      const root = registry.environmentOf(sender)?.path
      if (!root) return
      try {
        rememberRecentItem(appData, root, opened)
      } catch (error) {
        // Nur die Liste fehlt dann; das Öffnen selbst ist schon geschehen.
        log.error('Zuletzt verwendet merken', error)
      }
    }
  })
}
