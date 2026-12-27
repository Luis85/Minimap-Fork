/** Eine isolierte Anfrage hat genau einen Turn. Der Anbieter erhält weder Projektordner noch Werkzeuge. */
import type { AbsolutePath } from '../../shared/brands'
import type { SessionEndReason } from '../../shared/sessions/session-record'
import type { NativeAgentProvider, NativeReply, ReviewMeasurement } from '../ports/native-agent-provider'
import type { IsolatedAssistants } from '../ports/isolated-assistant'
import type { SessionRegister } from './session-register'
import { singleRun } from './single-run'

type Review = Parameters<NonNullable<NativeAgentProvider['review']>>[0]

async function isolatedRun<T extends object>(
  source: 'review' | 'assistant',
  book: SessionRegister | undefined,
  root: AbsolutePath,
  provider: Pick<NativeAgentProvider, 'review'> & { id: string },
  input: Review,
  validate: (text: string) => T
): Promise<NativeReply<T>> {
  if (!provider.review) return { reason: 'unsupported' }
  const finish = singleRun(book, source, provider.id, root, input.sessionId)
  let usage: ReviewMeasurement | undefined
  let reason: SessionEndReason = 'failed'
  function denied() {
    reason = 'stopped'
    return { reason: 'permission-required' } as const
  }
  try {
    // Ein Beobachter des Registers kann die Prüfung schon beim Start abbrechen.
    if (!input.allowed()) return denied()
    const reply = await provider.review({
      ...input,
      measured(value) {
        usage = value
      }
    })
    if (!input.allowed()) return denied()
    if ('reason' in reply) {
      if (reply.reason === 'canceled') reason = 'stopped'
      return reply
    }
    // Erst eine verwertbare Antwort schließt den Lauf erfolgreich ab.
    const value = validate(reply.value)
    if (!('reason' in value)) reason = 'exited'
    else if (value.reason === 'canceled') reason = 'stopped'
    return { value }
  } finally {
    finish(input.signal.aborted ? 'stopped' : reason, usage, usage?.timedOut ? 'time' : undefined)
  }
}

export async function reviewRun<T>(
  book: SessionRegister | undefined,
  root: AbsolutePath,
  provider: NativeAgentProvider,
  input: Review,
  validate: (text: string) => NativeReply<T>
): Promise<NativeReply<T>> {
  const result = await isolatedRun('review', book, root, provider, input, validate)
  return 'reason' in result ? result : result.value
}

/** Vor der Einwilligung an genau diesen isolierten Aufruf binden. Kein Ersatz durch einen normalen Chat. */
export function isolatedAssistants(
  book: SessionRegister | undefined,
  resolve: (account: string) => Pick<NativeAgentProvider, 'review'> | undefined
): IsolatedAssistants {
  return (account) => {
    const review = resolve(account)?.review
    if (!review) return
    const current = () => resolve(account)?.review === review
    return {
      current,
      async run(root, input, check) {
        const allowed = () => current() && input.allowed()
        if (!allowed()) return
        const result = await isolatedRun('assistant', book, root, { id: account, review }, { ...input, allowed }, check)
        return 'value' in result ? result.value : undefined
      }
    }
  }
}
