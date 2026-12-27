import { expect } from 'vitest'
import type { AgentApiGate } from '../../src/main/agent-api'
import { terminalService } from '../../src/main/remote-control/terminal-screens'
import type { AbsolutePath } from '../../src/shared/brands'
import { firstOf } from '../support/stream-reader'
import { fakePage } from '../fakes/connection'
import { sid } from '../fakes/session-id'

export const probeDevices = {
  recognize: (token: string) => (token === 'probe' ? { id: 'A', control: true, start: false } : undefined),
  onChange: () => () => {}
}

/** Geräteoperationen brauchen die Kopplung, sonst erreicht die Probe den Handler nicht.
 * Anstelle eines Fensters liefern die Ports ein offenes Projekt mit einem beschreibbaren Terminal. */
function paired(gate: AgentApiGate, environment: AbsolutePath) {
  const page = fakePage(1)
  const root = { path: environment, name: 'Test' }
  const listed = async () => ({ status: 'free', location: 'background' }) as const
  const line = '─'.repeat(30)
  let draft = ''
  const screen = async () => ({
    rows: [line, '❯ ' + draft, line].map((text) => ({ text, solid: text })),
    cursorRow: 1,
    cursorColumn: 2 + draft.length
  })
  const write = (value: string) => {
    draft = value.slice(6, -6)
    return true
  }
  return gate.forDevice('probe', {
    session: (id) => (id === 's1' ? environment : undefined),
    project: () => undefined,
    hasWindow: (path) => path === environment,
    terminal: terminalService(
      {
        list: {
          onListed: () => ({ dispose() {} }),
          listedNow: listed,
          listedAfresh: listed,
          sessionInEnvironment: async () => true
        },
        permitted: () => true,
        registry: { environmentPages: () => [{ page, environment: root }] },
        terminals: {
          terminalOwner: () => page,
          terminalForInput: () => ({ identity: 'pty', screen, write }),
          beginPrompt: () => true,
          endPrompt() {},
          isChanging: () => false,
          observeOutput: () => ({ dispose() {} })
        }
      },
      () => ({ session: { id: sid('s1'), cwd: environment, archived: false, lastActivity: 1 }, environment: root })
    )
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
  if (!stream) {
    const first = await firstOf((signal) => device.subscribe('remote.screen', { session: 's1' }, { signal }))
    expect(first).toHaveProperty('snapshot')
  }
  const reply = stream
    ? await firstOf((signal) => device.subscribe(operation, input, { signal }))
    : await device.call(operation, input)
  expect(reply).toHaveProperty(stream ? 'snapshot' : 'ok')
  return reply
}

export function deviceRows<T>(none: (input?: unknown) => T) {
  return {
    'devices.set-rights': none({ device: '0b7a1f52-6f0c-4b7e-9a55-3f1d2c4e5a60', control: true }),
    'devices.revoke': none({ device: '0b7a1f52-6f0c-4b7e-9a55-3f1d2c4e5a60' }),
    'remote.screen': none({ session: 's1' }),
    'remote.input#prompt': none({ session: 's1', kind: 'prompt', prompt: 'Test', sequence: 1 }),
    'remote.input#key': none({ session: 's1', kind: 'key', key: 'enter', sequence: 1 }),
    'remote.input#text': none({ session: 's1', kind: 'text', text: 'Test', sequence: 1 }),
    'devices.revoke-all': none(),
    'devices.accept-certificate': none({ fingerprint: 'AB:'.repeat(31) + 'AB' })
  }
}
