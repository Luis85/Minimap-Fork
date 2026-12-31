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
import { agentsOfProject } from './inbox'
import type { RemoteTarget } from './visible-sessions'

type InboxChats = Parameters<typeof agentsOfProject>[0]
interface AssignParts {
  sources: { sessionAgents: SessionAgents; inboxChats: InboxChats }
  targetOf: (id: string) => RemoteTarget | undefined
  /** Ob das Handy diese Session noch sehen darf. */
  allowed: (target: RemoteTarget) => Promise<boolean>
  /** Ob das Projekt ein Fenster hat. */
  isOpen: (root: AbsolutePath) => boolean
  /** Ob die Freigabe noch läuft. */
  current: () => boolean
}

export function agentSessions({ sources, targetOf, allowed, isOpen, current }: AssignParts) {
  const store = sources.sessionAgents
  const agentsIn = agentsOfProject(sources.inboxChats)
  const listeners = new Set<() => void>()

  /** Die Agenten je Projekt dieser Sessions. */
  async function agentsOf(roots: readonly AbsolutePath[]) {
    const read = new Map<AbsolutePath, NonNullable<Awaited<ReturnType<typeof agentsIn>>>>()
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
      const seen = await Promise.all(before.found.map((target) => allowed(target)))
      if (seen.includes(false)) return { reason: 'gone' }
      // Lösen geht auch, wenn sich die Inbox nicht lesen lässt.
      const roots = agent === undefined ? [] : before.found.map(({ environment }) => environment.path)
      const agents = await agentsOf(roots)
      if (!agents) return { reason: 'failed' }
      // Das Lesen dauert: Recht, Projekt und Sessions müssen danach noch gelten. Ab hier wartet nichts mehr, zwei Geräte
      // kommen also nacheinander dran.
      if (!authorized()) return { reason: 'gone' }
      const now = chosen(order)
      if ('reason' in now) return now
      const known = now.found.map(({ session, environment }) => ({
        key: identityOf(session),
        there: agents.get(environment.path)
      }))
      if (agent !== undefined) {
        if (known.some(({ there }) => !there?.open.has(agent))) return { reason: 'no-agent' }
        // Ein deaktivierter Agent behält seine Sessions, ein entfernter hält keine fest.
        const isTaken = known.some(({ key, there }) => {
          const owner = store.of(key)
          return owner !== undefined && owner !== agent && there?.all.has(owner)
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
