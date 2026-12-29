/** Was eine Weckung startet: dieselbe Übergabe wie bei einer wartenden Nachricht, nur ohne ein Gerät, das gerade verbunden ist. */
import type { WokenBy } from '../../shared/sessions/woken-by'
import type { NativeSessions } from '../sessions'
import type { ContextGate } from '../work-contexts'
import type { pullSessionAccess } from './pull-sessions'
import type { NativeItem, RemoteSources } from './sources'
import type { StartWaiting } from './waiting-messages'
import { startWaiting } from './waiting-start'

interface Parts {
  sessions: NativeSessions
  sources: Pick<RemoteSources, 'promptText'>
  remote: { isOpen: (root: NativeItem['entry']['environment']) => boolean }
  pullSessions: Pick<ReturnType<typeof pullSessionAccess>, 'isHeld'>
  gate: ContextGate | undefined
  current: () => boolean
}

export const wokenStart =
  ({ sessions, sources, remote, pullSessions, gate, current }: Parts) =>
  (
    item: NativeItem,
    prompt: string,
    woken: WokenBy[],
    may: { approves(): boolean; wanted(): boolean }
  ): StartWaiting => {
    const { environment } = item.entry
    const session = sessions.overview.list(environment).sessions.find(({ id }) => id === item.snapshot.sessionId)
    const open = () => current() && remote.isOpen(environment) && may.wanted()
    return startWaiting(item, {
      ...{ sessions, prompt, woken, gate, promptText: sources.promptText, attached: undefined },
      ...{ current: open, authorized: open, mayStart: () => true, approves: may.approves },
      held: async () =>
        !!session && pullSessions.isHeld({ environment: { path: environment, name: '' }, open: true, session })
    })
  }
