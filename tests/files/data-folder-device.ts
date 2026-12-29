import { expect } from 'vitest'
import type { AgentApiGate } from '../../src/main/agent-api'
import type { AbsolutePath } from '../../src/shared/brands'
import { firstOf } from '../support/stream-reader'

const PROJECT = '72735b70-acda-4680-820c-de02ba3f46b4'

export const probeDevices = {
  recognize: (token: string) => (token === 'probe' ? { id: 'A', control: true, start: false } : undefined),
  onChange: () => () => {}
}

/** Geräteoperationen brauchen die Kopplung, sonst erreicht die Probe den Handler nicht.
 * Anstelle eines Fensters liefern die Ports ein offenes Projekt mit einem beschreibbaren Terminal. */
function paired(gate: AgentApiGate, environment: AbsolutePath) {
  return gate.forDevice('probe', {
    session: (id) => (id === 's1' ? environment : undefined),
    project: (id) => (id === PROJECT ? environment : undefined),
    projects: () => [{ id: PROJECT, name: 'Probe' }],
    hasWindow: (root) => root === environment,
    terminal: () => ({
      screen: () => ({
        snapshot: async () => ({
          seq: 1,
          value: {
            sequence: 1,
            status: 'free',
            writable: true,
            turns: [],
            terminal: { lines: ['Test'], row: 0, column: 0, interactive: true }
          }
        }),
        subscribe: () => ({ dispose() {} })
      }),
      send: async () => ({ value: true }),
      act: async () => ({ value: true })
    })
  })
}

export async function deviceAnswer(
  gate: AgentApiGate,
  environment: AbsolutePath,
  operation: string,
  input: unknown,
  stream: boolean
) {
  const device = paired(gate, environment)
  const reply = stream
    ? await firstOf((signal) => device.subscribe(operation, input, { signal }))
    : await device.call(operation, input)
  // Ohne offene Bitte endet die Entscheidung erst im Dienst; bis dorthin soll die Probe.
  if (operation === 'remote.decide-grant') expect(reply).toEqual({ reason: 'not-found' })
  else expect(reply).toHaveProperty(stream ? 'snapshot' : 'ok')
  return reply
}

export function deviceRows<T>(none: (input?: unknown) => T) {
  return {
    'devices.set-rights': none({ device: '0b7a1f52-6f0c-4b7e-9a55-3f1d2c4e5a60', control: true }),
    'devices.revoke': none({ device: '0b7a1f52-6f0c-4b7e-9a55-3f1d2c4e5a60' }),
    'remote.projects': none({}),
    'remote.grants': none({ project: PROJECT }),
    'remote.decide-grant': none({
      project: PROJECT,
      request: 'bitte',
      seen: 'a',
      decision: 'decline',
      confirmed: true
    }),
    'remote.screen': none({ session: 's1' }),
    'remote.input#prompt': none({ session: 's1', kind: 'prompt', prompt: 'Test', sequence: 1 }),
    'remote.input#key': none({ session: 's1', kind: 'key', key: 'enter', sequence: 1 }),
    'remote.input#text': none({ session: 's1', kind: 'text', text: 'Test', sequence: 1 }),
    'devices.revoke-all': none(),
    'devices.accept-certificate': none({ fingerprint: 'AB:'.repeat(31) + 'AB' })
  }
}
