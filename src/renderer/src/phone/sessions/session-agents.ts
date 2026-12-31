/** Welches Gespräch zu welchem Agenten gehört (remote-control/535), aus den Zeilen der Liste und den Agenten der Projekte. */
import type { InboxContact } from '../../../../shared/inbox-view'
import type { RemoteRow } from '../../../../shared/remote'
import type { ChatProject } from '../inbox/agent-chats'
import { treesOf, type ChatTree } from './tree'

/** Das Projekt einer Zeile; nur ein nativer Chat nennt dessen Kennung. */
export const projectOf = (row: RemoteRow, projects: readonly ChatProject[]): ChatProject | undefined =>
  projects.find(({ id, name }) => (row.projectId === undefined ? name === row.project : id === row.projectId))

/** Der Agent eines Gesprächs: der seines Anfangs, sonst einer seiner Zweige. Einen entfernten Agenten hat es nicht. */
export function agentOf({ root, members }: ChatTree, projects: readonly ChatProject[]): InboxContact | undefined {
  const contacts = projectOf(root, projects)?.contacts ?? []
  const known = ({ agent }: RemoteRow) => contacts.find(({ address }) => address === agent)
  return known(root) ?? members.map(known).find((contact) => contact !== undefined)
}

/** Die Gespräche dieses Projekts bei diesem Agenten; ohne `address` die, die zu keinem gehören. */
export const treesWith = (rows: readonly RemoteRow[], project: ChatProject, address?: string): ChatTree[] =>
  treesOf(rows).filter(
    (tree) => projectOf(tree.root, [project]) !== undefined && agentOf(tree, [project])?.address === address
  )
