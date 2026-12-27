/** Eine Freigabe teilt die Fassungen unter ihren Geräten. Nur der Strom liest den Bildschirm. */
import type { RemoteView } from '../../../shared/remote'
import type { Session } from '../../../shared/session'
import type { OpenEnvironment } from '../../ports/window-registry'
import type { Sessions } from '../../sessions'
import type { Terminals } from '../../terminal'
import type { StreamSource } from '../operation-stream'
import { terminalAccess } from './terminal'

export type DeviceTerminal = ReturnType<ReturnType<typeof terminalAccess>> & {
  screen(): StreamSource<RemoteView, RemoteView>
}

export function terminalService(
  sources: Parameters<typeof terminalAccess>[0] & {
    terminals: Pick<Terminals, 'observeOutput'>
    list: Pick<Sessions, 'onListed'>
  },
  target: (id: string) => { session: Session; environment: OpenEnvironment } | undefined
) {
  const access = terminalAccess(sources, async () => undefined)
  return (
    id: string,
    current: () => boolean,
    allowed: () => Promise<boolean> = async () => true
  ): DeviceTerminal | undefined => {
    const row = target(id)
    if (!row || row.session.kind === 'native') return
    const { session, environment } = row
    const { cwd, model, providerId, account } = session
    const active = () => {
      const latest = target(id)
      if (!current() || !latest || latest.environment.path !== environment.path) return false
      const next = latest.session
      return (
        next.id === session.id &&
        next.kind !== 'native' &&
        next.status !== 'ended' &&
        next.cwd === cwd &&
        next.model === model &&
        next.providerId === providerId &&
        next.account === account
      )
    }
    const terminal = access(session, environment, active, allowed)
    return {
      ...terminal,
      screen() {
        let seq = 0
        let sent: number | undefined
        const attached = () => sources.terminals.terminalForInput(session.id)?.identity
        const original = attached()
        async function snapshot() {
          if (!(await allowed()) || !active()) throw new Error('gone')
          const value = await terminal.read()
          if (!value?.terminal || !(await allowed()) || !active() || attached() !== original) throw new Error('gone')
          return { seq: ++seq, value }
        }
        return {
          async snapshot() {
            const result = await snapshot()
            sent = result.value.sequence
            return result
          },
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
                  if (!stopped && sent !== result.value.sequence) {
                    sent = result.value.sequence
                    report(result)
                  }
                }
              } catch {
                if (!stopped) fail?.()
              } finally {
                reading = false
              }
            }
            const listener = sources.terminals.observeOutput(session.id, () => void refresh())
            // Auch ohne weitere PTY-Ausgabe kann die Session enden oder auf eine Antwort warten.
            const listed = sources.list.onListed((root) => {
              if (root === environment.path) void refresh()
            })
            return {
              dispose() {
                stopped = true
                listener?.dispose()
                listed.dispose()
              }
            }
          }
        }
      }
    }
  }
}
