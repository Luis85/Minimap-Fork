/** Nur der direkte Aufruf aus dem Fenster erreicht das Ziel einer Rückmeldung (release/08). */
import * as v from 'valibot'
import { expect, it, vi } from 'vitest'
import { callerScope, createContributedOperations, type FeedbackService } from '@src/main/agent-api'
import { holderOf } from '@src/shared/agent-api/caller'
import { AGENT_OPERATIONS } from '@src/shared/agent-api/catalog'
import { defineOperation } from '@src/shared/agent-api/define-operation'
import { expectNoEvent } from '@tests/fakes/event-sink'
import { codex, ownAgent, owner, U } from '@tests/support/agent-api-example'
import { deviceStock, pairOne } from '@tests/support/device-stock'
import { feedbackExamples } from '@tests/support/feedback-examples'
import { events } from '../access-register.testutil'
import { atGate, home, operations, project } from './window-access.testutil'

const ownRun = { ...ownAgent, run: { provider: 'claude', workdir: U, runId: 'lauf' } } as const
const missing = { reason: 'no-caller' } as const
const denied = { reason: 'no-access' }
const ids = operations.map(({ id }) => id)

it('führt genau die neun Rückmeldungen im gemeinsamen Katalog nur für das direkte Fenster', () => {
  const entries = AGENT_OPERATIONS.filter(({ id }) => id.startsWith('feedback.'))
  expect(entries).toHaveLength(9)
  expect(ids.toSorted()).toEqual(Object.keys(feedbackExamples).sort())
  for (const operation of operations) {
    expect(entries).toContain(operation)
    expect(operation).toMatchObject({
      callers: 'human',
      directWindow: true,
      wholeProfile: true,
      access: 'control',
      needsApp: true
    })
    expect(operation).not.toHaveProperty('mcpTool')
    expect(v.is(operation.input, feedbackExamples[operation.id]), operation.id).toBe(true)
  }
})

const outer = defineOperation({
  id: 'demo.forward',
  useCase: 'test-the-gate',
  description: 'Forwards the request.',
  effect: 'write',
  access: 'control',
  needsApp: true,
  wholeProfile: true,
  input: v.strictObject({ operation: v.string(), input: v.unknown() }),
  output: v.unknown(),
  reasons: {}
})

function workflow() {
  const contributed = createContributedOperations([outer])
  contributed.add({
    extension: { id: 'workflow', calls: ids },
    handlers: {
      [outer.id]: {
        scope: callerScope,
        async run({ call, input }) {
          const request = v.parse(outer.input, input)
          return { ok: true, value: await call?.(request.operation, request.input) }
        }
      }
    }
  })
  return contributed
}

async function setup() {
  const { devices } = deviceStock()
  await devices.start()
  const token = await pairOne(devices)
  const id = devices.list()[0]!.id
  expect(await devices.setRights(id, { control: true, start: true })).toEqual({ ok: true })
  const device = { kind: 'device', id, control: true, start: true } as const
  const targets = { project: vi.fn(() => U), session: vi.fn(() => U), hasWindow: vi.fn(() => true) }
  const box = atGate({ devices, contributed: workflow() })
  for (const caller of [ownAgent, codex]) box.access.grant(holderOf(caller), U, 'control', 'app')
  const paired = box.gate.forDevice(token, targets)
  return { ...box, device, targets, paired }
}

function watchService(service: FeedbackService) {
  return [
    vi.spyOn(service.drafts, 'list'),
    vi.spyOn(service.drafts, 'read'),
    vi.spyOn(service.drafts, 'remove'),
    vi.spyOn(service, 'saveInput'),
    vi.spyOn(service, 'prepareRestart'),
    vi.spyOn(service, 'restart'),
    vi.spyOn(service, 'preview'),
    vi.spyOn(service, 'publish'),
    vi.spyOn(service, 'reconcile')
  ]
}

async function expectForwardingDenied(
  gate: ReturnType<typeof atGate>['gate'],
  request: { operation: string; input: unknown }
) {
  const forward = { operation: outer.id, input: request }
  const refused = { ok: true, value: denied }
  for (const caller of [home, project]) expect(await gate.forWindow.answer({ caller, ...forward })).toEqual(refused)
  for (const caller of [ownAgent, ownRun, codex]) expect(await gate.answer({ caller, ...forward })).toEqual(refused)
}

it.each(ids)('%s sperrt fremde Aufrufer auch bei voller Stufe vor der Zielsuche', async (operation) => {
  const { gate, handlers, access, targets, paired, device, consent, github, service, ref } = await setup()
  const submit = await consent(home)
  const examples = {
    ...feedbackExamples,
    'feedback.preview': ref,
    'feedback.publish': submit,
    'feedback.reconcile': ref
  }
  const input = examples[operation]
  const request = { operation, input }
  const calls = watchService(service)
  const scope = vi.spyOn(handlers[operation], 'scope')
  const run = vi.spyOn(handlers[operation], 'run')
  const check = vi.spyOn(access, 'check')
  const before = access.current()
  const visible = (caller: Parameters<typeof gate.available>[0]) => gate.available(caller).map(({ id }) => id)
  for (const caller of [home, project]) expect(visible(caller)).toContain(operation)
  for (const caller of [ownAgent, ownRun, codex]) {
    expect(visible(caller)).not.toContain(operation)
    expect(await gate.answer({ caller, ...request })).toEqual({ reason: 'human-only' })
  }
  expect(visible(missing)).not.toContain(operation)
  expect(await gate.answer({ caller: missing, ...request })).toEqual(missing)
  expect(visible(device)).not.toContain(operation)
  expect(await paired.call(operation, input)).toEqual(denied)
  for (const target of Object.values(targets)) expect(target).not.toHaveBeenCalled()
  for (const environment of [U, null]) {
    expect(visible({ kind: 'plugin', id: 'workflow', environment: environment ?? undefined })).not.toContain(operation)
    expect(await gate.forExtension('workflow').call(operation, input, { environment })).toEqual(denied)
  }
  expect(check).not.toHaveBeenCalled()

  await expectForwardingDenied(gate, request)
  expect(scope).not.toHaveBeenCalled()
  expect(run).not.toHaveBeenCalled()

  for (const caller of [owner, { kind: 'owner' }] as const)
    expect(await gate.forWindow.answer({ caller, ...request })).toEqual({ reason: 'no-window' })
  for (const method of calls) expect(method).not.toHaveBeenCalled()
  expect(access.current()).toEqual(before)
  expect(access.overview(U).requests).toEqual([])
  expectNoEvent(events, 'access.requested')
  expect(github.account).toHaveBeenCalledOnce()
  expect(github.create).not.toHaveBeenCalled()
  expect(github.find).not.toHaveBeenCalled()
})
