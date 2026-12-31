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

export function useSessionAgents({ rows, projects, refresh, refused }: Around) {
  const { send } = useConnection()
  /** Ein Auftrag ist unterwegs. */
  const underway = shallowRef(false)

  /** Ohne Grund ist es geschehen; ohne `agent` gehören sie danach zu keinem. */
  async function assign(trees: readonly ChatTree[], agent?: string): Promise<NotAssigned | undefined> {
    if (underway.value) return undefined
    underway.value = true
    try {
      const ids = trees.flatMap(({ members }) => members.map(({ id }) => id))
      for (let from = 0; from < ids.length; from += ASSIGN_LIMIT) {
        const [session, ...more] = ids.slice(from, from + ASSIGN_LIMIT)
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
    underway,
    projectOf: (row: RemoteRow) => projectOf(row, projects.value),
    agentOf: (tree: ChatTree) => agentOf(tree, projects.value),
    treesWith: (project: ChatProject, address?: string) => treesWith(rows.value ?? [], project, address),
    assign,
    /** `true`: Es gehört zu keinem mehr. */
    async release(tree: ChatTree): Promise<boolean> {
      const reason = await assign([tree])
      if (reason) refused(reason)
      return !reason
    }
  }
}
