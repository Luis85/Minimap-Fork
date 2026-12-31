/** Der Satz dazu, was der Branch auf dem Rechner anders hat als bei der Plattform (remote-control/312). */
import { computed } from 'vue'
import type { PrPlatform } from '../../../shared/pr-platform'
import type { PrApart } from '../../../shared/pull-requests'
import { usePrMessages } from './use-pr-messages'

interface Compared {
  platform?: PrPlatform['kind'] | undefined
  apart?: PrApart | undefined
}

export function usePrApart(source: () => Compared | undefined) {
  const messages = usePrMessages()
  return computed(() => {
    const { platform, apart } = source() ?? {}
    if (!platform || !apart) return undefined
    const { ahead, rewritten, further, platforms } = messages.value.pullRequests
    const name = platforms[platform]
    const said = [
      ...(apart.rewritten ? [rewritten(name)] : []),
      ...(apart.further ? [further(name)] : []),
      ...(apart.ahead > 0 ? [ahead(apart.ahead, name)] : [])
    ]
    return said.join('. ')
  })
}
