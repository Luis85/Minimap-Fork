/**
 * Die Handler von „Den eigenen Chat benennen“ (remote-control/127) und „Aus dem eigenen Chat abzweigen“ (211) und
 * „Den eigenen Chat wecken lassen“ (138), auch nach Zeit (139),
 * „Berichte anlegen dürfen“ (143) und „Den eigenen Chat verknüpfen“ (238). Welcher Chat gemeint ist, sagt allein das Token des Aufrufers (Umgebung und
 * Session), nie die Eingabe.
 */
import type * as v from 'valibot'
import type { Caller } from '../../../shared/agent-api/caller'
import type { AgentOperation } from '../../../shared/agent-api/define-operation'
import type { chatRequestPages, RequestPagesRefusal } from '../../../shared/agent-api/operations/ask-to-publish-pages'
import type { BranchRefusal, chatBranch } from '../../../shared/agent-api/operations/branch-your-own-chat'
import type { chatLinks, LinkRefusal } from '../../../shared/agent-api/operations/link-your-own-chat'
import type { chatRename } from '../../../shared/agent-api/operations/name-your-own-chat'
import type {
  chatSchedule,
  chatScheduled,
  chatUnschedule,
  ScheduleRefusal
} from '../../../shared/agent-api/operations/schedule-your-own-chat'
import type {
  chatSubscribe,
  chatSubscriptions,
  chatUnsubscribe,
  SubscribeRefusal
} from '../../../shared/agent-api/operations/wake-your-own-chat'
import type { AbsolutePath, SessionId } from '../../../shared/brands'
import { chatName } from '../../../shared/sessions/native-name'
import { callerScope, type OperationHandler } from '../gate'

interface OwnChat {
  environment: AbsolutePath
  session: SessionId
}
type Answer<O extends AgentOperation, R = 'no-own-chat' | 'unavailable'> =
  | { value: v.InferOutput<O['output']> }
  | { reason: R }

/** Was den eigenen Chat weckt. */
interface OwnChatWakes {
  /** Abonniert, sobald der Mensch es für diesen Chat erlaubt hat. */
  subscribe(
    order: OwnChat & v.InferOutput<(typeof chatSubscribe)['input']>
  ): Promise<Answer<typeof chatSubscribe, SubscribeRefusal>>
  list(chat: OwnChat): Answer<typeof chatSubscriptions>
  unsubscribe(chat: OwnChat & { subscription?: string | undefined }): Answer<typeof chatUnsubscribe>
  /** Legt ihn einmal wieder vor, mit derselben Erlaubnis. */
  schedule(
    order: OwnChat & v.InferOutput<(typeof chatSchedule)['input']>
  ): Promise<Answer<typeof chatSchedule, ScheduleRefusal>>
  scheduled(chat: OwnChat): Answer<typeof chatScheduled>
  unschedule(chat: OwnChat): Answer<typeof chatUnschedule>
}

export interface OwnChatHandlerParts {
  /** Benennt einen nativen Chat; `missing`, wenn die Session in dieser Umgebung keiner ist. */
  rename(environment: AbsolutePath, session: SessionId, name: string): { value: true } | { reason: string }
  /** Beginnt aus diesem Chat einen Zweig mit der Aufgabe, sobald der Mensch zustimmt. */
  branch(order: {
    environment: AbsolutePath
    session: SessionId
    task: string
    name?: string | undefined
  }): Promise<{ value: { chat: string; name?: string } } | { reason: BranchRefusal }>
  /** Bittet den Menschen, den Chats dieses Projekts das Anlegen von Berichten zu erlauben. */
  requestPages(chat: OwnChat): Promise<Answer<typeof chatRequestPages, RequestPagesRefusal>>
  /** Verknüpft, löst oder nennt die Verknüpfungen dieses Chats. */
  links(order: OwnChat & v.InferOutput<(typeof chatLinks)['input']>): Promise<Answer<typeof chatLinks, LinkRefusal>>
  /** Ohne Fenster gibt es keine. */
  wakes(): OwnChatWakes | undefined
}

export function ownChatHandlers(chats: OwnChatHandlerParts) {
  const rename: OperationHandler<typeof chatRename> = {
    scope: callerScope,
    async run({ caller, input }) {
      if (caller.kind !== 'minimap-agent' || !caller.sessionId) return { reason: 'no-own-chat' }
      const name = chatName(input.name)
      const done = chats.rename(caller.environment, caller.sessionId, name)
      if ('value' in done) return { ok: true, value: { name } }
      return { reason: done.reason === 'missing' ? 'no-own-chat' : 'unavailable' }
    }
  }
  const branch: OperationHandler<typeof chatBranch> = {
    scope: callerScope,
    async run({ caller, input }) {
      if (caller.kind !== 'minimap-agent' || !caller.sessionId) return { reason: 'no-own-chat' }
      const done = await chats.branch({ environment: caller.environment, session: caller.sessionId, ...input })
      return 'value' in done ? { ok: true, value: done.value } : done
    }
  }
  const requestPages: OperationHandler<typeof chatRequestPages> = {
    scope: callerScope,
    async run({ caller }) {
      if (caller.kind !== 'minimap-agent' || !caller.sessionId) return { reason: 'no-own-chat' }
      const done = await chats.requestPages({ environment: caller.environment, session: caller.sessionId })
      return 'value' in done ? { ok: true, value: done.value } : done
    }
  }
  const links: OperationHandler<typeof chatLinks> = {
    scope: callerScope,
    async run({ caller, input }) {
      if (caller.kind !== 'minimap-agent' || !caller.sessionId) return { reason: 'no-own-chat' }
      const done = await chats.links({ ...input, environment: caller.environment, session: caller.sessionId })
      return 'value' in done ? { ok: true, value: done.value } : done
    }
  }
  /** Fragt das Wecken für den Chat des Tokens. */
  async function asWoken<T>(
    caller: Caller,
    ask: (wakes: OwnChatWakes, chat: OwnChat) => T | Promise<T>
  ): Promise<T | { reason: 'no-own-chat' | 'unavailable' }> {
    if (caller.kind !== 'minimap-agent' || !caller.sessionId) return { reason: 'no-own-chat' }
    const wakes = chats.wakes()
    return wakes
      ? ask(wakes, { environment: caller.environment, session: caller.sessionId })
      : { reason: 'unavailable' }
  }
  const subscribe: OperationHandler<typeof chatSubscribe> = {
    scope: callerScope,
    async run({ caller, input }) {
      const done = await asWoken(caller, (wakes, chat) => wakes.subscribe({ ...input, ...chat }))
      return 'value' in done ? { ok: true, value: done.value } : done
    }
  }
  const subscriptions: OperationHandler<typeof chatSubscriptions> = {
    scope: callerScope,
    async run({ caller }) {
      const done = await asWoken(caller, (wakes, chat) => wakes.list(chat))
      return 'value' in done ? { ok: true, value: done.value } : done
    }
  }
  const unsubscribe: OperationHandler<typeof chatUnsubscribe> = {
    scope: callerScope,
    async run({ caller, input }) {
      const done = await asWoken(caller, (wakes, chat) => wakes.unsubscribe({ ...input, ...chat }))
      return 'value' in done ? { ok: true, value: done.value } : done
    }
  }
  const schedule: OperationHandler<typeof chatSchedule> = {
    scope: callerScope,
    async run({ caller, input }) {
      const done = await asWoken(caller, (wakes, chat) => wakes.schedule({ ...input, ...chat }))
      return 'value' in done ? { ok: true, value: done.value } : done
    }
  }
  const scheduled: OperationHandler<typeof chatScheduled> = {
    scope: callerScope,
    async run({ caller }) {
      const done = await asWoken(caller, (wakes, chat) => wakes.scheduled(chat))
      return 'value' in done ? { ok: true, value: done.value } : done
    }
  }
  const unschedule: OperationHandler<typeof chatUnschedule> = {
    scope: callerScope,
    async run({ caller }) {
      const done = await asWoken(caller, (wakes, chat) => wakes.unschedule(chat))
      return 'value' in done ? { ok: true, value: done.value } : done
    }
  }
  return {
    'chat.rename': rename,
    'chat.branch': branch,
    'chat.subscribe': subscribe,
    'chat.subscriptions': subscriptions,
    'chat.unsubscribe': unsubscribe,
    'chat.schedule': schedule,
    'chat.scheduled': scheduled,
    'chat.unschedule': unschedule,
    'chat.request-pages': requestPages,
    'chat.links': links
  } as const
}
