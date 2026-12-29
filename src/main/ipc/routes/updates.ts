import type { UpdateRestart } from '../../../shared/updates/types'
import { updates as contract } from '../../../shared/contract/updates'
import type { Updates } from '../../updates'
import type { AppRouter } from '../sender'
import type { Disposable } from '../../ports/disposable'

export type UpdateActions = Pick<Updates, 'snapshot' | 'check'> & { restart(): Promise<UpdateRestart> }

export function routeUpdates(router: AppRouter, { updates }: { updates: UpdateActions }): Disposable {
  return router.area(contract, {
    state: () => updates.snapshot(),
    check: () => updates.check(),
    restart: () => updates.restart()
  })
}
