/** Eine unabhängige Prüfung hat genau einen Turn. Der Anbieter erhält weder Projektordner noch Werkzeuge. */
import type { AbsolutePath } from '../../shared/brands'
import type { SessionEndReason } from '../../shared/sessions/session-record'
import type { NativeAgentProvider, NativeReply } from '../ports/native-agent-provider'
import type { SessionRegister } from './session-register'
import { singleRun } from './single-run'

type Review = Parameters<NonNullable<NativeAgentProvider['review']>>[0]

export async function reviewRun<T>(
  book: SessionRegister | undefined,
  root: AbsolutePath,
  provider: NativeAgentProvider,
  input: Review,
  validate: (text: string) => NativeReply<T>
): Promise<NativeReply<T>> {
  if (!provider.review) return { reason: 'unsupported' }
  const finish = singleRun(book, 'review', provider.id, root, input.sessionId)
  let reason: SessionEndReason = 'failed'
  function denied() {
    reason = 'stopped'
    return { reason: 'permission-required' } as const
  }
  try {
    // Ein Beobachter des Registers kann die Prüfung schon beim Start abbrechen.
    if (!input.allowed()) return denied()
    const reply = await provider.review(input)
    if (!input.allowed()) return denied()
    // Erst ein verwertbares Urteil schließt die Prüfung erfolgreich ab.
    const result = 'reason' in reply ? reply : validate(reply.value)
    if ('value' in result) reason = 'exited'
    else if (result.reason === 'canceled') reason = 'stopped'
    return result
  } finally {
    finish(input.signal.aborted ? 'stopped' : reason)
  }
}
