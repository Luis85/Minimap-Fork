/** Die PTY hat einen eigenen Weg. Hier schreibt das Gerät als Besitzer in eine native Session (agenten-zugriff/61). */
import { expect, it, vi } from 'vitest'
import { createAgentApiGate } from '@src/main/agent-api'
import { deviceWriteOperations, deviceWriteHandlers } from '@src/main/agent-api/devices/write-sessions'
import { writeClient } from '@src/main/agent-api/device-write-client'
import { absolutePath } from '@src/shared/brands'
import { nativeAccess, type DeviceOrder } from '@src/main/device-sessions/native-chat'
import { startNative } from '@src/main/sessions'
import { catalogueTexts } from '@src/shared/prompts/text-of'
import type { NativeProfile } from '@src/shared/sessions/native-values'
import { testSessions } from '@tests/fakes/native-app-data'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import { fakePage } from '@tests/fakes/connection'
import { nativePrompts } from '@src/main/app/workflow-native-delivery'
import { setup } from './native-session-setup'

async function chat() {
  const parts = await setup()
  const { item, registry, provider, draft, sessionId } = parts
  provider.capabilities = async () => ({
    value: {
      version: '1',
      models: [{ id: 'm', efforts: ['low'], defaultEffort: 'low' }],
      profiles: ['approval', 'read-only', 'workspace', 'full'],
      features: {
        stream: 'confirmed',
        sandbox: 'confirmed',
        'file-approval': 'confirmed',
        'command-approval': 'confirmed',
        'workspace-write': 'confirmed',
        bypass: 'confirmed'
      }
    }
  })
  const access = { open: true, connected: true, paired: true }
  const expired = vi.fn()
  function device(id: string) {
    const order: DeviceOrder = { id, valid: () => access.paired, expired }
    return nativeAccess(registry, item, () => access.open && access.connected, catalogueTexts('de'), undefined, order)
  }
  async function begin(profile: NativeProfile = 'read-only', by = 'interactive') {
    const input = { ...draft, commandId: String(item.snapshot.sequence), options: { ...draft.options, profile } }
    expect(await startNative(item, input, { current: () => true, by })).toHaveProperty('value')
    if (item.snapshot.phase !== 'active') throw Error('Kein Lauf')
    return item.snapshot.runId
  }
  function finish() {
    if (item.snapshot.phase !== 'active') throw Error('Kein Lauf')
    provider.report(sessionId, { kind: 'completed', runId: item.snapshot.runId })
  }
  const gate = createAgentApiGate({
    devices: { recognize: (id) => ({ id, control: false, start: false }), onChange: () => () => {} },
    operations: deviceWriteOperations,
    handlers: deviceWriteHandlers,
    access: { check: vi.fn() }
  })
  const connection = gate.forDevice('eins', {
    session: () => absolutePath('/a'),
    project: () => undefined,
    hasWindow: () => true,
    writer: (_id, current, order) => nativeAccess(registry, item, current, catalogueTexts('de'), undefined, order)
  })
  return { ...parts, connection, access, expired, phone: device('eins'), second: device('zwei'), begin, finish }
}

it('startet den ersten Auftrag im Lesemodus, selbst wenn ein anderes Profil zuerst angeboten wird', async () => {
  const { phone, start } = await chat()
  const shown = (await phone.read())!
  expect(shown.writable).toBe(true)
  expect(await phone.send('Hallo', shown.sequence)).toEqual({ value: true })
  expect(start.mock.calls[0]![0].config.profile).toBe('read-only')
})

it.each(['read-only', 'approval', 'workspace', 'full'] as const)(
  'übernimmt nach %s nur ein beaufsichtigtes Rechnerprofil',
  async (profile) => {
    const { phone, start, begin, finish, connection } = await chat()
    await begin(profile)
    finish()
    const { sequence } = (await phone.read())!
    const message = { session: 's', sequence, prompt: 'Weiter' }
    expect(await connection.call('sessions.send', { ...message, profile: 'full' })).toHaveProperty(
      'reason',
      'invalid-input'
    )
    expect(await connection.call('sessions.send', message)).toHaveProperty('ok', true)
    expect(start.mock.calls[1]![0].config.profile).toBe(profile === 'approval' ? 'approval' : 'read-only')
  }
)

it.each(['workspace', 'full'] as const)(
  'weist einen Auftrag im laufenden Profil %s mit und ohne Lenken sofort ab',
  async (profile) => {
    const { phone, provider, begin, finish, start } = await chat()
    await begin(profile)
    const { sequence, writable } = (await phone.read())!
    expect(writable).toBe(false)
    expect(await phone.send('Nein', sequence)).toEqual({ reason: 'unsuited' })
    const steer = vi.fn(async () => ({ value: true as const }))
    provider.steer = steer
    expect(await phone.steer('Nein', sequence)).toEqual({ reason: 'unsuited' })
    expect(await phone.send('Nein', sequence)).toEqual({ reason: 'unsuited' })
    finish()
    expect(start).toHaveBeenCalledTimes(1)
    expect(steer).not.toHaveBeenCalled()
  }
)

it.each(['agent:hans', 'client:git', 'plugin:auto'])(
  'lenkt nicht in einen Lauf von %s, übernimmt aber beim Unterbrechen',
  async (by) => {
    const { phone, provider, begin, start } = await chat()
    const runId = await begin('read-only', by)
    const steer = vi.fn(async () => ({ value: true as const }))
    provider.steer = steer
    const { sequence, writable } = (await phone.read())!
    expect(writable).toBe(false)
    expect(await phone.send('Nein', sequence)).toEqual({ reason: 'busy' })
    expect(await phone.steer('Nein', sequence)).toEqual({ reason: 'busy' })
    expect(steer).not.toHaveBeenCalled()
    const stop = { decision: 'interrupt' as const, id: 's', sequence, runId }
    expect(await phone.act(stop)).toEqual({ value: true })
    expect(await phone.act(stop)).toEqual({ reason: 'changed' })
    expect(await phone.send('Eigener Lauf', (await phone.read())!.sequence)).toEqual({ value: true })
    expect(start).toHaveBeenCalledTimes(2)
  }
)

it('bindet ans letzte Lenken, nicht an laufende Textausgabe, und ergänzt die Laufkennung selbst', async () => {
  const { phone, second, provider, begin, sessionId, item } = await chat()
  const runId = await begin()
  provider.steer = vi.fn(async ({ text }: { text: string }) => {
    provider.report(sessionId, { kind: 'steered', runId, text })
    return { value: true as const }
  })
  const { sequence } = (await phone.read())!
  provider.report(sessionId, { kind: 'text-delta', runId, text: 'Mehr' })
  expect(await phone.steer('Weiter', sequence)).toEqual({ value: true })
  expect(provider.steer).toHaveBeenCalledWith({ runId, sessionId, text: 'Weiter' })
  expect(await second.steer('Alt', sequence)).toEqual({ reason: 'changed' })
  const now = (await second.read())!
  await item.steer({ sessionId, runId, text: 'Fenster' })
  expect(await second.send('Alt', now.sequence)).toEqual({ reason: 'changed' })
  expect(provider.steer).toHaveBeenCalledTimes(2)
})

it('merkt bei fehlendem Lenken auch nach Schließen des Fensters vor und liefert nach der Textausgabe', async () => {
  const { phone, second, provider, begin, finish, sessionId, ownership, access, start, expired } = await chat()
  const runId = await begin()
  const { sequence, writable } = (await phone.read())!
  expect(writable).toBe(true)
  expect(await phone.steer('Direkt', sequence)).toEqual({ reason: 'unsuited' })
  provider.report(sessionId, { kind: 'text-delta', runId, text: 'Mehr' })
  const reserve = vi.spyOn(ownership, 'request')
  const one = phone.send('Eins', sequence)
  const two = second.send('Zwei', sequence)
  await vi.waitFor(() => expect(reserve).toHaveBeenCalledTimes(2))
  access.open = false
  access.connected = false
  finish()
  expect(await one).toEqual({ value: true })
  finish()
  expect(await two).toEqual({ value: true })
  expect(start.mock.calls.map(([input]) => input.prompt)).toEqual(['Test', 'Eins', 'Zwei'])
  expect(expired).not.toHaveBeenCalled()
})

it('verwirft nach dem Widerruf nur den vorgemerkten Auftrag und gibt die Reservierung frei', async () => {
  const { phone, begin, finish, access, start, expired, ownership, item, draft } = await chat()
  await begin()
  const reserve = vi.spyOn(ownership, 'request')
  const pending = phone.send('Nicht senden', (await phone.read())!.sequence)
  await vi.waitFor(() => expect(reserve).toHaveBeenCalledOnce())
  access.paired = false
  finish()
  expect(await pending).toEqual({ reason: 'gone' })
  expect(expired).toHaveBeenCalledOnce()
  expect(
    await startNative(item, { ...draft, commandId: 'two', prompt: 'Fenster' }, { current: () => true })
  ).toHaveProperty('value')
  expect(start.mock.calls.map(([input]) => input.prompt)).toEqual(['Test', 'Fenster'])
})

it('merkt einen Fensterauftrag im Lauf des Geräts in derselben Reservierung vor', async () => {
  const { phone, item, draft, finish, start, ownership } = await chat()
  expect(await phone.send('Gerät', (await phone.read())!.sequence)).toEqual({ value: true })
  const reserve = vi.spyOn(ownership, 'request')
  const next = startNative(item, draft, { current: () => true })
  expect(reserve).toHaveBeenCalledWith(draft.sessionId, 'interactive')
  finish()
  expect(await next).toHaveProperty('value')
  expect(start.mock.calls.map(([input]) => input.prompt)).toEqual(['Gerät', 'Test'])
})

it('lässt die erste Antwort an einer Rückfrage gelten und nimmt die zweite vom Gerät nicht an', async () => {
  const { phone, item, provider, sessionId, begin } = await chat()
  const runId = await begin()
  provider.report(sessionId, {
    kind: 'requested',
    runId,
    request: { kind: 'question', requestId: 'q', actionId: 'a', subject: 'Weiter?' }
  })
  const { sequence } = (await phone.read())!
  const state = item.snapshot
  if (state.phase !== 'active') throw Error('Kein Lauf')
  const { requestId, actionId, subject } = state.pending[0]!
  const answered = vi.spyOn(provider, 'answer')
  expect(await item.answer({ sessionId, runId, requestId, actionId, subject, decision: 'reply', text: 'Ja' })).toEqual({
    value: true
  })
  expect(await phone.act({ id: 's', sequence, runId, requestId, actionId, decision: 'reply', text: 'Nein' })).toEqual({
    reason: 'changed'
  })
  expect(answered).toHaveBeenCalledOnce()
})

it('beendet bei einem Neustart eine Vormerkung ohne gespeicherten Auftrag', async () => {
  const { phone, registry, data, begin, ownership, start } = await chat()
  await begin()
  const reserve = vi.spyOn(ownership, 'request')
  const waiting = phone.send('Nur im Speicher', (await phone.read())!.sequence)
  await vi.waitFor(() => expect(reserve).toHaveBeenCalledOnce())
  registry.dispose()
  expect(await waiting).toHaveProperty('reason')
  expect(start).toHaveBeenCalledOnce()
  expect(JSON.stringify(data.read('native-sessions.json'))).not.toContain('Nur im Speicher')
})

it('behält beim Unterbrechen des eigenen Laufs einen bereits angenommenen Auftrag des zweiten Geräts', async () => {
  const { phone, second, begin, ownership, start } = await chat()
  const runId = await begin()
  const reserve = vi.spyOn(ownership, 'request')
  const { sequence } = (await phone.read())!
  const waiting = second.send('Danach', sequence)
  await vi.waitFor(() => expect(reserve).toHaveBeenCalledOnce())
  expect(await phone.act({ decision: 'interrupt', id: 's', sequence, runId })).toEqual({ value: true })
  expect(await waiting).toEqual({ value: true })
  expect(start.mock.calls.map(([input]) => input.prompt)).toEqual(['Test', 'Danach'])
})

it('merkt bei einem Adapter ohne Unterstützung in dieser Version den Auftrag vor', async () => {
  const { phone, begin, ownership, provider, finish, start, connection } = await chat()
  await begin()
  provider.steer = async () => ({ reason: 'unsupported' })
  const reserve = vi.spyOn(ownership, 'request')
  const waiting = writeClient(connection, () => 'sessions.steer').send('s', 'Danach', (await phone.read())!.sequence)
  await vi.waitFor(() => expect(reserve).toHaveBeenCalledOnce())
  finish()
  expect(await waiting).toEqual({ value: true })
  expect(start.mock.calls.map(([input]) => input.prompt)).toEqual(['Test', 'Danach'])
})

it('prüft vor dem letzten Versand den Zugang erneut und behält die Reservierung nach Trennung bis zum Turnende', async () => {
  const { phone, access, begin, finish, ownership, start, item } = await chat()
  await begin()
  const reserve = vi.spyOn(ownership, 'request')
  const waiting = phone.send('Vorgemerkt', (await phone.read())!.sequence)
  await vi.waitFor(() => expect(reserve).toHaveBeenCalledOnce())
  access.connected = false
  finish()
  expect(await waiting).toEqual({ value: true })
  expect(item.writer()).toBe('interactive')
  finish()
  expect(item.writer()).toBeUndefined()
  expect(start).toHaveBeenCalledTimes(2)
})

it.each(['client:fremd', 'agent:zweiter', 'plugin:analyse'])(
  'behält nach einem Leselauf von %s und einem Neustart die letzte Wahl am Rechner',
  async (by) => {
    const { begin, finish, registry, provider, folders, data, sessionId } = await chat()
    await begin('read-only')
    finish()
    await begin('approval')
    finish()
    await begin('read-only', by)
    finish()
    await registry.shutdown()
    registry.dispose()
    const next = fakeNativeProvider()
    next.capabilities = provider.capabilities
    const resumed = testSessions(data, next, folders)
    const found = resumed.find(absolutePath('/a'), sessionId)
    if ('reason' in found) throw Error(found.reason)
    expect(await found.value.resume()).toHaveProperty('value')
    const start = vi.spyOn(next, 'start')
    const phone = nativeAccess(resumed, found.value, () => true, catalogueTexts('de'))
    expect(await phone.send('Weiter', (await phone.read())!.sequence)).toEqual({ value: true })
    expect(start.mock.calls[0]![0].config.profile).toBe('approval')
  }
)

it('übernimmt für den bestätigten Workflow die Wahl am Rechner auch nach der Begrenzung am Gerät', async () => {
  const { begin, finish, registry, item, start, phone, sessionId } = await chat()
  await begin('workspace')
  finish()
  expect(await phone.send('Lies', (await phone.read())!.sequence)).toEqual({ value: true })
  expect(start.mock.calls[1]![0].config.profile).toBe('read-only')
  finish()
  const request = {
    environment: item.entry.environment,
    page: fakePage(1),
    prompt: 'Weiter',
    target: 'selected:' + sessionId,
    readOnly: false,
    reuse: { level: 'full' as const, nodeId: 'task', runId: 'run', invocationId: 1 },
    stillAllowed: async () => true
  }
  const workflow = nativePrompts(registry, 'posix')
  expect(
    await workflow.reuse(
      item,
      request,
      request.prompt,
      () => true,
      async () => true
    )
  ).toEqual({ sessionId })
  expect(start.mock.calls[2]![0].config.profile).toBe('workspace')
})

it('lässt die Wahl am Rechner bei einer eindeutigen Ablehnung durch den Anbieter unverändert', async () => {
  const { begin, finish, start, phone, item, draft } = await chat()
  await begin('approval')
  finish()
  start.mockResolvedValueOnce({ reason: 'unsupported' })
  expect(await startNative(item, draft, { current: () => true })).toHaveProperty('reason', 'unsupported')
  expect(await phone.send('Weiter', (await phone.read())!.sequence)).toEqual({ value: true })
  expect(start.mock.calls[2]![0].config.profile).toBe('approval')
})

it('sichert bei einem älteren Stand die bisherige Wahl vor dem ersten fremden Auftrag', async () => {
  const { begin, finish, item, phone, start } = await chat()
  await begin('approval')
  finish()
  delete item.entry.ownerOptions
  await begin('read-only', 'client:fremd')
  finish()
  expect(await phone.send('Weiter', (await phone.read())!.sequence)).toEqual({ value: true })
  expect(start.mock.calls[2]![0].config.profile).toBe('approval')
})
