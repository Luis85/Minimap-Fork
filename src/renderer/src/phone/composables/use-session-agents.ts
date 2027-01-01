/** Gespräche an einen Agenten hängen und lösen (remote-control/535): immer ganz, mit allen Zweigen. */
import { shallowRef, type Ref } from 'vue'
import { ASSIGN_LIMIT } from '../../../../shared/remote/agent-sessions'
import type { RemoteRow } from '../../../../shared/remote'
import { assignAgent, type NotAssigned } from '../api/session-agents'
import type { ChatProject } from '../inbox/agent-chats'
import { agentOf, projectOf, treesWith } from '../sessions/session-agents'
import type { ChatTree } from '../sessions/tree'
import { useConnection } from './use-connection'

interface Around {
  rows: Readonly<Ref<readonly RemoteRow[] | undefined>>
  /** Die offenen Projekte mit ihren Agenten. */
  projects: Readonly<Ref<readonly ChatProject[]>>
  /** Lädt die Sessions neu. */
  refresh: () => Promise<unknown>
  /** Sagt über der Liste, warum es nicht ging. */
  refused: (reason: NotAssigned) => void
}

/** Die Kennungen in Aufträge geteilt, die der Rechner annimmt. Ein Gespräch bleibt beisammen, solange es in einen passt. */
function parcels(trees: readonly ChatTree[]): string[][] {
  const parts: string[][] = [[]]
  for (const { members } of trees) {
    const ids = members.map(({ id }) => id)
    if (parts.at(-1)!.length + ids.length > ASSIGN_LIMIT) parts.push([])
    for (const id of ids) {
      if (parts.at(-1)!.length === ASSIGN_LIMIT) parts.push([])
      parts.at(-1)!.push(id)
    }
  }
  return parts.filter((part) => part.length > 0)
}

export function useSessionAgents({ rows, projects, refresh, refused }: Around) {
  const { send } = useConnection()
  /** Ein Auftrag ist unterwegs. */
  const underway = shallowRef(false)

  /** Der Titel des Gesprächs, das zuletzt jemand löste, für Vorleser. */
  const released = shallowRef<string>()
  let before: Promise<unknown> = Promise.resolve()

  /** Ohne Grund ist es geschehen; ohne `agent` gehören sie danach zu keinem. Ein zweiter Auftrag wartet auf den ersten. */
  function assign(trees: readonly ChatTree[], agent?: string): Promise<NotAssigned | undefined> {
    const own = before.then(() => sent(trees, agent))
    before = own.catch(() => undefined)
    return own
  }
  async function sent(trees: readonly ChatTree[], agent?: string): Promise<NotAssigned | undefined> {
    underway.value = true
    released.value = undefined
    try {
      for (const [session, ...more] of parcels(trees)) {
        if (session === undefined) break
        const reason = await assignAgent(send, { session, more, ...(agent !== undefined && { agent }) })
        if (reason) return reason
      }
      return undefined
    } finally {
      await refresh()
      underway.value = false
    }
  }
  return {
    ...{ underway, released },
    projectOf: (row: RemoteRow) => projectOf(row, projects.value),
    agentOf: (tree: ChatTree) => agentOf(tree, projects.value),
    treesWith: (project: ChatProject, address?: string) => treesWith(rows.value ?? [], project, address),
    assign,
    /** `true`: Es gehört zu keinem mehr. */
    async release(tree: ChatTree): Promise<boolean> {
      const reason = await assign([tree])
      if (reason) refused(reason)
      else released.value = tree.root.title
      return !reason
    }
  }
}
