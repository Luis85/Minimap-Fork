/**
 * Die Chats der Inbox und mit ihnen Pausen und Notstopp: Schaltet der Nutzer die Inbox aus und ein, sind es andere, und
 * die Laufzeit folgt den neuen.
 */
import type { AgentChats, AgentPauseListener } from '../ports/agent-chats'
import type { Disposable } from '../ports/disposable'

export function createFollowedChats(current: () => AgentChats | undefined, listener: AgentPauseListener) {
  let followed: { chats: AgentChats; watch: Disposable } | undefined
  return {
    chats(): AgentChats | undefined {
      const now = current()
      if (now === followed?.chats) return now
      followed?.watch.dispose()
      followed = now && { chats: now, watch: now.follow(listener) }
      return now
    },
    dispose: (): void => followed?.watch.dispose()
  }
}
