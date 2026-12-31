import { afterEach, expect, it, vi } from 'vitest'
import * as v from 'valibot'
import { createRoutines } from '@src/main/device-sessions'
import { absolutePath, eventIdOf } from '@src/shared/brands'
import type { CoreEvent } from '@src/shared/contract/events'
import type { RoutineConfig, RoutineReply } from '@src/shared/remote/routines'
import { instanceId } from '@src/shared/sessions/provider-target'

const root = absolutePath('/work/demo')
const config: RoutineConfig = {
  name: 'Summary',
  prompt: 'Summarise',
  input: 'Notes',
  agent: '',
  trigger: 'ticket.created',
  time: '09:00',
  enabled: true
}
function first(reply: RoutineReply) {
  if (!('rows' in reply) || !reply.rows[0]) throw new Error(JSON.stringify(reply))
  return reply.rows[0]
}
function setup(settings = config) {
  vi.useFakeTimers()
  let content: Record<string, unknown> | undefined
  let fail = false
  let hear: (event: CoreEvent) => void = () => {}
  const prompts: string[] = []
  const publish = vi.fn()
  const stop = vi.fn()
  const service = createRoutines({
    file: {
      read: () => ({ ok: true, value: content }),
      update(change) {
        if (fail) return { ok: false, reason: 'io' }
        content = JSON.parse(JSON.stringify(change(content)))
        return { ok: true }
      }
    },
    open: () => [root],
    closed: async () => false,
    agents: () => undefined,
    accounts: { of: () => v.parse(instanceId, 'claude'), hold: async () => undefined, stopIn: () => undefined },
    assistants: () => ({
      current: () => true,
      async run(_root, input, check) {
        prompts.push(input.prompt)
        return check('Answer')
      }
    }),
    lease: (_id, work) => work(),
    policy: { allows: () => true },
    events: { publish },
    feed: {
      every(handler) {
        hear = handler
        return stop
      }
    }
  })
  const { id, revision } = first(service.order(root, { kind: 'save', config: settings }))
  const target = { id, revision }
  const latest = () => first(service.order(root, { kind: 'list' })).runs[0]
  const ticket = (environment: string) =>
    hear({
      name: 'ticket.created',
      id: eventIdOf('boot', 1),
      at: Date.now(),
      payload: { environment, ticket: 'notes.md' }
    })
  return {
    service,
    target,
    latest,
    ticket,
    publish,
    prompts,
    stop,
    failWrite: () => {
      fail = true
    }
  }
}
afterEach(() => vi.useRealTimers())
it('grenzt Projekte ab, startet einmal und meldet nur die Kennungen des gespeicherten Ergebnisses', async () => {
  const { service, target, latest, ticket, publish, prompts, stop } = setup()
  ticket('/other')
  expect(latest()).toBeUndefined()
  ticket(root)
  expect(latest()?.status).toBe('running')
  expect(service.order(root, { kind: 'run', ...target })).toEqual({ reason: 'conflict' })
  await vi.advanceTimersByTimeAsync(1)
  expect(prompts).toHaveLength(1)
  expect(prompts[0]).toContain('notes.md')
  expect(prompts[0]).toContain('Notes')
  expect(latest()).toMatchObject({ status: 'done', result: 'Answer' })
  expect(publish).toHaveBeenCalledWith('routine.completed', {
    environment: root,
    routine: target.id,
    run: latest()?.id
  })
  service.dispose()
  expect(stop).toHaveBeenCalledOnce()
})
it('startet zur Ortszeit nur einmal und achtet die Pause', async () => {
  const { service, target, prompts } = setup({ ...config, trigger: 'daily' })
  vi.setSystemTime(new Date(2026, 1, 1, 8, 59, 59))
  await vi.advanceTimersByTimeAsync(60000)
  expect(prompts).toHaveLength(1)
  service.order(root, { kind: 'toggle', ...target })
  vi.setSystemTime(new Date(2026, 1, 2, 8, 59, 59))
  await vi.advanceTimersByTimeAsync(60000)
  expect(prompts).toHaveLength(1)
  expect(service.order(root, { kind: 'remove', ...target })).toEqual({ reason: 'conflict' })
  service.dispose()
})
it('ersetzt ein fehlendes Profil nicht still durch den Standard', async () => {
  const { service, target, latest, publish, prompts } = setup({ ...config, agent: 'missing' })
  service.order(root, { kind: 'run', ...target })
  await vi.advanceTimersByTimeAsync(1)
  expect(latest()?.status).toBe('blocked')
  expect(prompts).toHaveLength(0)
  expect(publish).not.toHaveBeenCalled()
  service.dispose()
})
it('meldet ohne gespeichertes Ergebnis keinen Erfolg', async () => {
  const { service, target, publish, failWrite } = setup()
  service.order(root, { kind: 'run', ...target })
  failWrite()
  await vi.advanceTimersByTimeAsync(1)
  expect(publish).not.toHaveBeenCalled()
  service.dispose()
})
