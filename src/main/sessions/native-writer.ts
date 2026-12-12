import type { NativeSnapshot } from '../../shared/sessions/native-session'
import type { SessionOwnership, WriterLease } from '../providers'
import type { NativeReply } from '../ports/native-agent-provider'

/** Das native Profil hat je Anbieter und Konto einen eigenen Speicher. Es ist nicht das CLI-Profil. */
export function nativeWriter(ownership: SessionOwnership, snapshot: NativeSnapshot) {
  const { sessionId, providerId, accountId, threadId } = snapshot
  let lease: WriterLease | undefined
  function reserve() {
    lease ??= ownership.reserve(sessionId, {
      provider: providerId,
      instance: providerId,
      scope: 'native',
      account: accountId,
      thread: threadId
    })
    return !!lease
  }
  function closed() {
    lease?.release(true)
    lease = undefined
  }
  // Ein fehlgeschlagener Wiederanbindungsversuch belegt kein Ende einer zuvor verlorenen Quelle.
  async function bind<T>(run: () => Promise<NativeReply<T>>): Promise<NativeReply<T>> {
    const previous = lease
    if (!reserve()) return { reason: 'busy' }
    const reply = await run()
    if (
      'reason' in reply &&
      !previous &&
      !['connection-lost', 'unclear', 'timeout', 'invalid-result', 'storage'].includes(reply.reason)
    )
      closed()
    return reply
  }
  return { reserve, closed, bind }
}
