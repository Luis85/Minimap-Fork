/** Der Übergang vom asynchronen Ziel zum Handler darf die Abschaltung nicht verlieren. */
import { expect, it } from 'vitest'
import { createAgentApiGate, createContributedOperations } from '@src/main/agent-api'
import { owner, peek } from '@tests/support/agent-api-example'
import { deferred } from '@tests/support/deferred'

async function afterTarget(turn: 'before' | 'during') {
  const events: string[] = []
  const target = deferred<{ environment: typeof owner.environment; pageIncluded: boolean }>()
  const started = deferred<void>()
  const scope = () => {
    started.resolve()
    return target.promise
  }
  const run = async ({ signal }: { signal: AbortSignal }) => {
    events.push('run')
    signal.addEventListener('abort', () => events.push('abort'))
    return { ok: true, value: { width: 12 } } as const
  }
  const contributed = createContributedOperations([peek])
  const added = contributed.add({ handlers: { [peek.id]: { scope, run } }, extension: { id: 'demo', calls: [] } })
  const gate = createAgentApiGate({
    operations: [] as const,
    handlers: {},
    access: { check: () => ({ ok: true, level: 'control' }) },
    contributed
  })
  const answer = gate.forWindow.answer({ caller: owner, input: {}, operation: peek.id })
  await started.promise
  const stop = () => {
    events.push('off')
    added.dispose()
  }
  target.resolve({ environment: owner.environment, pageIncluded: true })
  // Ein Schritt bis zur Zielprüfung, ein weiterer bis zum Aufruf des Handlers.
  queueMicrotask(() => (turn === 'before' ? stop() : queueMicrotask(stop)))
  expect(await answer).toEqual({ reason: 'extension-off' })
  return events
}

it('startet nach Abschalten zwischen Zielprüfung und Aufruf keinen Handler mehr', async () => {
  expect(await afterTarget('before')).toEqual(['off'])
})

it('beendet bei Abschaltung direkt im Anschluss auch den gerade gestarteten Handler', async () => {
  expect(await afterTarget('during')).toEqual(['run', 'off', 'abort'])
})
