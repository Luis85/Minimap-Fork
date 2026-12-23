/** Die Konten für das Fenster (mehrere-konten/02); jede Änderung geht mit der ganzen Liste an alle offenen Seiten. */
import { accounts as contract } from '../../../shared/contract/accounts'
import { broadcaster } from '../../page/publish'
import type { Disposable } from '../../ports/disposable'
import type { WindowRegistry } from '../../ports/window-registry'
import type { Accounts } from '../../providers'
import type { AppRouter } from '../sender'

export function routeAccounts(
  router: AppRouter,
  accounts: Accounts,
  registry: Pick<WindowRegistry, 'pages'>
): Disposable {
  const broadcast = broadcaster(() => registry.pages())
  const following = accounts.onChanged((list) => broadcast(contract.changed, list))
  const area = router.area(contract, {
    list: () => accounts.list(),
    add: (input) => accounts.add(input),
    rename: ({ id, name }) => accounts.rename(id, name),
    remove: ({ id }) => accounts.remove(id)
  })
  return {
    dispose() {
      following.dispose()
      area.dispose()
    }
  }
}
