/**
 * Ein Pull Request, wie ein anderer als der Besitzer ihn sieht (git/14, agenten-zugriff/65, E278): Was in Minimaps
 * Datenordner liegt, fehlt ohne Hinweis, in jedem Worktree, an seinem Ort im Hauptordner und unter dem alten Namen einer
 * Umbenennung. Dass etwas fehlt, steht nirgends: Schon das sagte etwas darüber.
 */
import type { PrDamage, PrInspection, PullRequest } from '../../shared/pull-requests'
import type { RepositoryView } from '../ports/repository-view'
import { cutDiff } from './changed-files'

type Shut = (path: string) => Promise<boolean>

async function openOf<T>(rows: readonly T[], shut: (row: T) => Promise<boolean>): Promise<T[]> {
  const closed = await Promise.all(rows.map(shut))
  return rows.filter((_, index) => !closed[index])
}

/** Ob ein Ticket zu ist: im Worktree des Pull Requests wie eine Datei dort, sonst als Eintrag der Umgebung. */
async function ticketShut({ worktree }: PullRequest, view: RepositoryView): Promise<Shut> {
  if (worktree === null) return view.shutEntry
  const checkout = await view.at(worktree)
  return checkout ? (path) => checkout.shut(path) : async () => true
}

/** Der Pull Request ohne gesperrte Ordner und Tickets; `pr` selbst bleibt, wie er ist. */
export async function pullRequestSeen(pr: PullRequest, view: RepositoryView): Promise<PullRequest> {
  if (view.whole) return pr
  const shut = await ticketShut(pr, view)
  const { scheduledTickets, damage, ...rest } = pr
  const tickets = await openOf(pr.tickets, shut)
  return {
    ...rest,
    description: withoutTickets(
      pr.description,
      pr.tickets.filter((path) => !tickets.includes(path))
    ),
    worktree: pr.worktree !== null && (await view.shutFolder(pr.worktree)) ? null : pr.worktree,
    tickets,
    ...(scheduledTickets && { scheduledTickets: await openOf(scheduledTickets, shut) }),
    ...(damage && { damage: await damageSeen(damage, view) })
  }
}

/** Der Datensatz führt seine Tickets auch als Liste im Text; die Zeilen der gesperrten fehlen dort ebenso. */
function withoutTickets(description: string, closed: readonly string[]): string {
  if (!closed.length) return description
  const lines = new Set(closed.map((path) => `- \`${path}\``))
  return description
    .split('\n')
    .filter((line) => !lines.has(line.trim()))
    .join('\n')
}

/** Der Schaden am Datensatz ohne die Ordner, die zu sind. */
async function damageSeen({ folder, shown, ...damage }: PrDamage, view: RepositoryView): Promise<PrDamage> {
  const isOpen = async (path: string | undefined) => path !== undefined && !(await view.shutFolder(path))
  return {
    ...damage,
    ...((await isOpen(folder)) && { folder: folder! }),
    ...((await isOpen(shown)) && { shown: shown! })
  }
}

/** Der Pfad aus `Datei:Zeile`; ohne Zeile ist es nur die Datei. */
const fileAt = (place: string): string => place.replace(/:\d+$/, '')

/**
 * Kommentare an gesperrten Dateien fehlen in jeder Form, in der die Plattform sie nennt: `comments` folgt `messages`, und
 * ein Thread nennt nur Text, keine Datei. Darum fehlen alle Threads, sobald einer davon gesperrt sein kann.
 */
async function remarksSeen({ messages, comments, discussion }: PrInspection, shut: Shut) {
  if (!messages) return {}
  const shutAt = await Promise.all(messages.map(async ({ place }) => place !== undefined && shut(fileAt(place))))
  if (!shutAt.includes(true)) return {}
  return {
    messages: messages.filter((_, index) => !shutAt[index]),
    comments: comments.length === messages.length ? comments.filter((_, index) => !shutAt[index]) : [],
    ...(discussion && { discussion: { ...discussion, threads: [] } })
  }
}

/** Die Einzelheiten ohne Diff, Datei und Kommentar zu etwas Gesperrtem; `pr` nennt seine Arbeitskopie. */
export async function inspectionSeen(
  inspection: PrInspection,
  { worktree }: PullRequest,
  view: RepositoryView
): Promise<PrInspection> {
  if (view.whole) return inspection
  const checkout = await view.at(worktree)
  // Die Arbeitskopie ist hier offen (`createReading`); ohne sie bliebe nur der Kopf.
  if (!checkout) return { ...inspection, diff: '', files: [], comments: [], messages: [] }
  const { diff, files } = await cutDiff(inspection, checkout.open)
  return {
    ...inspection,
    diff,
    ...(files && { files }),
    ...(await remarksSeen(inspection, (path) => checkout.shut(path)))
  }
}
