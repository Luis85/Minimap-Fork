/**
 * Die Handler von „Dem Board folgen“ (workflow-board/71): je Strom ein Stand aus dem Dienst der Umgebung, den
 * `services.until` hält, bis der Strom endet. Umgebung ist immer das geprüfte Ziel (`scope`).
 */
import type {
  boardWatch,
  boardWatchConfig,
  boardWatchMap,
  boardWatchTemplates
} from '../../../shared/agent-api/operations/watch-the-board'
import type { Caller } from '../../../shared/agent-api/caller'
import type { AbsolutePath } from '../../../shared/brands'
import type { BoardFeed } from '../../ports/board-feed'
import type { EnvironmentServices, KernelServices } from '../../ports/environment-services'
import { callerScope, type StreamHandler } from '../gate'

export interface BoardWatchHandlerParts {
  services: EnvironmentServices<Pick<KernelServices, 'boardFeed' | 'projectMap'>>
}

export function boardWatchHandlers({ services }: BoardWatchHandlerParts) {
  type Asked = { caller: Caller; signal: AbortSignal; scope: { environment: AbsolutePath } }
  /** Ein Strom des Dienstes `boardFeed`, der ihn hält, bis der Aufruf endet. */
  async function feedOf<Stream>({ caller, signal, scope }: Asked, pick: (feeds: BoardFeed) => Stream) {
    const feeds = services.until(signal, 'boardFeed', { caller, environment: scope.environment })
    return 'reason' in feeds ? feeds : pick(feeds)
  }
  const watch: StreamHandler<typeof boardWatch> = {
    scope: callerScope,
    open: (call) => feedOf(call, (feeds) => feeds.board(call.input.feature))
  }
  const config: StreamHandler<typeof boardWatchConfig> = {
    scope: callerScope,
    open: (call) => feedOf(call, (feeds) => feeds.config())
  }
  const templates: StreamHandler<typeof boardWatchTemplates> = {
    scope: callerScope,
    open: (call) => feedOf(call, (feeds) => feeds.templates())
  }
  const map: StreamHandler<typeof boardWatchMap> = {
    scope: callerScope,
    async open({ caller, signal, scope: { environment }, input: { days } }) {
      const maps = services.until(signal, 'projectMap', { caller, environment })
      return 'reason' in maps ? maps : maps.map(days)
    }
  }
  return {
    'board.watch': watch,
    'board.watch-config': config,
    'board.watch-templates': templates,
    'board.watch-map': map
  } as const
}
