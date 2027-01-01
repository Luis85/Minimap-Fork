/**
 * Womit die Chats verknüpft sind, die an einem Agenten hängen (remote-control/536): jedes Ziel einmal, dazu ein Chat, der
 * es trägt. Sessions im Terminal haben keine eigenen Verknüpfungen, die das Handy lesen könnte.
 */
import type { AbsolutePath } from '../../shared/brands'
import type { RemoteAgentLink } from '../../shared/remote/about'
import { linkKey } from '../../shared/sessions/chat-links'
import type { Session } from '../../shared/session'
import type { RemoteAbouts } from '../ports/remote-control'
import type { ChatLinks } from './chat-links'
import type { NativeItem } from './sources'
import type { RemoteTarget } from './visible-sessions'

export interface AgentChats {
  /** `checked`: ein offenes Projekt, das das Handy sehen darf. */
  projects: { checked(id: string): Promise<{ path: AbsolutePath } | undefined> }
  /** Die Sessions eines Projekts, die das Handy sehen darf. */
  remote: { collect(root: AbsolutePath): Promise<ReadonlyMap<string, RemoteTarget>> }
  owners: { of(session: Session): string | undefined }
  /** Die Kennung einer Session, die das Handy schon kennt. */
  knownId: (session: Session) => string | undefined
}
interface Chats {
  chatAt: (target: RemoteTarget) => NativeItem | undefined
  links: Pick<ChatLinks, 'ofEach'>
}

export const agentLinks =
  ({ projects, remote, owners, knownId }: AgentChats, { chatAt, links }: Chats): RemoteAbouts['ofAgent'] =>
  async (project, address) => {
    const root = (await projects.checked(project))?.path
    if (!root) return undefined
    const own = [...(await remote.collect(root)).values()].flatMap((target) => {
      const id = owners.of(target.session) === address ? knownId(target.session) : undefined
      const item = id === undefined ? undefined : chatAt(target)
      return id !== undefined && item ? [{ id, item }] : []
    })
    const read = await links.ofEach(own.map(({ item }) => item))
    if (!read || !(await projects.checked(project))) return undefined
    const found = new Map<string, RemoteAgentLink>()
    read.forEach((all, at) => {
      for (const { by: _by, was: _was, ...link } of all) {
        const known = found.get(linkKey(link))
        // Arbeitet einer der Chats daran, führt der Weg über ihn.
        if (!known || (link.working && !known.working)) found.set(linkKey(link), { ...link, session: own[at]!.id })
      }
    })
    return { links: [...found.values()] }
  }
