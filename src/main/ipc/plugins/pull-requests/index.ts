import { pullRequestsPlugin } from '../../../../shared/plugins/pull-requests'
import { pullRequests } from '../../../../shared/contract/pull-requests'
import type { WindowRegistry } from '../../../ports/window-registry'
import type { Connection } from '../../../ports/connection'
import { createPullRequests, type PrParts } from '../../../pull-requests'
import { defineMainPlugin } from '../define'

interface Parts extends PrParts {
  registry: Pick<WindowRegistry, 'environmentOf'>
}

export const pullRequestsMain = defineMainPlugin(pullRequestsPlugin, {
  routes(router, parts: Parts) {
    const service = createPullRequests(parts)
    const root = (sender: Connection) => parts.registry.environmentOf(sender)?.path
    const absent = { reason: 'unavailable' } as const
    return {
      pullRequests: router.area(pullRequests, {
        list: (_, sender) => {
          const path = root(sender)
          return path ? service.list(path) : Promise.resolve(absent)
        },
        inspect: ({ id }, sender) => {
          const path = root(sender)
          return path ? service.inspect(path, id) : Promise.resolve(absent)
        },
        create: (input, sender) => {
          const path = root(sender)
          return path ? service.create(path, input) : Promise.resolve(absent)
        },
        change: ({ revision, action }, sender) => {
          const path = root(sender)
          return path ? service.change(path, revision, action) : Promise.resolve(absent)
        }
      })
    }
  }
})
