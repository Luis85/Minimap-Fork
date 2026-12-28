import { updates as contract } from '../../../shared/contract/updates'
import type { Updates } from '../../updates'
import type { AppRouter } from '../sender'
import type { Disposable } from '../../ports/disposable'

export type UpdateActions = Pick<Updates, 'displayState' | 'check'> & { restart(): Promise<void> }

export function routeUpdates(router: AppRouter, { updates }: { updates: UpdateActions }): Disposable {
  return router.area(contract, {
    state: () => updates.displayState(),
    check: () => updates.check(),
    restart: () => updates.restart()
  })
}
