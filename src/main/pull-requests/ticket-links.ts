/**
 * Tickets mit Pull Requests verknüpfen und lösen (remote-control/530). Die Liste steht im Feld `tickets` der Akte auf dem
 * Rechner; hier geht nichts ins Netz, und kein Ticket ändert sich. Ein Vorgang nimmt mehrere Pull Requests, jeder mit
 * eigenem Ergebnis: Was bei einem nicht geht, hält die anderen nicht auf, und an ihm selbst ändert sich dann nichts.
 */
import { childEntry, type AbsolutePath, type EntryPath } from '../../shared/brands'
import type { TicketLinkOrder, TicketLinkProblem, TicketLinkResult } from '../../shared/pull-request-ticket-links'
import type { PullRequest } from '../../shared/pull-requests'
import { ticketLocation } from '../../shared/workflow/markdown'
import { relativePath } from '../../shared/workflow/paths'
import { agentView, type PathCaller } from '../ports/data-folder'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { RepositoryView } from '../ports/repository-view'
import { persist } from './files'
import { lockedBy } from './place'
import { pullRequestSeen } from './seen-pull-request'
import { pruneSelection, recordItem, remember } from './state'
import { open, type PrParts, type Workspace } from './workspace'

interface Asking {
  parts: Pick<PrParts, 'files'>
  caller: PathCaller
  view: RepositoryView
  /** Der Ordner des Backlogs, in dem `bereich/nummer` liegt. */
  backlog: string
}
type Refusal = Extract<TicketLinkResult, { reason: string }>
type Found = { path: string } | { problem: TicketLinkProblem['problem']; paths?: string[] }

/** `#428` und `428` meinen die Nummer bei der Plattform, alles andere die Kennung der Akte. */
function pullNamed(items: readonly PullRequest[], name: string): PullRequest | undefined {
  const own = items.find(({ id }) => id === name)
  const number = Number(/^#?(\d{1,10})$/.exec(name)?.[1])
  if (own || !number) return own
  const numbered = items.filter(({ platform }) => platform?.number === number)
  return numbered.length === 1 ? numbered[0] : undefined
}

/** Ob `path` das genannte Ticket ist; `ref` ist sein Pfad oder `bereich/nummer`. */
function names(ref: string, path: string): boolean {
  // Ein Name aus der Akte gilt, wie er dasteht, auch wenn Windows ihn nicht kennt.
  if (ref === path || relativePath(ref) === path) return true
  const [, feature, number] = /^([^/\s]+)\/(\d{1,6})$/.exec(ref.trim()) ?? []
  const at = ticketLocation(path)
  return !!at && at.feature === feature && Number(at.number) === Number(number)
}

const one = (paths: string[], none: Found = { problem: 'unknown' }): Found =>
  paths.length > 1 ? { problem: 'ambiguous', paths } : paths[0] === undefined ? none : { path: paths[0] }

/** Sucht Tickets zuerst in der Arbeitskopie des Pull Requests, dann im geöffneten Ordner. */
function finder(files: EnvironmentFiles, folders: readonly AbsolutePath[], backlog: string) {
  const within = backlog ? backlog + '/' : ''
  /** Die Tickets eines Bereichs mit dieser Nummer in einem Ordner. */
  async function inArea(folder: AbsolutePath, ref: string): Promise<string[]> {
    const area = relativePath([backlog, ref.trim().split('/')[0], 'issues'].filter(Boolean).join('/'))
    const listed = area ? await files.list(folder, area) : []
    if (!area || 'reason' in listed) return []
    const paths = listed.flatMap(({ name }) => childEntry(area, name) ?? []).filter((path) => names(ref, path))
    return existing(folder, paths)
  }
  /** Was der Aufrufer nicht sehen darf, gilt wie ein Ticket, das fehlt. */
  async function existing(folder: AbsolutePath, paths: readonly EntryPath[]): Promise<string[]> {
    const kinds = await Promise.all(paths.map((path) => files.kind(folder, path)))
    return paths.filter((_, index) => kinds[index] === 'file')
  }
  return async (ref: string): Promise<Found> => {
    const path = relativePath(ref)
    // Verknüpfen macht lesbar: Außerhalb des Backlogs ist nichts ein Ticket.
    if (!path || (ticketLocation(path) && !path.startsWith(within))) return { problem: 'unknown' }
    for (const folder of folders) {
      const found = await (ticketLocation(path) ? existing(folder, [path]) : inArea(folder, ref))
      if (found.length) return one(found)
    }
    return { problem: 'unknown' }
  }
}

/** Ein Ticket aus dem Auftrag: wohin es zeigt und ob es dazukommt. */
interface Step {
  ticket: string
  adds: boolean
  found: Found
}

async function stepsOf(
  { link, unlink }: TicketLinkOrder,
  linked: readonly string[],
  find: ReturnType<typeof finder>
): Promise<Step[]> {
  const removed = async (ticket: string): Promise<Found> => {
    const paths = linked.filter((path) => names(ticket, path))
    return paths.length ? one(paths) : find(ticket)
  }
  return Promise.all([
    ...link.map(async (ticket) => ({ ticket, adds: true, found: await find(ticket) })),
    ...unlink.map(async (ticket) => ({ ticket, adds: false, found: await removed(ticket) }))
  ])
}

/** Was an den genannten Tickets unklar ist: Dann ändert sich an diesem Pull Request nichts. */
function problemsIn(steps: readonly Step[]): TicketLinkProblem[] {
  const pathsOf = (adds: boolean) =>
    new Set(steps.flatMap((step) => (step.adds === adds && 'path' in step.found ? [step.found.path] : [])))
  const [added, removed] = [pathsOf(true), pathsOf(false)]
  return steps.flatMap(({ ticket, found }) => {
    if ('problem' in found) return [{ ticket, ...found }]
    return added.has(found.path) && removed.has(found.path) ? [{ ticket, problem: 'both' as const }] : []
  })
}

/** Warum an diesem Pull Request niemand etwas verknüpft. */
function refusalOf(w: Workspace, pr: PullRequest): Refusal['reason'] | undefined {
  const locked = lockedBy(w.catalog, pr)
  if (locked) return locked
  const record = w.catalog.records.get(pr.id)
  if (!record) return 'no-record'
  // Es gilt die Fassung seines Branches: Eine geänderte Kopie in einem anderen Ordner sähe danach niemand.
  if (pr.commit && pr.branch && w.catalog.branches.get(pr.branch) !== record.root) return 'no-record'
  return open(pr) ? undefined : 'closed'
}

/** Warum die Akte nicht geschrieben ist, in den Worten dieses Vorgangs. */
const unsaved = (reason: string): Refusal['reason'] =>
  reason === 'damaged' || reason === 'stale' ? reason : 'unavailable'

/** Trägt die Liste in die Akte ein; der Grund, wenn es nicht ging. */
async function store(w: Workspace, pr: PullRequest, tickets: string[], files: EnvironmentFiles) {
  const source = w.catalog.records.get(pr.id)!
  const next = { ...pr, tickets }
  // Mit `listed` steht die ganze Liste im Kopf, beim ersten Mal auch die Tickets, die bisher nur die Beschreibung nannte.
  const saved = await persist(files, source.root, recordItem(next, source.item), { ...source, listed: true })
  if ('reason' in saved) return unsaved(saved.reason)
  // Wie beim Bearbeiten: Eine Freigabe galt dem alten Umfang.
  next.approval = null
  pruneSelection(w.state, next)
  remember(w.state, next)
}

async function linkOne(w: Workspace, order: TicketLinkOrder, asking: Asking): Promise<TicketLinkResult> {
  const { pull } = order
  const { view, caller, backlog, parts } = asking
  const pr = pullNamed(w.view.items, pull)
  if (!pr || !(await view.at(pr.worktree))) return { pull, reason: 'missing' }
  const refused = refusalOf(w, pr)
  if (refused) return { pull, id: pr.id, reason: refused }
  const folders = [...new Set([pr.worktree as AbsolutePath | null, w.root])].filter((folder) => folder !== null)
  const { tickets: visible } = await pullRequestSeen(pr, view)
  const steps = await stepsOf(order, visible, finder(agentView(parts.files, caller), folders, backlog))
  const problems = problemsIn(steps)
  if (problems.length) return { pull, id: pr.id, reason: 'tickets', problems }
  const next = new Set(pr.tickets)
  const tickets = steps.flatMap(({ ticket, adds, found }) => {
    if (!('path' in found)) return []
    const changes = next.has(found.path) !== adds
    if (adds) next.add(found.path)
    else next.delete(found.path)
    const outcome = changes ? (adds ? ('linked' as const) : ('unlinked' as const)) : ('unchanged' as const)
    return [{ ticket, path: found.path, outcome }]
  })
  const changed = tickets.some(({ outcome }) => outcome !== 'unchanged')
  const failed = changed ? await store(w, pr, [...next], parts.files) : undefined
  if (failed) return { pull, id: pr.id, reason: failed }
  return { pull, id: pr.id, changed, tickets, total: next.size }
}

/**
 * Einer nach dem anderen; die Antwort folgt der Reihenfolge der Aufträge. Der Stand ist einmal gelesen: Ein weiterer
 * Auftrag zu einem eben geänderten Pull Request ist deshalb `busy` und gehört in den nächsten Durchgang.
 */
export async function linkTickets(
  w: Workspace,
  orders: readonly TicketLinkOrder[],
  asking: Asking
): Promise<TicketLinkResult[]> {
  const results: TicketLinkResult[] = []
  const written = new Set<string>()
  for (const order of orders) {
    const named = pullNamed(w.view.items, order.pull)
    const result: TicketLinkResult =
      named && written.has(named.id) ? { pull: order.pull, reason: 'busy' } : await linkOne(w, order, asking)
    if ('changed' in result && result.changed) written.add(result.id)
    results.push(result)
  }
  return results
}
