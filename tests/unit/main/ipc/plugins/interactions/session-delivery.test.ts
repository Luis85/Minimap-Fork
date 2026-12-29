/** Q28, agent-harness/13: Nur im Prüfstand erteilt die Erweiterung ausdrücklich sessions.send. */
import { expect, it, vi } from 'vitest'
import * as v from 'valibot'
import type { AppFiles } from '@src/main/host'
import { composeInteractions } from '@src/main/ipc/plugins/interactions/parts'
import { Scope } from '@src/main/lifecycle'
import { interactionRequestSchema } from '@src/shared/interactions/mcp'
import { memoryAppData } from '@tests/fakes/app-data'
import { interactionProfileOf } from '@tests/fakes/interaction-profile'
import { createAgentApiGate } from '@src/main/agent-api'
import { turnHandlers } from '@src/main/agent-api/sessions/turns'
import { followDeliveries, type DeliveryGrant } from '@src/main/interaction-mcp'
import { sessionsSend } from '@src/shared/agent-api/operations/native-turns'
import type { OutstandingDelivery } from '@src/shared/interactions/delivery'
import { eventIdFrom, interactionIdFrom } from '@src/shared/interactions/ids'
import { pluginCalls, sessionReaders } from '@tests/fakes/session-readers'
import { sid } from '@tests/fakes/session-id'
import { U } from '@tests/support/agent-api-example'

function setup(...calls: string[]) {
  const readers = sessionReaders(U)
  const send = vi.spyOn(readers.native(), 'sendTurn')
  const gate = createAgentApiGate({
    ...pluginCalls(...calls),
    operations: [sessionsSend] as const,
    handlers: turnHandlers(readers),
    access: { check: vi.fn() }
  })
  const job: OutstandingDelivery = {
    interactionId: interactionIdFrom('frage')!,
    eventId: eventIdFrom('antwort')!,
    sessionId: sid('s1'),
    sequence: 1,
    kind: 'answer',
    attempts: 0,
    status: 'outstanding'
  }
  const life = new AbortController()
  const call = vi.fn(gate.forExtension('interactions').call)
  const grant: DeliveryGrant = {
    interactionId: job.interactionId,
    eventId: job.eventId,
    sessionId: job.sessionId,
    expectedSequence: 1,
    environment: U,
    signal: life.signal,
    call
  }
  const off = vi.fn()
  const onChange = vi.fn((_changed: (environment: string) => void) => off)
  const parts = {
    grant,
    enabled: vi.fn(() => true),
    deliveries: vi.fn(() => [job]),
    onChange,
    log: { error: vi.fn() }
  }
  return { job, grant, send, call, parts, off, life }
}

it('ohne ausdrückliche Freigabe weder Abonnement noch Zugriff auf den Speicher', () => {
  const { parts, call } = setup(sessionsSend.id)
  followDeliveries({ ...parts, grant: undefined })()
  expect(parts.onChange).not.toHaveBeenCalled()
  expect(parts.deliveries).not.toHaveBeenCalled()
  expect(call).not.toHaveBeenCalled()
})

it('erreicht die native Session über das Tor im Lesemodus, ohne die Antwort zu bestätigen', async () => {
  const { parts, job, send, off } = setup(sessionsSend.id)
  followDeliveries(parts)
  await vi.waitFor(() => expect(off).toHaveBeenCalledOnce())
  expect(send).toHaveBeenCalledOnce()
  expect(send).toHaveBeenCalledWith(
    U,
    expect.objectContaining({
      sessionId: job.sessionId,
      commandId: 'interaction:frage:antwort',
      expectedSequence: 1,
      prompt: expect.stringContaining('interactions_responses'),
      references: [],
      options: expect.objectContaining({ profile: 'read-only' })
    }),
    expect.objectContaining({ attended: false, by: 'plugin:interactions' })
  )
  expect(job.status).toBe('outstanding')
})

it('das Tor verweigert ohne erklärtes calls auch den freigegebenen Hinweis', async () => {
  const { parts, call, send, off } = setup()
  followDeliveries(parts)
  await vi.waitFor(() => expect(off).toHaveBeenCalledOnce())
  expect(await call.mock.results[0]!.value).toEqual({
    reason: 'no-access',
    detail: { docs: 'calls', rule: 'allowed_value' }
  })
  expect(send).not.toHaveBeenCalled()
})

it.each(['wartend', 'anderes Ereignis', 'neue Session', 'abgeschaltet', 'widerrufen'])('kein Ruf bei %s', (why) => {
  const { parts, job, call, life } = setup(sessionsSend.id)
  if (why === 'wartend') job.status = 'waiting'
  if (why === 'anderes Ereignis') job.eventId = eventIdFrom('neu')!
  if (why === 'neue Session') job.sessionId = sid('neu')
  if (why === 'abgeschaltet') parts.enabled.mockReturnValue(false)
  if (why === 'widerrufen') life.abort()
  followDeliveries(parts)()
  expect(call).not.toHaveBeenCalled()
  expect(parts.onChange).not.toHaveBeenCalled()
})

it.each(['Neuzuordnung', 'Widerruf', 'Dispose'])('bricht am Tor bei %s ab', async (why) => {
  const { parts, job, call, send, off, life } = setup(sessionsSend.id)
  const stop = followDeliveries(parts)
  if (why === 'Widerruf') life.abort()
  else if (why === 'Dispose') stop()
  else {
    job.sessionId = sid('neu')
    parts.onChange.mock.calls[0]![0](U)
  }
  expect(off).toHaveBeenCalledOnce()
  expect(await call.mock.results[0]!.value).toHaveProperty('reason')
  expect(send).not.toHaveBeenCalled()
})

/** Eine bereits angebotene, aber noch nicht bestätigte Antwort beim nächsten Start der Erweiterung. */
async function pendingAnswer() {
  const { grant, call, send } = setup(sessionsSend.id)
  const log = { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() }
  const life = new Scope(log)
  const profile = interactionProfileOf(memoryAppData().appData)
  const platform = { platform: { id: 'linux' } } as const
  let active = true
  const parts = { profile, appFiles: {} as AppFiles, log, own: life.own, runs: () => [], globalDefault: () => active }
  const first = composeInteractions(platform, parts)
  const caller = { environmentId: U, principal: 'codex', sessionId: grant.sessionId, runId: 'run' }
  const signal = new AbortController().signal
  const question = {
    id: 'layout',
    options: [
      { id: 'a', label: 'A' },
      { id: 'b', label: 'B' }
    ]
  }
  const content = { type: 'custom', package: 'fragen', question }
  const create = v.parse(interactionRequestSchema, { tool: 'create_interaction', input: { requestKey: 'k', content } })
  expect(await first.controller.call(caller, create, signal)).toHaveProperty('value')
  const interactionId = Object.values(first.controller.book().interactions)[0]!.id
  const answer = { eventId: grant.eventId, version: 1, kind: 'answer', payload: { layout: 'a' } }
  expect(first.controller.submit(interactionId, answer)).toHaveProperty('value')
  const wait = (afterSequence: number) =>
    v.parse(interactionRequestSchema, {
      tool: 'wait_for_response',
      input: { interactionId, afterSequence, waitMs: 30000 }
    })
  expect(await first.controller.call(caller, wait(0), signal)).toMatchObject({ value: { cursor: 1 } })
  first.controller.dispose()

  const onDefaultChange = vi.fn((_listener: () => void) => vi.fn())
  const { controller, settings } = composeInteractions(platform, {
    ...parts,
    deliveryGrant: { ...grant, interactionId },
    onDefaultChange
  })
  expect(call).toHaveBeenCalledOnce()
  const gateSignal = call.mock.calls[0]![2]!.signal!
  const disableDefault = () => {
    active = false
    onDefaultChange.mock.calls[0]![0]()
  }
  return { controller, caller, wait, settings, life, gateSignal, disableDefault, call, send }
}

it.each(['Warten', 'Umgebung aus', 'Vorgabe aus'])('zieht den Hinweis am Tor sofort zurück bei %s', async (why) => {
  const app = await pendingAnswer()
  const waitLife = new AbortController()
  try {
    expect(app.gateSignal.aborted).toBe(false)
    expect(app.settings.setChoice('/andere-umgebung', 'off')).toEqual({ ok: true })
    expect(app.gateSignal.aborted).toBe(false)
    if (why === 'Warten') {
      const waiting = app.controller.call(app.caller, app.wait(1), waitLife.signal)
      expect(app.controller.deliveries(U)[0]?.status).toBe('waiting')
      expect(app.gateSignal.aborted).toBe(true)
      waitLife.abort()
      await waiting
    } else if (why === 'Umgebung aus') {
      expect(app.settings.setChoice(U, 'off')).toEqual({ ok: true })
    } else app.disableDefault()
    expect(app.gateSignal.aborted).toBe(true)
    expect(await app.call.mock.results[0]!.value).toHaveProperty('reason')
    expect(app.send).not.toHaveBeenCalled()
    expect(app.controller.deliveries(U)[0]?.status).toBe('offered')
  } finally {
    waitLife.abort()
    app.life.dispose()
  }
})
