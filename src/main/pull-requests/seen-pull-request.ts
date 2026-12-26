/**
 * Ein Pull Request, wie ein anderer als der Besitzer ihn sieht (git/14, agenten-zugriff/65, E278): Was in Minimaps
 * Datenordner liegt, fehlt ohne Hinweis, in jedem Worktree, an seinem Ort im Hauptordner und unter dem alten Namen einer
 * Umbenennung. Dass etwas fehlt, steht nirgends: Schon das sagte etwas darüber.
 */
import type { PrDamage, PrInspection, PullRequest } from '../../shared/pull-requests'
import type { RepositoryView } from '../ports/repository-view'
import { cutDiff } from './changed-files'
import { anyShut, namedShut, pathsIn, textSeen, ticketPathsIn, type Shut } from './named-paths'
import { noteSeen, type NoteRules } from './seen-note'

async function openOf<T>(rows: readonly T[], shut: (row: T) => Promise<boolean>): Promise<T[]> {
  const closed = await Promise.all(rows.map(shut))
  return rows.filter((_, index) => !closed[index])
}

/** Was für den Aufrufer zu ist: im Worktree des Pull Requests wie eine Datei dort, sonst als Eintrag der Umgebung. */
async function rulesFor({ worktree }: Pick<PullRequest, 'worktree'>, view: RepositoryView): Promise<NoteRules> {
  const checkout = await view.at(worktree)
  if (!checkout) return { named: async () => true, file: async () => true }
  const file: Shut = (path) => checkout.shut(path)
  return { named: namedShut(worktree === null ? view.shutEntry : file, view.shutFolder), file }
}

/** Der Pull Request ohne gesperrte Ordner, Tickets und Dateien, auch in seinen Texten; `pr` selbst bleibt, wie er ist. */
export async function pullRequestSeen(pr: PullRequest, view: RepositoryView): Promise<PullRequest> {
  if (view.whole) return pr
  const rules = await rulesFor(pr, view)
  const { named } = rules
  const { scheduledTickets, damage, ...rest } = pr
  return {
    ...rest,
    description: await textSeen(pr.description, ticketPathsIn, named),
    worktree: pr.worktree !== null && (await view.shutFolder(pr.worktree)) ? null : pr.worktree,
    blockers: await openOf(pr.blockers, (ref) => anyShut([...pathsIn(ref), ...ticketPathsIn(ref)], named)),
    tickets: await openOf(pr.tickets, named),
    notes: await Promise.all(pr.notes.map((note) => noteSeen(note, rules))),
    ...(scheduledTickets && { scheduledTickets: await openOf(scheduledTickets, named) }),
    ...(damage && { damage: await damageSeen(damage, view) })
  }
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

/** Die Beschreibung bei der Plattform nennt die Tickets wie der Datensatz, an beiden Stellen der Einzelheiten. */
async function describedSeen(inspection: PrInspection, shut: Shut): Promise<PrInspection> {
  const { description, discussion } = inspection
  const seen = (text: string) => textSeen(text, ticketPathsIn, shut)
  return {
    ...inspection,
    ...(description !== undefined && { description: await seen(description) }),
    ...(discussion && { discussion: { ...discussion, description: await seen(discussion.description) } })
  }
}

/** Die Einzelheiten ohne Diff, Datei, Kommentar und Ticket zu etwas Gesperrtem; `pr` nennt seine Arbeitskopie. */
export async function inspectionSeen(
  inspection: PrInspection,
  { worktree }: PullRequest,
  view: RepositoryView
): Promise<PrInspection> {
  if (view.whole) return inspection
  const { named, file } = await rulesFor({ worktree }, view)
  const described = await describedSeen(inspection, named)
  const checkout = await view.at(worktree)
  // Die Arbeitskopie ist hier offen (`createReading`); ohne sie bliebe nur der Kopf.
  if (!checkout) return { ...described, diff: '', files: [], comments: [], messages: [] }
  const { diff, files } = await cutDiff(inspection, checkout.open)
  return { ...described, diff, ...(files && { files }), ...(await remarksSeen(described, file)) }
}
