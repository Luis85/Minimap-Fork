import type { NativeAgentProvider } from '../ports/native-agent-provider'
import type { NativeConversation } from './native-conversation'
import { nativeEvaluation } from './native-evaluation'
import { restored, type NativeEntry } from './native-store'
import type { SessionRegister } from './session-register'

/** Beim Neustart kann der Kern einen Lauf schon vor der ersten Beobachtung als verloren erkennen.
 * Bleibt die Freigabe zur Wiederanbindung offen, meldet der normale Ereignisweg den Ausgang. */
export function restoreConversation(
  entry: NativeEntry,
  provider: NativeAgentProvider | undefined,
  register: SessionRegister | undefined,
  attach: (provider: NativeAgentProvider | undefined) => NativeConversation
) {
  const before = entry.conversation.snapshot
  if (before.phase === 'active' && before.pending.length && provider?.recover) return attach(provider)
  restored(entry)
  const item = attach(provider)
  if (before.phase !== 'active' || !register) return item
  const last = entry.conversation.history.at(-1)?.events.at(-1)
  if (last?.kind !== 'connection-lost') return item
  const result = nativeEvaluation(entry, last)
  if (result?.runId === before.runId) register.evaluate(before.sessionId, result)
  return item
}
