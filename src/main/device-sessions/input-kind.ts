/** Womit ein Gerät in eine Session schreibt: als Chat, über den Bildschirm ihres Terminals oder gar nicht. */
import type { RemoteSources } from './sources'
import type { remoteSessions, RemoteTarget } from './visible-sessions'

interface KindParts {
  sources: Pick<RemoteSources, 'terminals' | 'registry'>
  remote: Pick<ReturnType<typeof remoteSessions>, 'isOpen'>
  targetOf: (id: string) => RemoteTarget | undefined
  writable: (target: RemoteTarget) => boolean
}

export function inputKind({ sources: { terminals, registry }, remote, targetOf, writable }: KindParts) {
  /** Ein Fenster dieses Projekts hält das Terminal, und es nimmt gerade Eingaben an. */
  function takesKeys({ session, environment }: RemoteTarget): boolean {
    const owner = terminals.terminalOwner(session.id)
    if (!owner || owner.isClosed() || terminals.isChanging(session.id)) return false
    const isHere = registry
      .environmentPages()
      .some((one) => one.page.id === owner.id && one.environment.path === environment.path)
    return isHere && !!terminals.terminalForInput(session.id)
  }
  return (id: string) => {
    const row = targetOf(id)
    // Gleich nach dem Start der App fragt das Handy nach seinem offenen Chat, bevor jemand die Liste las (154).
    if (!row || row.open !== remote.isOpen(row.environment.path)) return 'refresh'
    if (!writable(row)) return undefined
    if (row.session.kind === 'native') return 'native'
    return takesKeys(row) ? 'screen' : undefined
  }
}
