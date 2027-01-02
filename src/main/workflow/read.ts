/**
 * Liest Features und Tickets aus dem Basisordner der Umgebung
 * (.scratch/workflow-board/issues/02-markdown-tracker-einlesen.md). Gelesen wird
 * nur, was nach dem Auflösen von Verweisen in der Umgebung liegt.
 */
import { type AbsolutePath, childEntry, type EntryPath } from '../../shared/brands'
import { featureInfo, readTicket } from '../../shared/workflow/markdown'
import { readIdea, type ProjectIdea } from '../../shared/workflow/project-ideas'
import type { BoardTruncation, Feature, RootProblem, Ticket, WorkflowSnapshot } from '../../shared/workflow/model'
import { relativePath } from '../../shared/workflow/paths'
import { createSerially } from '../../shared/util/serially'
import { areaFolders, featureShape, ticketFiles, visibleEntries } from '../../shared/workflow/board-folders'
import type { EnvironmentFiles, TextVersion } from '../ports/environment-files'

/** Größer ist kein Ticket, das ein Mensch pflegt. */
const MAX_TICKET_BYTES = 1_000_000
/** So viele Tickets liest die App je Feature höchstens. */
const MAX_TICKETS = 2_000
/** Und so viele Features. */
const MAX_FEATURES = 500
/** So viele Tickets liest die App zugleich, damit große Features nicht an die Grenze offener Dateien stoßen. */
const PARALLEL_READS = 32

/**
 * Was eine Lesung eines Basisordners ergeben hat, je Pfad unter dem Stempel
 * der Auflistung (workflow-board/54): Eine Datei mit demselben Stempel wird nicht
 * noch einmal gelesen und geparst. Ohne Stempel (Verweis, eben erst geändert)
 * gibt es keinen Eintrag. Jede Lesung baut ihren Stand neu aus dem, was dabei
 * vorkam: Gelöschtes fällt heraus, der Speicher bleibt so groß wie das Board.
 */
interface Memo {
  tickets: Map<string, { stamp: string; ticket: Ticket }>
  specs: Map<string, { stamp: string; spec: TextVersion }>
  /** Die wievielte Lesung dieses Lesers es war. */
  turn: number
}

const newMemo = (): Memo => ({ tickets: new Map(), specs: new Map(), turn: 0 })

/**
 * So viele Basisordner (je Umgebung oder Worktree und Wurzel) halten ihren Stand in jedem Fall. Darüber fällt nur heraus,
 * was `FORGOTTEN_AFTER` Durchgänge durch alle Ordner lang niemand las, etwa ein entfernter Worktree. Eine feste Grenze
 * allein genügt nicht: Ein Fenster liest den Hauptordner und jeden aktiven Worktree reihum (worktree-management/12), und
 * schon mit einem Ordner mehr als erlaubt fiele immer der heraus, der als Nächstes an der Reihe ist. Jede Änderung läse
 * dann alle Tickets aller Ordner neu (remote-control/313). Gezählt werden Lesungen, keine Minuten: Nach einer Pause gilt
 * das Gedächtnis weiter.
 */
const KEPT = 32
const FORGOTTEN_AFTER = 20

/**
 * Der Stand der letzten Lesung und der, der bei dieser entsteht. `worktree`: Der Basisordner liegt in
 * diesem Worktree; seine Tickets tragen ihn (worktree-management/12), auch im Gedächtnis. `stamps`: ob die Dateien
 * Stempel bekommen; ohne liest jede Lesung neu, spart aber je Datei einen Blick auf die Platte.
 */
interface Remembering {
  before: Memo
  after: Memo
  stamps: boolean
  worktree: string | undefined
  /** Die Gedächtnisse aller Ordner dieses Lesers, auch derer, die gerade gelesen werden. */
  all: () => Iterable<Memo>
}

/**
 * Dieselbe Fassung aus einem anderen Ordner (remote-control/128): Fast alle Tickets eines Worktrees gleichen denen im
 * Hauptordner Wort für Wort. Ihre Texte liegen nur einmal im Speicher, nicht je Worktree noch einmal.
 */
function sharedTicket(path: EntryPath, version: string, all: Iterable<Memo>): Ticket | undefined {
  for (const { tickets } of all) {
    const known = tickets.get(path)?.ticket
    if (known?.hash === version) return known
  }
  return undefined
}

/** Ebenso für `spec.md`. */
function sharedSpec(path: EntryPath, read: TextVersion, all: Iterable<Memo>): TextVersion {
  for (const { specs } of all) {
    const known = specs.get(path)?.spec
    if (known?.version === read.version) return known
  }
  return read
}

/** Das Ticket, wie es in diesem Ordner gilt: im Hauptordner ohne `worktree`. */
function ticketIn(worktree: string | undefined, ticket: Ticket): Ticket {
  if (ticket.worktree === worktree) return ticket
  const { worktree: _, ...rest } = ticket
  return worktree === undefined ? rest : { ...rest, worktree }
}

/** Der Text eines Eintrags und seine Version, wenn er eine normale Datei aus UTF-8 bis `MAX_TICKET_BYTES` ist. */
async function readEntryText(
  files: EnvironmentFiles,
  environmentPath: AbsolutePath,
  entry: EntryPath
): Promise<TextVersion | undefined> {
  const read = await files.readText(environmentPath, entry, { maxBytes: MAX_TICKET_BYTES })
  return 'text' in read ? read : undefined
}

/**
 * Der Basisordner, relativ zur Umgebung, oder warum es ihn nicht gibt.
 * Aufgelöst wie jeder Eintrag: Auch ein Verweis in einem Ordner des Pfads darf
 * nicht nach draußen führen.
 */
export async function checkRoot(
  files: EnvironmentFiles,
  environmentPath: AbsolutePath,
  root: string
): Promise<{ root: EntryPath } | { problem: RootProblem }> {
  const relative = relativePath(root)
  if (relative === undefined) return { problem: 'invalid' }
  const kind = await files.kind(environmentPath, relative)
  if (typeof kind === 'string') return kind === 'folder' ? { root: relative } : { problem: 'not-folder' }
  switch (kind.reason) {
    case 'outside':
    case 'missing':
      return { problem: kind.reason }
    case 'not-a-file':
    case 'too-large':
    case 'not-text':
    case 'locked':
    case 'changed':
    case 'exists':
    case 'denied':
    case 'no-space':
    case 'read-only':
    case 'credential-file':
    case 'failed':
      return { problem: 'unreadable' }
  }
}

/** Der Basisordner auf der Platte, für den Wächter, oder warum es ihn nicht gibt (`checkRoot`). */
export async function resolveRoot(
  files: EnvironmentFiles,
  environmentPath: AbsolutePath,
  root: string
): Promise<{ path: string } | { problem: RootProblem }> {
  const checked = await checkRoot(files, environmentPath, root)
  if ('problem' in checked) return checked
  const found = await files.resolve(environmentPath, checked.root)
  return found.kind === 'entry' ? { path: found.target } : { problem: 'missing' }
}

/** Unterordner und Dateien eines Ordners, ohne versteckte Einträge, mit `stamps` samt Stempeln der Dateien (ein Auflösen des Ordners). */
async function entriesOf(
  files: EnvironmentFiles,
  environmentPath: AbsolutePath,
  folder: EntryPath,
  withStamps = true
): Promise<{ folders: string[]; files: string[]; stamps: ReadonlyMap<string, string> } | undefined> {
  const entries = await files.list(environmentPath, folder, { stamps: withStamps })
  if (!Array.isArray(entries)) return undefined
  const stamps = new Map<string, string>()
  for (const { name, stamp } of entries) if (stamp !== undefined) stamps.set(name, stamp)
  return { ...visibleEntries(entries), stamps }
}

/**
 * Liest ein Feature ohne seine Tickets in `snapshot` und gibt, was in seinem Ordner liegt. Ein Ordner ohne `spec.md`,
 * `map.md` und `issues/` ist keines: `undefined`.
 */
async function readFeatureInfo(
  files: EnvironmentFiles,
  environmentPath: AbsolutePath,
  root: EntryPath,
  id: string,
  snapshot: WorkflowSnapshot,
  memo: Remembering
): Promise<{ folder: EntryPath; issueEntries: Entries | undefined } | undefined> {
  const folder = childEntry(root, id)
  if (folder === undefined) return undefined
  const contents = await featureContents(files, environmentPath, folder, memo.stamps)
  if (!contents) return undefined
  const { entries, hasSpec, hasMap, issueEntries } = contents
  const spec = hasSpec ? await readSpec(files, environmentPath, folder, entries.stamps, snapshot, memo) : undefined
  const feature: Feature = {
    id,
    path: folder,
    ...featureInfo(id, spec?.text),
    hasSpec,
    hasMap,
    hasIssues: !!issueEntries,
    specHash: spec?.version ?? ''
  }
  snapshot.features.push(feature)
  return { folder, issueEntries }
}

/** Liest ein Feature mit seinen Tickets in `snapshot`. */
async function readFeature(
  files: EnvironmentFiles,
  environmentPath: AbsolutePath,
  root: EntryPath,
  id: string,
  snapshot: WorkflowSnapshot,
  memo: Remembering
): Promise<void> {
  const found = await readFeatureInfo(files, environmentPath, root, id, snapshot, memo)
  if (!found) return
  const { folder, issueEntries } = found
  if (ticketFiles(issueEntries).length > MAX_TICKETS) snapshot.truncated = withTicketsOf(snapshot.truncated, id)
  await readTickets(files, environmentPath, folder, issueEntries, snapshot, memo)
}

const withTicketsOf = (before: BoardTruncation | undefined, feature: string): BoardTruncation => ({
  features: before?.features ?? false,
  ticketsOf: [...(before?.ticketsOf ?? []), feature]
})

type Entries = NonNullable<Awaited<ReturnType<typeof entriesOf>>>

/** Was im Feature-Ordner liegt; `undefined`, wenn er kein Feature ist (ohne `spec.md`, `map.md` und `issues/`) oder sich nicht lesen lässt. */
async function featureContents(
  files: EnvironmentFiles,
  environmentPath: AbsolutePath,
  folder: EntryPath,
  stamps: boolean
): Promise<{ entries: Entries; hasSpec: boolean; hasMap: boolean; issueEntries: Entries | undefined } | undefined> {
  const entries = await entriesOf(files, environmentPath, folder, stamps)
  if (!entries) return undefined
  const issueEntries = entries.folders.includes('issues')
    ? await entriesOf(files, environmentPath, childEntry(folder, 'issues'), stamps)
    : undefined
  const shape = featureShape(entries, issueEntries)
  return shape && { entries, hasSpec: shape.hasSpec, hasMap: shape.hasMap, issueEntries }
}

/** Der Text von `spec.md`, aus dem Gedächtnis bei gleichem Stempel; ist sie nicht lesbar, steht sie in `snapshot.unreadable`. */
async function readSpec(
  files: EnvironmentFiles,
  environmentPath: AbsolutePath,
  folder: EntryPath,
  stamps: ReadonlyMap<string, string>,
  snapshot: WorkflowSnapshot,
  { before, after, all }: Remembering
): Promise<TextVersion | undefined> {
  const path = childEntry(folder, 'spec.md')
  const stamp = stamps.get('spec.md')
  const known = before.specs.get(path)
  const spec =
    stamp !== undefined && known?.stamp === stamp ? known.spec : await readEntryText(files, environmentPath, path)
  if (spec === undefined) {
    snapshot.unreadable.push(path)
    return undefined
  }
  const shared = spec === known?.spec ? spec : sharedSpec(path, spec, all())
  if (stamp !== undefined) after.specs.set(path, { stamp, spec: shared })
  return shared
}

/** Liest die Tickets in `issues/`, je `PARALLEL_READS` zugleich, in `snapshot`; unlesbare stehen mit Pfad in `unreadable`. */
async function readTickets(
  files: EnvironmentFiles,
  environmentPath: AbsolutePath,
  folder: EntryPath,
  issueEntries: Entries | undefined,
  snapshot: WorkflowSnapshot,
  { before, after, worktree, all }: Remembering
): Promise<void> {
  const issueFiles = ticketFiles(issueEntries)
    .slice(0, MAX_TICKETS)
    .flatMap((name) => {
      const path = childEntry(folder, 'issues', name)
      return path === undefined ? [] : [{ name, path }]
    })
  const stamps = issueEntries?.stamps ?? new Map<string, string>()
  const tickets: (Ticket | string)[] = []
  for (let next = 0; next < issueFiles.length; next += PARALLEL_READS) {
    tickets.push(
      ...(await Promise.all(
        issueFiles.slice(next, next + PARALLEL_READS).map(async ({ name, path }): Promise<Ticket | string> => {
          const stamp = stamps.get(name)
          const known = before.tickets.get(path)
          if (stamp !== undefined && known?.stamp === stamp) {
            after.tickets.set(path, known)
            return known.ticket
          }
          const read = await readEntryText(files, environmentPath, path)
          const parsed = read && (sharedTicket(path, read.version, all()) ?? readTicket(path, read.text, read.version))
          if (!parsed) return path
          const ticket = ticketIn(worktree, parsed)
          if (stamp !== undefined) after.tickets.set(path, { stamp, ticket })
          return ticket
        })
      ))
    )
  }
  for (const ticket of tickets) {
    if (typeof ticket === 'string') snapshot.unreadable.push(ticket)
    else snapshot.tickets.push(ticket)
  }
}

/**
 * Liest alle Features unter `root` mit ihren Tickets (`createWorkflowReader`). Mit `worktree` ist
 * `environmentPath` der Ordner eines Worktrees, und jedes Ticket trägt ihn (worktree-management/12).
 */
export type ReadWorkflow = (
  files: EnvironmentFiles,
  environmentPath: AbsolutePath,
  root: string,
  options?: { worktree?: boolean }
) => Promise<WorkflowSnapshot>

/** Der Basisordner und die Ordner darin, die das Board als Feature prüft, höchstens `MAX_FEATURES`; sonst das Problem. */
async function boardFolders(
  files: EnvironmentFiles,
  environmentPath: AbsolutePath,
  root: string
): Promise<{ root: EntryPath; ids: string[]; cut: boolean } | { problem: RootProblem }> {
  const checked = await checkRoot(files, environmentPath, root)
  if ('problem' in checked) return checked
  const entries = await entriesOf(files, environmentPath, checked.root)
  if (!entries) return { problem: 'unreadable' }
  const folders = areaFolders(entries)
  return { root: checked.root, ids: folders.slice(0, MAX_FEATURES), cut: folders.length > MAX_FEATURES }
}

/**
 * Liest wie das Board, aber nur das Feature `id` und ohne Tickets und Gedächtnis (workflow-board/67): Mit `readBoard`
 * sagt es einem Schreiber, wie das Board das Feature zeigt und aus welchem Ordner, ohne das ganze Board zu lesen.
 */
export const featureReader =
  (id: string): ReadWorkflow =>
  async (files, environmentPath, root) => {
    const snapshot: WorkflowSnapshot = { root, features: [], tickets: [], unreadable: [] }
    const found = await boardFolders(files, environmentPath, root)
    if ('problem' in found) return { ...snapshot, problem: found.problem }
    const memo: Remembering = { before: newMemo(), after: newMemo(), stamps: false, worktree: undefined, all: () => [] }
    if (found.ids.includes(id)) await readFeatureInfo(files, environmentPath, found.root, id, snapshot, memo)
    return { ...snapshot, root: found.root }
  }

/**
 * Das Lesen des Boards mit seinem Gedächtnis (workflow-board/54). Das Gedächtnis gehört zu dem Leser, den der
 * Zusammenbau baut (architecture/94), nicht zum Modul. Ein Fehler betrifft nur seine Datei.
 *
 * Wer denselben Ordner liest, während es schon jemand tut (beim Öffnen das Fenster und der Leser ohne Fenster), wartet
 * und nimmt dann dessen Gedächtnis: Er listet selbst auf, liest aber nur, was sich seither geändert hat.
 */
export function createWorkflowReader(): ReadWorkflow {
  const remembered = new Map<string, Memo>()
  /** Was gerade entsteht: Das Board liest alle Worktrees zugleich. */
  const reading = new Set<Memo>()
  let turn = 0
  const inTurn = createSerially()
  const readFolder: ReadWorkflow = async (files, environmentPath, root, options = {}) => {
    const snapshot: WorkflowSnapshot = { root, features: [], tickets: [], unreadable: [] }
    const found = await boardFolders(files, environmentPath, root)
    if ('problem' in found) return { ...snapshot, problem: found.problem }
    const worktree = options.worktree ? environmentPath : undefined
    const key = `${environmentPath}\0${found.root}${worktree === undefined ? '' : '\0worktree'}`
    const all = () => [...remembered.values(), ...reading]
    const memo: Remembering = {
      ...{ before: remembered.get(key) ?? newMemo(), after: newMemo() },
      ...{ stamps: true, worktree, all }
    }
    if (found.cut) snapshot.truncated = { features: true, ticketsOf: [] }
    reading.add(memo.after)
    try {
      for (const id of found.ids) await readFeature(files, environmentPath, found.root, id, snapshot, memo)
    } finally {
      reading.delete(memo.after)
    }
    // Das jüngste Lesen gilt; der Schlüssel rückt ans Ende der Reihenfolge.
    remembered.delete(key)
    memo.after.turn = ++turn
    remembered.set(key, memo.after)
    const oldest = turn - FORGOTTEN_AFTER * remembered.size
    for (const [old, memory] of [...remembered].slice(0, Math.max(0, remembered.size - KEPT)))
      if (memory.turn < oldest) remembered.delete(old)
    return { ...snapshot, root: found.root }
  }
  return (files, environmentPath, root, options) =>
    inTurn(JSON.stringify([environmentPath, root, options?.worktree === true]), () =>
      readFolder(files, environmentPath, root, options)
    )
}

/** Die Projektkarte folgt files.changed des Umgebungswächters. Je Nummer gewinnt
 * die erste lesbare Datei in stabiler Reihenfolge, unabhängig vom Lesetempo. */
export async function readProjectIdeas(files: EnvironmentFiles, environment: AbsolutePath, base = '.scratch') {
  const root = relativePath(base)
  const folder = root === undefined ? undefined : childEntry(root, 'ideen')
  const entries = folder && (await entriesOf(files, environment, folder))
  if (!folder || !entries) return { ideas: [] }
  const names = entries.files
    .filter((file) => /^\d{2,}-[^/\\]+\.md$/i.test(file))
    .sort()
    .slice(0, MAX_TICKETS)
  const found = new Map<string, ProjectIdea>()
  for (let offset = 0; offset < names.length; offset += PARALLEL_READS) {
    const batch = await Promise.all(
      names.slice(offset, offset + PARALLEL_READS).map(async (file) => {
        const path = childEntry(folder, file)
        const source = path && (await readEntryText(files, environment, path))
        return source ? readIdea('ideen/' + file.slice(0, file.indexOf('-')), source.text) : undefined
      })
    )
    for (const entry of batch) if (entry && !found.has(entry.id)) found.set(entry.id, entry)
  }
  return { ideas: [...found.values()] }
}
