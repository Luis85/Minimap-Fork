/** Eine Freigabe teilt die Fassungen unter ihren Geräten. Nur der Strom liest den Bildschirm. */
import type { RemoteView } from '../../../shared/remote'
import type { Session } from '../../../shared/session'
import type { OpenEnvironment } from '../../ports/window-registry'
import type { Terminals } from '../../terminal'
import type { StreamSource } from '../operation-stream'
import { terminalAccess } from './terminal'

export type DeviceTerminal = ReturnType<ReturnType<typeof terminalAccess>> & {
  screen(): StreamSource<RemoteView, RemoteView>
}

export function terminalService(
  sources: Parameters<typeof terminalAccess>[0] & { terminals: Pick<Terminals, 'observeOutput'> },
  target: (id: string) => { session: Session; environment: OpenEnvironment } | undefined
) {
  const access = terminalAccess(sources, async () => undefined)
  return (id: string, current: () => boolean): DeviceTerminal | undefined => {
    const row = target(id)
    if (!row || row.session.kind === 'native') return
    const { session, environment } = row
    const terminal = access(session, environment, current)
    return {
      ...terminal,
      screen() {
        let seq = 0
        async function snapshot() {
          const value = await terminal.read()
          if (!value?.terminal || !current()) throw new Error('gone')
          return { seq: ++seq, value }
        }
        return {
          snapshot,
          subscribe(report, fail) {
            let reading = false
            let dirty = false
            let stopped = false
            async function refresh() {
              dirty = true
              if (reading) return
              reading = true
              try {
                while (dirty && !stopped) {
                  dirty = false
                  const result = await snapshot()
                  if (!stopped) report(result)
                }
              } catch {
                if (!stopped) fail?.()
              } finally {
                reading = false
              }
            }
            const listener = sources.terminals.observeOutput(session.id, () => void refresh())
            return {
              dispose() {
                stopped = true
                listener?.dispose()
              }
            }
          }
        }
      }
    }
  }
}
