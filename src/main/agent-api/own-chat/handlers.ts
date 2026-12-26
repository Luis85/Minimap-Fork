/**
 * Der Handler von „Den eigenen Chat benennen“ (remote-control/127). Welcher Chat gemeint ist, sagt allein das Token des
 * Aufrufers (Umgebung und Session), nie die Eingabe.
 */
import type { chatRename } from '../../../shared/agent-api/operations/name-your-own-chat'
import type { AbsolutePath, SessionId } from '../../../shared/brands'
import { chatName } from '../../../shared/sessions/native-name'
import { callerScope, type OperationHandler } from '../gate'

export interface OwnChatHandlerParts {
  /** Benennt einen nativen Chat; `missing`, wenn die Session in dieser Umgebung keiner ist. */
  rename(environment: AbsolutePath, session: SessionId, name: string): { value: true } | { reason: string }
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
  return { 'chat.rename': rename } as const
}
