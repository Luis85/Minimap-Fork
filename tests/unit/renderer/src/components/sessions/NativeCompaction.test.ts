import { afterEach, expect, it } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { parse } from 'valibot'
import { mountWithApp } from '@tests/unit/mount'
import { createFakeApi } from '@tests/unit/fake-api'
import { native } from '@src/shared/contract/native'
import { nativeSnapshot, type NativeSnapshot } from '@src/shared/sessions/native-session'
import type { NativeCapabilities } from '@src/shared/sessions/native-provider'
import type { CompactionRecord } from '@src/shared/sessions/native-compaction'
import NativeCompaction from '@src/renderer/src/components/sessions/NativeCompaction.vue'

// Native Verdichtung im Kontext-Popover (M15, Ticket 71): nur mit nachgewiesener Fähigkeit und
// zulässigem Zustand, sonst die Sperre als Wort; die Fortsetzung bleibt daneben erreichbar.

const sessionId = 'ec678d71-042f-4024-ad50-21a833240cd1'
const free = parse(nativeSnapshot, {
  sessionId,
  phase: 'free',
  sequence: 3,
  accountId: 'local',
  providerId: 'fake',
  threadId: 'thread',
  lastRun: null
})
const running = parse(nativeSnapshot, {
  ...free,
  phase: 'active',
  runId: 'r',
  config: { cwd: '/repo', model: 'm', effort: null, profile: 'read-only' },
  pending: []
})
const capabilities = (proven: boolean) =>
  ({
    version: '1',
    models: [],
    profiles: ['read-only'],
    features: proven ? { 'compaction-request': 'confirmed', 'compaction-completion': 'confirmed' } : {}
  }) as NativeCapabilities
const done: CompactionRecord = {
  id: 'observed-2',
  trigger: 'provider',
  state: 'completed',
  at: Date.UTC(2026, 11, 18, 12),
  before: { used: 900, limit: 1000, origin: 'reported' }
}

const mounted: { unmount(): void }[] = []
afterEach(() => {
  for (const view of mounted.splice(0)) view.unmount()
})

function mount(snapshot: NativeSnapshot, proven: boolean, extra: { observing?: boolean } = {}) {
  const api = createFakeApi()
  api.answer(native.compactions, () => ({ value: [done] }))
  const view = mountWithApp(NativeCompaction, {
    language: 'de',
    api,
    props: { snapshot, capabilities: capabilities(proven), ...extra },
    slots: { default: '<button class="continue">In neuem Chat fortsetzen</button>' }
  })
  mounted.push(view.wrapper)
  return view
}

it('nennt ohne nachgewiesene Fähigkeit die fehlende Verdichtung und lässt die Fortsetzung frei', async () => {
  const { wrapper, api } = mount(free, false)
  await flushPromises()
  expect(wrapper.find('.status').text()).toBe('Native Verdichtung nicht verfügbar')
  expect(wrapper.find('button.compact').attributes('disabled')).toBeDefined()
  expect(wrapper.find('button.continue').exists()).toBe(true)
  await wrapper.find('button.compact').trigger('click')
  expect(api.native.compact).not.toHaveBeenCalled()
})

it.each([
  ['laufender Arbeit', running, {}, 'Verdichtung gesperrt · Arbeit läuft'],
  ['Beobachterrolle', free, { observing: true }, 'Verdichtung gesperrt · Beobachterzugriff']
])('sperrt bei %s mit dem Grund als Wort', async (_name, snapshot, extra, text) => {
  const { wrapper } = mount(snapshot, true, extra)
  await flushPromises()
  expect(wrapper.find('.status').text()).toBe(text)
  expect(wrapper.find('button.compact').attributes('disabled')).toBeDefined()
})

it('zeigt das Protokoll mit Herkunft und unbekannter Folgemessung und sendet genau einen Auftrag', async () => {
  const { wrapper, api } = mount(free, true)
  await flushPromises()
  expect(wrapper.find('.log').text()).toContain('Anbieter · Abgeschlossen · 90 % → Unbekannt')
  let release: () => void = () => {}
  const requested: CompactionRecord = { id: 'c1', trigger: 'requested', state: 'requested', at: 2 }
  api.answer(native.compact, () => new Promise((resolve) => (release = () => resolve({ value: [done, requested] }))))
  // Der Hauptprozess liest danach dasselbe Protokoll.
  api.answer(native.compactions, () => ({ value: [done, requested] }))
  const button = wrapper.find('button.compact')
  await button.trigger('click')
  await button.trigger('click')
  release()
  await flushPromises()
  expect(api.native.compact).toHaveBeenCalledTimes(1)
  expect(wrapper.find('.status').text()).toBe('Verdichtung gesperrt · Verdichtung angefordert')
  expect(wrapper.find('.log li').text()).toContain('Auftrag · Angefordert')
})

it('meldet eine abgelehnte Anfrage, ohne sie zu wiederholen', async () => {
  const { wrapper, api } = mount(free, true)
  await flushPromises()
  api.answer(native.compact, () => ({ reason: 'unsupported' }))
  await wrapper.find('button.compact').trigger('click')
  await flushPromises()
  expect(wrapper.find('[role="alert"]').text()).toBe('Verdichtung nicht angefordert')
  expect(api.native.compact).toHaveBeenCalledTimes(1)
})
