import { createStateSource } from '@src/main/page/state-source'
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
    changes: createStateSource<[]>(),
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
    policy: { allows: (_, use) => use.autonomous === true },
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
it('stoppt nur den angezeigten Lauf und meldet dafür keinen Erfolg', async () => {
  const { service, target, latest, publish } = setup()
  service.order(root, { kind: 'run', ...target })
  const stop = { kind: 'stop', ...target, run: latest()!.id } as const
  service.order(root, stop)
  await vi.advanceTimersByTimeAsync(1)
  expect(latest()?.status).toBe('interrupted')
  expect(publish).not.toHaveBeenCalled()
  service.order(root, { kind: 'run', ...target })
  expect(service.order(root, stop)).toEqual({ reason: 'conflict' })
  await vi.advanceTimersByTimeAsync(1)
  expect(latest()?.status).toBe('done')
  service.dispose()
})
it('behält beim Bearbeiten das Protokoll und entfernt es mit der Routine', async () => {
  const { service, target, ticket, prompts } = setup()
  const saved = first(service.order(root, { kind: 'save', previous: target, config: { ...config, enabled: false } }))
  ticket(root)
  expect(prompts).toHaveLength(0)
  const next = { id: saved.id, revision: saved.revision }
  for (let i = 0; i < 11; i++) {
    service.order(root, { kind: 'run', ...next })
    await vi.advanceTimersByTimeAsync(1)
  }
  const edited = first(service.order(root, { kind: 'save', previous: next, config }))
  expect(edited.runs).toHaveLength(10)
  expect(edited.runs[0]?.revision).toBe(next.revision)
  expect(service.order(root, { kind: 'remove', id: edited.id, revision: edited.revision })).toEqual({ rows: [] })
  service.dispose()
})
