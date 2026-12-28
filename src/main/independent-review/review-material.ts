import { createHash } from 'node:crypto'
import { CREDENTIAL_FILE } from '../../shared/credential-files'
import { coveredBy } from '../../shared/git/covered-rows'
import { isFullHash } from '../../shared/git/history'
import type { ReviewDiff, ReviewDiffRequest } from '../../shared/git/review-diff'
import type { Ticket } from '../../shared/workflow/model'
import { withoutSources, type Assignment } from '../../shared/workflow/assignment'
import { independentMaterialBudget } from '../../shared/workflow/independent-review'
import type { GitReview } from '../ports/git'
import type { NamedFile } from '../ports/repository-view'
import type { AbsolutePath } from '../../shared/brands'
import type { CommittedFile, UncommittedFile } from '../../shared/git/worktree-details'

/** Die Selbsteinschätzung steckt auch im Patch der Ticketdatei, Belege unter `issues/assets/`, Runbooks unter `issues/runbooks/`.
 * Keine Tickettexte, Anhänge, Sitzungsverläufe oder Commit-Kommentare an die Review. */
function excluded(path: string) {
  return /(?:^|\/)issues\/(?:[^/]+\.md$|assets\/|runbooks\/)/i.test(path) || path.startsWith('.minimap/')
}

type Read = Awaited<ReturnType<GitReview['read']>>
type Trees = {
  reviewRead: (root: AbsolutePath, path: string) => Promise<Read> | Read
  /**
   * Liegt der Pfad des Repositorys in Minimaps Datenordner? Er fehlt dann im Material (agenten-zugriff/65). Er bezieht
   * sich auf `mainFolder`, nicht auf die Umgebung; ohne ihn lässt sich die Frage nicht beantworten.
   */
  closed?: (path: string, mainFolder: string | undefined) => Promise<boolean>
  /** Dieselbe Frage für eine im Ticket verknüpfte Datei, auch am Ziel eines Verweises. */
  sourceCredentials?: (path: string) => Promise<boolean>
  /** Enthält die Datei des Worktrees Zugangsdaten (agenten-zugriff/73)? Das Material nennt sie dann nur, als ungeprüft. */
  credentials?: (path: string, mainFolder: string | undefined) => boolean
}

/**
 * Das Material der unabhängigen Review aus einer eigenen Lesung des Worktrees.
 * `revision` kennzeichnet den Code-Stand: Auftrag und Änderungen ohne Ticketdateien.
 * Ein Commit, der nur Ticketdateien ändert, lässt sie gleich.
 */
export async function reviewMaterial(root: AbsolutePath, item: Ticket, original: Assignment | null, trees: Trees) {
  const path = item.worktree
  if (!path || !original?.criteria.length) return
  const { assignment, withheld } = await openAssignment(original, trees)
  if (assignment.sources.some((s) => s.text === null && !withheld.includes(s.path))) return
  const { details, diff, mainFolder } = await trees.reviewRead(root, path)
  if (!details.ok || !details.head || !isFullHash(details.head)) return
  const head = details.head
  const { closed, credentials } = trees
  const room = independentMaterialBudget - JSON.stringify({ original: assignment, head, changes: [] }).length
  const changes = await changesOf(
    path,
    details,
    diff,
    room,
    closed && ((file) => closed(file, mainFolder)),
    credentials && ((file) => credentials(file, mainFolder))
  )
  if (!changes?.length) return
  const brief = JSON.stringify({ original: assignment, head, changes })
  if (brief.length > independentMaterialBudget) return
  const revision = createHash('sha256')
    .update(JSON.stringify({ original: assignment, changes }))
    .digest('hex')
  const binary = changes.flatMap((change) => ('binary' in change || 'withheld' in change ? [change.path] : []))
  return { brief, head, revision, binary: [...new Set([...withheld, ...binary])] }
}

/** Der Auftrag ohne den Inhalt von Dateien mit Zugangsdaten; `withheld` nennt sie. */
async function openAssignment(original: Assignment, { sourceCredentials }: Trees) {
  const paths = original.sources.map(({ path }) => path)
  const listed = await Promise.all(paths.map(async (path) => sourceCredentials?.(path)))
  const withheld = paths.filter((_path, index) => listed[index])
  return { assignment: withoutSources(original, withheld), withheld }
}

/** Die Reihenfolge geht ins Kennzeichen ein. Bei Umbenennungen beide Namen prüfen. */
function* reviewFiles(files: CommittedFile[], uncommitted: UncommittedFile[]) {
  for (const [source, entries] of [
    ['committed', files],
    ['open', uncommitted]
  ] as const) {
    for (const entry of entries) {
      if (excluded(entry.path) || (entry.from && excluded(entry.from))) continue
      yield { source, entry }
    }
  }
}

type Closed = ((path: string) => Promise<boolean>) | undefined

/** Ohne die Dateien aus Minimaps Datenordner; bei einer Umbenennung zählen beide Namen. */
async function openFiles(files: ReturnType<typeof reviewFiles>, closed: Closed) {
  const listed = [...files]
  if (!closed) return listed
  const hidden = await Promise.all(
    listed.map(async ({ entry }) => (await closed(entry.path)) || (!!entry.from && (await closed(entry.from))))
  )
  return listed.filter((_file, index) => !hidden[index])
}

/** Eine Änderung mit ihrem Diff; binär ohne, und nichts, wenn er sich nicht lesen ließ. */
function changeOf<B extends object>(base: B, patch: ReviewDiff) {
  if ('reason' in patch) return patch.reason === 'binary' ? { ...base, binary: true } : undefined
  return patch.binary ? { ...base, binary: true } : { ...base, hunks: patch.hunks }
}

/**
 * Alle Namen, deren Inhalt der Diff von `entry` zeigt. Ersetzte die Datei einen Ordner, gehört dazu, was darin lag.
 */
const namesShown = (list: readonly NamedFile[], entry: NamedFile): string[] =>
  [entry, ...coveredBy(list, entry)].flatMap(({ path, from }) => (from ? [path, from] : [path]))

type Listing = Extract<Read['details'], { ok: true }>

/** Binäre Dateien stehen ohne Inhalt in der Liste; die Review nennt sie als ungeprüft. */
async function changesOf(
  path: string,
  details: Listing,
  diff: (input: ReviewDiffRequest) => Promise<ReviewDiff>,
  room: number,
  closed: Closed,
  credentials: (path: string) => boolean = () => false
) {
  const { files, uncommitted } = details
  if (!files || !uncommitted || files.length !== details.fileCount) return
  const shows = { committed: files, open: uncommitted }
  const changes = []
  let remaining = room
  for (const { source, entry } of await openFiles(reviewFiles(files, uncommitted), closed)) {
    const base = { source, path: entry.path, from: entry.from, change: entry.change }
    const change = namesShown(shows[source], entry).some(credentials)
      ? { ...base, withheld: CREDENTIAL_FILE }
      : changeOf(base, await diff({ path, source, file: entry.path }))
    if (!change) return
    remaining -= JSON.stringify(change).length + 1
    if (remaining < 0) return
    changes.push(change)
  }
  return changes
}
