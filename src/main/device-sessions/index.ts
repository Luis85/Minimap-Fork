/** Sitzungen und Arbeitsordner des Kerns für gekoppelte Geräte. */
import type { CommandReceipt } from '../ports/remote-control'
import type { NativeSessions } from '../sessions'
import type { ContextGate } from '../work-contexts'
import type { RemoteSources as ShareSources } from '../remote-control'
import type { NativeItem, RemoteSources } from './sources'
import { directory } from './directory'

export { chatWorktrees } from './worktrees'
export type { RemoteSources } from './sources'

/** Die Fachdienste bleiben auf der Seite des Kerns. Erst das Token öffnet eine Sitzung am Tor. */
export function shareSources(sessions: NativeSessions, sources: RemoteSources, context?: ContextGate): ShareSources {
  // Alle Kopplungen und Neuverbindungen desselben Profils teilen die laufende Übergabe.
  const receipts = new Map<string, CommandReceipt>()
  const steering = new WeakSet<NativeItem>()
  const { host, devices, certificate, log } = sources
  return {
    host,
    devices,
    certificate,
    log,
    gate: {
      connect: (stopped) => ({
        ...directory(sessions, sources, () => !stopped.aborted, steering, context, stopped),
        receipts
      }),
      keepWatching: () => sources.list.keepWatching()
    }
  }
}
