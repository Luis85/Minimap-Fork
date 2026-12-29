import { expect, vi } from 'vitest'
import { jsonHeldMessages } from '@src/main/adapters/app-data/held-messages'
import { createAgentApiGate } from '@src/main/agent-api'
import { deviceWriteOperations, deviceWriteHandlers } from '@src/main/agent-api/devices/write-sessions'
import { absolutePath } from '@src/shared/brands'
import { remoteArrivals } from '@src/main/device-sessions/arrivals'
import { messageQueue } from '@src/main/device-sessions/message-queue'
import { nativeAccess } from '@src/main/device-sessions/native-chat'
import type { NativeItem } from '@src/main/device-sessions/sources'
import type { DeviceMessage, DeviceOrder } from '@src/main/ports/device-orders'
import type { NativeSessions } from '@src/main/sessions'
import { startNative } from '@src/main/sessions'
import { catalogueTexts } from '@src/shared/prompts/text-of'
import type { NativeProfile } from '@src/shared/sessions/native-values'
import { memoryAppData } from '@tests/fakes/app-data'
import { setup } from './native-session-setup'

/** Ein Chat für Geräte, ohne Ideen, Weckungen und Einträge. */
export function deviceAccess(
  registry: NativeSessions,
  item: NativeItem,
  isCredential = async (_path: string) => false
) {
  const waiting = messageQueue({
    heldMessages: jsonHeldMessages(memoryAppData().appData),
    log: { info: () => {}, warn: () => {}, error: () => {} }
  })
  const arrivals = remoteArrivals()
  const parts = {
    ...{ promptText: catalogueTexts('de'), files: {}, publisher: {}, links: {}, waiting, arrivals },
    ...{ readsImages: async () => undefined, wakes: { viewOf: () => ({}) } },
    mentions: { resolve: async () => ({ value: { items: [], named: [] } }) },
    ...{ goesOn: () => false, held: async () => false, pathsAllowed: async () => true, served: false, isCredential }
  }
  function open(current: () => boolean, order?: DeviceOrder) {
    const { send, ...access } = nativeAccess(registry, item, current, { ...parts, order } as never)
    const deliver = (prompt: string, sequence: number, message: DeviceMessage = { mayStart: () => true }) =>
      send(prompt, sequence, message)
    return { ...access, send: deliver, steer: deliver }
  }
  return { open, waiting }
}

/** `isCredential`: ob eine Datei Zugangsdaten enthält (agenten-zugriff/73); ohne Angabe keine. `control`: „Zusatzrechte“. */
export async function chat({ isCredential = async (_path: string) => false, control = false } = {}) {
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
  const { open, waiting } = deviceAccess(registry, item, isCredential)
  const access = { open: true, connected: true, paired: true, approves: true }
  const expired = vi.fn()
  function device(id: string) {
    const order: DeviceOrder = { id, valid: () => access.paired, approves: () => access.approves, expired }
    return open(() => access.open && access.connected, order)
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
    devices: {
      recognize: (id) => (access.paired ? { id, control, start: false } : undefined),
      onChange: () => () => {}
    },
    operations: deviceWriteOperations,
    handlers: deviceWriteHandlers,
    access: { check: vi.fn() }
  })
  const connection = gate.forDevice('eins', {
    session: () => absolutePath('/a'),
    project: () => undefined,
    hasWindow: () => access.open,
    writer: (_id, current, order) => open(current, order)
  })
  return {
    ...parts,
    waiting,
    connection,
    access,
    expired,
    phone: device('eins'),
    second: device('zwei'),
    begin,
    finish
  }
}
