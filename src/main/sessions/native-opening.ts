/** Ein neues Gespräch erst öffnen, wenn der Kern den Start festgehalten hat. */
import { randomUUID } from 'node:crypto'
import { parse } from 'valibot'
import type { AbsolutePath } from '../../shared/brands'
import { nativeSessionId } from '../../shared/sessions/native-values'
import type { NativeSnapshot } from '../../shared/sessions/native-session'
import type { NativeAgentProvider, NativeReply } from '../ports/native-agent-provider'
import type { Registry } from './native-registry'
import type { NativeEntry, NativeSeed } from './native-store'
import type { SessionService } from './session-service'

type Reply = NativeReply<NativeEntry['conversation']>
interface Opening {
  service: Pick<SessionService, 'commands'> | undefined
  root: AbsolutePath
  cwd: AbsolutePath
  provider: NativeAgentProvider
  accountId: NativeSnapshot['accountId']
  parent: NativeSeed['parentLink']
  all: Registry
  refusal(): Extract<Reply, { reason: string }> | undefined
  abandon(provider: NativeAgentProvider, snapshot: NativeSnapshot): Promise<void>
  register(snapshot: NativeSnapshot): Promise<Reply>
}

export async function openRegistered({
  service,
  root,
  cwd,
  provider,
  accountId,
  parent,
  all,
  refusal,
  abandon,
  register
}: Opening): Promise<Reply> {
  const id = parse(nativeSessionId, randomUUID())
  const start = service?.commands.begin({
    handle: id,
    provider: provider.id,
    account: accountId,
    kind: 'native',
    holder: 'core',
    own: true,
    place: { environment: root, cwd },
    origin: { source: 'app', ...(parent && { parent: parent.sessionId }) }
  })
  if (start && !('id' in start)) return start
  async function launch(): Promise<Reply> {
    const denied = refusal()
    if (denied) return denied
    const reply = await provider.open({ sessionId: id, accountId, cwd }, (event) => all.get(id)?.receive(event))
    if ('reason' in reply) return reply
    const snapshot = reply.value
    const late = refusal()
    if (late || snapshot.accountId !== accountId || snapshot.sessionId !== id || snapshot.providerId !== provider.id) {
      await abandon(provider, snapshot)
      return late ?? { reason: 'wrong-session' }
    }
    return register(snapshot)
  }
  let result: Reply
  try {
    result = await launch()
  } catch (error) {
    start?.uncertain()
    throw error
  }
  if ('reason' in result) service?.commands.remove(id)
  return result
}
