/** Sitzungen und Arbeitsordner des Kerns für gekoppelte Geräte. */
import type { NativeSessions } from '../sessions'
import type { ContextGate } from '../work-contexts'
import type { RemoteSources as ShareSources } from '../remote-control'
import type { RemoteSources } from './sources'
import { directory } from './directory'

export { chatWorktrees } from './worktrees'
export type { RemoteSources } from './sources'

/** Die Fachdienste bleiben auf der Seite des Kerns. Erst das Token öffnet eine Sitzung am Tor. */
export function shareSources(sessions: NativeSessions, sources: RemoteSources, context?: ContextGate): ShareSources {
  const { host, devices, certificate, log } = sources
  return {
    host,
    devices,
    certificate,
    log,
    gate: {
      connect: (current) => directory(sessions, sources, current, context),
      keepWatching: () => sources.list.keepWatching()
    }
  }
}
