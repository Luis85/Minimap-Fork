import { expect, it, vi } from 'vitest'
import { createEventSink } from '@src/main/page/event-sink'
import { localEvents } from '@src/main/page/local-events'
import { agentActivations } from '@src/main/settings/agent-activations'
import { createSettingsLayer } from '@src/main/settings/layer'
import { absolutePath } from '@src/shared/brands'
import { AGENT_ACTIVATIONS, agentActivationSettings } from '@src/shared/setting-definitions/agent-activations'
import { localPlace, memorySettingValues } from '@tests/fakes/setting-values'

const folder = absolutePath('/projekt')
const other = absolutePath('/anderes')
const owner = { kind: 'owner', environment: folder } as const
const entry = { revision: 'a0'.repeat(32), level: 'see' } as const

function setup(store = memorySettingValues()) {
  const log = { error: vi.fn(), info: vi.fn() }
  const local = localEvents(log.error)
  const sink = createEventSink({ boot: 'test', now: () => 0, outlets: [local] })
  const events = { publish: sink.publish, on: local.on }
  const layer = createSettingsLayer({ definitions: agentActivationSettings, store, events, log })
  return { store, layer, activations: agentActivations(layer) }
}

it('hält die Stufen über Neustarts getrennt und entfernt nur den genannten Eintrag', async () => {
  const { activations, store } = setup()
  const changed = vi.fn()
  const stop = activations.watch(changed)
  await Promise.all([activations.set(owner, 'alice', entry), activations.set(owner, 'bob', entry)])
  expect(changed.mock.calls).toEqual([[folder], [folder]])
  stop()
  expect(await activations.set(owner, 'alice', undefined)).toEqual({ ok: true })
  expect(changed).toHaveBeenCalledTimes(2)
  const next = setup(store).activations
  expect(next.current(folder, 'alice')).toBeUndefined()
  expect(next.current(folder, 'bob')).toEqual(entry)
  expect(next.current(other, 'bob')).toBeUndefined()
})

it('liest nur die lokale Ablage und prüft nach Änderungen neu', async () => {
  const { activations, store } = setup()
  const value = { 'agent:alice': entry }
  await store.writeProject({ folder, owner: 'core' }, AGENT_ACTIVATIONS, value)
  expect(activations.current(folder, 'alice')).toBeUndefined()
  store.write(localPlace(folder), AGENT_ACTIVATIONS, value)
  expect(activations.current(folder, 'alice')).toEqual(entry)
  store.breakPlace(localPlace(folder), 'corrupt')
  expect(activations.current(folder, 'alice')).toBeUndefined()
})

it('lehnt andere Aufrufer, fehlende Umgebung und die Kennung gewöhnlicher Sessions ab', async () => {
  const { activations, layer } = setup()
  for (const kind of ['core', 'minimap-agent', 'plugin', 'external', 'device'] as const) {
    const reply = await layer.set(AGENT_ACTIVATIONS, { 'agent:alice': entry }, { folder, caller: { kind } })
    expect(reply).toEqual({ reason: 'not-allowed' })
  }
  expect(await activations.set({ kind: 'owner' }, 'alice', entry)).toEqual({ reason: 'not-allowed' })
  expect(await activations.set(owner, 'minimap', entry)).toEqual({ reason: 'invalid' })
  expect(activations.current(folder, 'alice')).toBeUndefined()
})

it('gibt eine ungespeicherte Änderung nicht als wirksam zurück', async () => {
  const { activations, store } = setup()
  store.failWrites('io')
  expect(await activations.set(owner, 'alice', entry)).toEqual({ reason: 'failed' })
  expect(activations.current(folder, 'alice')).toBeUndefined()
})
