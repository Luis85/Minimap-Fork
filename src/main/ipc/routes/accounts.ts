/** Die Konten für das Fenster (mehrere-konten/02); jede Änderung geht mit der ganzen Liste an alle offenen Seiten. */
import { accounts as contract } from '../../../shared/contract/accounts'
import { broadcaster } from '../../page/publish'
import type { Disposable } from '../../ports/disposable'
import type { WindowRegistry } from '../../ports/window-registry'
import type { AccountRegister } from '../../providers'
import type { StateSource } from '../../page/state-source'
import type { AccountView } from '../../../shared/accounts/account'
import type { AppRouter } from '../sender'

/** Das Register der Konten mit seinen Änderungen, wie der Zusammenbau es baut (`app/account-parts.ts`). */
export type Accounts = AccountRegister & { onChanged: StateSource<[accounts: AccountView[]]>['on'] }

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
