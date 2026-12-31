/**
 * Welche Session zu welchem Agenten gehört (remote-control/535). Es ändert an ihr nichts: Es geht auch, wo das Handy nur
 * liest. Ob es den Agenten gibt, sagt die Inbox ihres eigenen Projekts; ein fremder kommt so nie an eine Session.
 */
import type { RemoteAssigned, RemoteAssignment } from '../../shared/remote/agent-sessions'
import { identityOf } from '../../shared/remote/rows'
import type { AbsolutePath } from '../../shared/brands'
import type { Session } from '../../shared/session'
import type { Disposable } from '../ports/disposable'
import type { SessionAgents } from '../ports/session-agents'
import type { RemoteTarget } from './visible-sessions'

interface AssignParts {
  store: SessionAgents
  targetOf: (id: string) => Pick<RemoteTarget, 'session' | 'environment'> | undefined
  /** Ob das Projekt ein Fenster hat. */
  isOpen: (root: AbsolutePath) => boolean
  /** Die Adressen der Agenten eines Projekts; `undefined`: gerade nicht zu lesen. */
  agentsIn: (root: AbsolutePath) => Promise<ReadonlySet<string> | undefined>
  /** Ob die Freigabe noch läuft. */
  current: () => boolean
}

export function agentSessions({ store, targetOf, isOpen, agentsIn, current }: AssignParts) {
  const listeners = new Set<() => void>()

  /** Die Agenten je Projekt dieser Sessions. */
  async function agentsOf(roots: readonly AbsolutePath[]) {
    const read = new Map<AbsolutePath, ReadonlySet<string>>()
    for (const root of new Set(roots)) {
      const agents = await agentsIn(root)
      if (!agents) return undefined
      read.set(root, agents)
    }
    return read
  }
  /** Die Sessions des Auftrags, alle in offenen Projekten, oder warum nicht. */
  function chosen({ session, more }: RemoteAssignment) {
    const targets = [...new Set([session, ...more])].map(targetOf)
    const found = targets.flatMap((target) => target ?? [])
    if (!current() || found.length < targets.length) return { reason: 'gone' } as const
    return found.every(({ environment }) => isOpen(environment.path)) ? { found } : ({ reason: 'closed' } as const)
  }

  return {
    of: (session: Session): string | undefined => store.of(identityOf(session)),
    async assign(order: RemoteAssignment, authorized: () => boolean): Promise<RemoteAssigned> {
      const { agent } = order
      const before = chosen(order)
      if ('reason' in before) return before
      const agents = await agentsOf(before.found.map(({ environment }) => environment.path))
      if (!agents) return { reason: 'failed' }
      // Das Lesen dauert: Recht, Projekt und Sessions müssen danach noch gelten. Ab hier wartet nichts mehr, zwei Geräte
      // kommen also nacheinander dran.
      if (!authorized()) return { reason: 'gone' }
      const now = chosen(order)
      if ('reason' in now) return now
      const known = now.found.map(({ session, environment }) => ({
        key: identityOf(session),
        there: agents.get(environment.path) ?? new Set<string>()
      }))
      if (agent !== undefined) {
        if (known.some(({ there }) => !there.has(agent))) return { reason: 'no-agent' }
        // Ein Agent, den es nicht mehr gibt, hält keine Session fest.
        const isTaken = known.some(({ key, there }) => {
          const owner = store.of(key)
          return owner !== undefined && owner !== agent && there.has(owner)
        })
        if (isTaken) return { reason: 'taken' }
      }
      const keys = known.map(({ key }) => key)
      if (!store.assign(keys, agent)) return { reason: 'failed' }
      listeners.forEach((listener) => listener())
      return {}
    },
    /** Die anderen Geräte laden ihre Liste neu. */
    onChanged(listener: () => void): Disposable {
      listeners.add(listener)
      return { dispose: () => void listeners.delete(listener) }
    }
  }
}
