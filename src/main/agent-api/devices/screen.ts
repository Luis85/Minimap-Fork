/** Eine Freigabe teilt die Fassungen unter ihren Geräten. Nur der Strom liest den Bildschirm. */
import type { RemoteView } from '../../../shared/remote'
import type { Session } from '../../../shared/session'
import type { OpenEnvironment } from '../../ports/window-registry'
import type { Sessions } from '../../sessions'
import type { Terminals } from '../../terminal'
import type { StreamSource } from '../operation-stream'
import { terminalAccess } from './terminal'
import { createStateSource } from '../../page/state-source'

type DeviceTerminal = ReturnType<ReturnType<typeof terminalAccess>> & {
  screen(): StreamSource<RemoteView, RemoteView>
}

export function terminalService(
  sources: Parameters<typeof terminalAccess>[0] & {
    terminals: Pick<Terminals, 'observeOutput'>
    list: Pick<Sessions, 'onListed'>
  },
  target: (id: string) => { session: Session; environment: OpenEnvironment } | undefined
) {
  // Pro Terminal nur ein Wecker. Auch Tasten ohne Echo verbrauchen die angezeigte Fassung.
  const updates = new Map<Session['id'], ReturnType<typeof observe>>()
  const access = terminalAccess(
    sources,
    async () => undefined,
    (id) => updates.get(id)?.schedule()
  )
  function observe(id: Session['id'], root: OpenEnvironment['path'], identity: string | undefined) {
    const changes = createStateSource<[]>()
    let count = 0
    let timer: ReturnType<typeof setTimeout> | undefined
    function schedule() {
      if (timer !== undefined) return
      timer = setTimeout(() => {
        timer = undefined
        changes.emit()
      }, 120)
    }
    const output = sources.terminals.observeOutput(id, schedule)
    // Auch ohne weitere PTY-Ausgabe kann die Session enden oder auf eine Antwort warten.
    const listed = sources.list.onListed((path) => {
      if (path === root) schedule()
    })
    return {
      root,
      identity,
      schedule,
      subscribe(refresh: () => void) {
        const listener = changes.on(refresh)
        count++
        let stopped = false
        return {
          dispose() {
            if (stopped) return
            stopped = true
            listener.dispose()
            if (--count > 0) return
            if (updates.get(id)?.schedule === schedule) updates.delete(id)
            clearTimeout(timer)
            output?.dispose()
            listed.dispose()
          }
        }
      }
    }
  }
  return (id: string, current: () => boolean): DeviceTerminal | undefined => {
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
    const terminal = access(session, environment, active)
    return {
      ...terminal,
      screen() {
        let seq = 0
        let sent: number | undefined
        const attached = () => sources.terminals.terminalForInput(session.id)?.identity
        const original = attached()
        async function snapshot() {
          if (attached() !== original) throw new Error('gone')
          const value = await terminal.read()
          if (!value?.terminal || !active() || attached() !== original) throw new Error('gone')
          // Auch wenn das Tippen gerade endet und kein Echo kommt, ein bedienbares Bild nachreichen.
          if (!value.terminal.interactive) updates.get(session.id)?.schedule()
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
                  if (!stopped && (!result.value.terminal?.interactive || sent !== result.value.sequence)) {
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
            // observeOutput bleibt an die ursprüngliche PTY gebunden, auch bei gleicher Sessionkennung.
            let shared = updates.get(session.id)
            if (!shared || shared.identity !== original || shared.root !== environment.path) {
              shared?.schedule()
              shared = observe(session.id, environment.path, original)
              updates.set(session.id, shared)
            }
            const listener = shared.subscribe(() => void refresh())
            return {
              dispose() {
                stopped = true
                listener.dispose()
              }
            }
          }
        }
      }
    }
  }
}
