/** Anbieter und Ordner vor einem nativen Start (sessions/80). */
import { sessionReaders } from '../fakes/session-readers'
import type { OperationRow, gateOver as openGate } from './data-folder-operations'
import { SECRET_NAME, SECRET_TEXT } from './data-folder-world'

const GATE_CALLERS = ['minimap-agent', 'external'] as const
const none = (input: unknown): OperationRow => ({ files: 'none', input })

export function nativeRows(gateOver: typeof openGate): Readonly<Record<string, OperationRow>> {
  return {
    'providers.connection': none({ provider: 'codex' }),
    'providers.runtime': none({ provider: 'codex' }),
    'providers.capabilities': none({ provider: 'codex' }),
    'native.discover': none({ session: '11111111-1111-4111-8111-111111111111' }),
    'native.folder-files': {
      files: 'rule',
      probe: () => {
        const file = 'src/' + SECRET_NAME + '.ts'
        return {
          stored: { [file]: SECRET_TEXT },
          callers: GATE_CALLERS,
          call(world, caller) {
            const readers = sessionReaders(world.environment, [world.entry(file)])
            return gateOver(world, { sessionReaders: { ...readers, files: world.files } }).answer(
              'native.folder-files',
              { provider: 'codex' },
              caller as (typeof GATE_CALLERS)[number]
            )
          }
        }
      }
    },
    'native.folder-skills': none({ provider: 'codex' }),
    'native.folders': none({})
  }
}
