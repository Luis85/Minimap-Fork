/**
 * Ein Pull Request, wie ein anderer als der Besitzer ihn sieht (git/14, agenten-zugriff/65, E278): Was in Minimaps
 * Datenordner liegt, fehlt ohne Hinweis, in jedem Worktree, an seinem Ort im Hauptordner und unter dem alten Namen einer
 * Umbenennung. Dass etwas fehlt, steht nirgends: Schon das sagte etwas darüber. Anders eine Datei mit Zugangsdaten
 * (agenten-zugriff/73): Sie steht mit ihrem Namen da, nur ohne Inhalt.
 */
import type { PrDamage, PrInspection, PullRequest } from '../../shared/pull-requests'
import type { RepositoryView } from '../ports/repository-view'
import { cutDiff } from './changed-files'
import { headedSeen, namedShut, shutRow, textSeen, type Shut, type ShutRow } from './named-paths'
import { noteSeen, type NoteRules } from './seen-note'

async function openOf<T>(rows: readonly T[], shut: (row: T) => Promise<boolean>): Promise<T[]> {
  const closed = await Promise.all(rows.map(shut))
  return rows.filter((_, index) => !closed[index])
}

interface Rules extends NoteRules {
  /** Ist ein Pfad zu, wie ihn der Datensatz nennt? */
  named: Shut
}

/** Was für den Aufrufer zu ist: im Worktree des Pull Requests wie eine Datei dort, sonst als Eintrag der Umgebung. */
async function rulesFor({ worktree }: Pick<PullRequest, 'worktree'>, view: RepositoryView): Promise<Rules> {
  const checkout = await view.at(worktree)
  if (!checkout)
    return { named: async () => true, row: async () => true, file: async () => true, credential: () => true }
  const shut: Shut = (path) => checkout.shut(path)
  // Zitat, Vorschlag und Kommentar an einer Datei mit Zugangsdaten nennen ihren Inhalt (agenten-zugriff/73).
  const file: Shut = async (path) => (await shut(path)) || (await checkout.credentials([{ path }])).length > 0
  const named = namedShut(worktree === null ? view.shutEntry : shut, view.shutFolder)
  return { named, row: shutRow(named, await view.naming(worktree)), file, credential: checkout.isCredential }
}

/** Der Pull Request ohne gesperrte Ordner, Tickets und Dateien, auch in seinen Texten; `pr` selbst bleibt, wie er ist. */
export async function pullRequestSeen(pr: PullRequest, view: RepositoryView): Promise<PullRequest> {
  return view.whole ? pr : seenBy(await rulesFor(pr, view), pr, view)
}

/**
 * Mehrere auf einmal, jeder wie bei `pullRequestSeen`. Beschreibungen nennen oft dieselben Pfade; je Arbeitskopie fragt
 * die ganze Liste nach jedem nur einmal (remote-control/373).
 */
export async function pullRequestsSeen(prs: readonly PullRequest[], view: RepositoryView): Promise<PullRequest[]> {
  if (view.whole) return [...prs]
  const known = new Map<PullRequest['worktree'], Promise<Rules>>()
  return Promise.all(
    prs.map(async (pr) => {
      const rules = known.get(pr.worktree) ?? rulesFor(pr, view)
      known.set(pr.worktree, rules)
      return seenBy(await rules, pr, view)
    })
  )
}

async function seenBy(rules: Rules, pr: PullRequest, view: RepositoryView): Promise<PullRequest> {
  const { named, row } = rules
  const { scheduledTickets, damage, ...rest } = pr
  return {
    ...rest,
    title: await textSeen(pr.title, row),
    description: await textSeen(pr.description, row),
    worktree: pr.worktree !== null && (await view.shutFolder(pr.worktree)) ? null : pr.worktree,
    blockers: await openOf(pr.blockers, row),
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

/** Die Texte ohne gesperrte Pfade; ein Commit oder Thread, dessen erste Zeile so etwas nennt, fehlt ganz. */
async function wordsSeen(inspection: PrInspection, shut: ShutRow): Promise<PrInspection> {
  const { description, discussion, messages, comments, commits } = inspection
  const seen = (text: string) => textSeen(text, shut)
  const headed = async <T>(rows: readonly T[], textOf: (row: T) => string, put: (row: T, text: string) => T) => {
    const texts = await Promise.all(rows.map((row) => headedSeen(textOf(row), shut)))
    return rows.flatMap((row, index) => (texts[index] === undefined ? [] : [put(row, texts[index])]))
  }
  return {
    ...inspection,
    commits: await headed(
      commits,
      (commit) => commit,
      (_, text) => text
    ),
    comments: await Promise.all(comments.map(seen)),
    ...(messages && {
      messages: await Promise.all(messages.map(async (message) => ({ ...message, body: await seen(message.body) })))
    }),
    ...(description !== undefined && { description: await seen(description) }),
    ...(discussion && {
      discussion: {
        ...discussion,
        description: await seen(discussion.description),
        threads: await headed(
          discussion.threads,
          ({ title }) => title,
          (thread, title) => ({ ...thread, title })
        )
      }
    })
  }
}

/** Die Einzelheiten ohne Diff, Datei, Kommentar und Textzeile zu etwas Gesperrtem; `pr` nennt seine Arbeitskopie. */
export async function inspectionSeen(
  inspection: PrInspection,
  { worktree }: PullRequest,
  view: RepositoryView
): Promise<PrInspection> {
  if (view.whole) return inspection
  const { row, file } = await rulesFor({ worktree }, view)
  const worded = await wordsSeen(inspection, row)
  const checkout = await view.at(worktree)
  // Die Arbeitskopie ist hier offen (`createReading`); ohne sie bliebe nur der Kopf.
  if (!checkout) return { ...worded, diff: '', files: [], comments: [], messages: [] }
  return { ...worded, ...(await cutDiff(inspection, checkout)), ...(await remarksSeen(worded, file)) }
}
