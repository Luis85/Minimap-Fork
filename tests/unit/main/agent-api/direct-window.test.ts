/** Eine Eingabe des Menschen muss vor jedem möglichen Ende der Seite im Profil sein (release/08). */
import * as v from 'valibot'
import { expect, it, vi } from 'vitest'
import { createAgentApiGate, type OperationHandler } from '@src/main/agent-api'
import { defineOperation } from '@src/shared/agent-api/define-operation'
import { absolutePath } from '@src/shared/brands'
import { counterStream } from '@tests/fakes/agent-stream'
import { codex, follow, owner } from '@tests/support/agent-api-example'
import { deferred } from '@tests/support/deferred'

const save = defineOperation({
  id: 'demo.save',
  useCase: 'test-the-gate',
  description: 'Records one input from the person at the window.',
  effect: 'write',
  needsApp: true,
  access: 'control',
  wholeProfile: true,
  callers: 'human',
  directWindow: true,
  input: v.strictObject({ text: v.string() }),
  output: v.strictObject({ text: v.string() }),
  reasons: {}
})

type Handler = OperationHandler<typeof save>
const input = { text: 'erste Eingabe' }
const page = { caller: owner, input, operation: save.id }

function setup(scope: Handler['scope'] = ({ caller }) => ({ environment: caller.environment, pageIncluded: true })) {
  const values: string[] = []
  const check = vi.fn(() => ({ ok: true, level: 'control' }) as const)
  const target = vi.fn(scope)
  const run: Handler['run'] = async ({ input }) => {
    values.push(input.text)
    return { ok: true, value: input }
  }
  const gate = createAgentApiGate({
    operations: [save] as const,
    handlers: { [save.id]: { scope: target, run } },
    access: { check }
  })
  return { gate, target, values, check }
}

it('schreibt bei sofortigem Ziel im selben Aufruf, auch ohne Umgebung und ohne Zwischenantwort', async () => {
  const { values, gate, check } = setup()
  const stop = new AbortController()
  const first = gate.forWindow.answer({ ...page, signal: stop.signal })
  const following = { text: 'Folgeeingabe' }
  const next = gate.forWindow.answer({ ...page, caller: { kind: 'owner' }, input: following, signal: stop.signal })
  stop.abort()
  expect(values).toEqual([input.text, following.text])
  expect(check).not.toHaveBeenCalled()
  await expect(first).resolves.toEqual({ ok: true, value: input })
  await expect(next).resolves.toEqual({ ok: true, value: following })
})

it('gewährt weder anderen Aufrufern noch fremden Zielen oder fehlerhaften Eingaben eine Abkürzung', async () => {
  const { gate, target, values } = setup(() => ({ environment: absolutePath('/v'), pageIncluded: true }))
  await expect(gate.answer({ ...page, caller: codex })).resolves.toEqual({ reason: 'human-only' })
  await expect(gate.forWindow.answer({ ...page, input: { text: 1 } })).resolves.toMatchObject({
    reason: 'invalid-input'
  })
  expect(target).not.toHaveBeenCalled()
  await expect(gate.forWindow.answer(page)).resolves.toMatchObject({ reason: 'outside-scope' })
  expect(values).toEqual([])
})

it('schreibt weder bei abgebrochener Anfrage noch nach Abbruch während der Zielbestimmung', async () => {
  const now = setup()
  await expect(now.gate.forWindow.answer({ ...page, signal: AbortSignal.abort() })).resolves.toHaveProperty('reason')
  expect(now.values).toEqual([])
  const wait = deferred<void>()
  const started = deferred<void>()
  const later = setup(async ({ caller }) => {
    started.resolve()
    await wait.promise
    return { environment: caller.environment, pageIncluded: true }
  })
  const end = new AbortController()
  const writing = later.gate.forWindow.answer({ ...page, signal: end.signal })
  await started.promise
  end.abort()
  wait.resolve()
  await expect(writing).resolves.toHaveProperty('reason')
  expect(later.values).toEqual([])
})

it('öffnet bei Abbruch direkt nach einem asynchron ermittelten Ziel keinen Strom mehr', async () => {
  const started = deferred<void>()
  const target = deferred<{ environment: typeof owner.environment; pageIncluded: boolean }>()
  const open = vi.fn(async () => counterStream())
  const grant = () => ({ ok: true, level: 'control' }) as const
  const gate = createAgentApiGate({
    operations: [follow] as const,
    handlers: {
      [follow.id]: {
        scope() {
          started.resolve()
          return target.promise
        },
        open
      }
    },
    access: { check: grant, peek: grant, onChange: () => ({ dispose() {} }) }
  })
  const stop = new AbortController()
  const pending = gate.forWindow.subscribe({ operation: follow.id, caller: owner, input: {}, signal: stop.signal })
  await started.promise
  target.resolve({ environment: owner.environment, pageIncluded: true })
  queueMicrotask(() => stop.abort())
  const result = await pending
  if ('reason' in result) throw new Error(result.reason)
  const messages = []
  for await (const item of result) messages.push(item)
  expect(messages).toEqual([{ ended: true }])
  expect(open).not.toHaveBeenCalled()
})
