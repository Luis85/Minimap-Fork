import { expect, vi } from 'vitest'
import { createAgentApiGate } from '@src/main/agent-api'
import { deviceWriteOperations, deviceWriteHandlers } from '@src/main/agent-api/devices/write-sessions'
import { absolutePath } from '@src/shared/brands'
import { nativeAccess, type DeviceOrder } from '@src/main/device-sessions/native-chat'
import { startNative } from '@src/main/sessions'
import { catalogueTexts } from '@src/shared/prompts/text-of'
import type { NativeProfile } from '@src/shared/sessions/native-values'
import { setup } from './native-session-setup'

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
  const steering = new WeakSet<typeof item>()
  const access = { open: true, connected: true, paired: true }
  const expired = vi.fn()
  function device(id: string) {
    const order: DeviceOrder = { id, valid: () => access.paired, expired }
    return nativeAccess(
      steering,
      registry,
      item,
      () => access.open && access.connected,
      catalogueTexts('de'),
      isCredential,
      undefined,
      order
    )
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
    writer: (_id, current, order) =>
      nativeAccess(steering, registry, item, current, catalogueTexts('de'), isCredential, undefined, order)
  })
  return { ...parts, connection, access, expired, phone: device('eins'), second: device('zwei'), begin, finish }
}
