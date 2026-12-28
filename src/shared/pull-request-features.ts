/**
 * Zu welchen Features ein Pull Request gehört (remote-control/324), eine Regel für alle, die es wissen wollen. Es gilt das
 * Feld `features` seiner Akte, die Namen der Bereichsordner; eine leere Liste heißt „bewusst keinem“. Fehlt das Feld,
 * gelten die Bereiche der verknüpften Tickets. Fließtext wird nie gedeutet.
 */
import type { PullRequest } from './pull-requests'
import { featureFolderOf } from './workflow/paths'

type Assigned = Pick<PullRequest, 'features' | 'tickets'>

const nameIn = (folder: string) => folder.split('/').at(-1) ?? ''

/** Die Bereiche dieser Tickets, jeder einmal; damit legt Minimap eine neue Akte an. */
export function featureNamesOf(tickets: readonly string[]): string[] {
  return [...new Set(tickets.map((ticket) => nameIn(featureFolderOf(ticket))).filter(Boolean))]
}

/**
 * Die Ordner der Features, jeder einmal. `root`: der Ordner des Backlogs, in dem die Namen der Akte liegen. `known`: die
 * Ordner, die es gibt; ein anderer Name bleibt in der Akte stehen, zählt aber nicht.
 */
export function featureFoldersOf(pull: Assigned, root: string, known?: ReadonlySet<string>): string[] {
  const folders = pull.features?.map((name) => (root ? `${root}/${name}` : name)) ?? pull.tickets.map(featureFolderOf)
  return [...new Set(folders)].filter((folder) => !known || known.has(folder))
}

/** Dieselben als Kennungen (`Feature.id`); ein Ticket außerhalb dieses Backlogs gehört hier zu keinem. */
export const featureIdsOf = (pull: Assigned, root: string): string[] =>
  featureFoldersOf(pull, root).flatMap((folder) => {
    const name = nameIn(folder)
    return name && folder === (root ? `${root}/${name}` : name) ? [name] : []
  })
