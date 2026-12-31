/**
 * Schreibt Tickets des Boards: ändern und anlegen (mit Bildern). Die
 * Warteschlange der Nummern steht in `board.ts`, das Lesen eines Eintrags in `entries.ts`.
 */
import { type AbsolutePath, childEntry, type EntryPath, type SessionId } from '../../shared/brands'
import { fileProblem, type FileProblem } from '../../shared/file-problem'
import type { Language } from '../../shared/i18n'
import {
  applyTicketChange,
  factsNeeded,
  type Change,
  type ChangeFacts,
  type NewTicket
} from '../../shared/workflow/apply-change'
import { featureInfo, readTicket } from '../../shared/workflow/markdown'
import { bugMarkdown, type BugOrigin } from '../../shared/workflow/review-bug'
import { folderSlug } from '../../shared/workflow/new-markdown'
import type { CreateResult, Feature, Ticket, TicketImage, TicketWriteResult } from '../../shared/workflow/model'
import { relativePath } from '../../shared/workflow/paths'
import { isFolderName, listedTicket } from '../../shared/workflow/board-folders'
import { assetsFolder, imagesValid, newTicketFiles } from '../../shared/workflow/write-plan'
import type { EnvironmentFiles, Refused } from '../ports/environment-files'
import { gitFolder } from '../../shared/git/worktrees'
import { looseFrom, namedTickets, needsBoard, rowForLink, ticketId, withTicketSessions } from './board-sessions'
import { checkRoot, featureReader } from './read'
import { numbersKey, type BoardWrite } from './board'
import { checkReference, namesIn, readEntry, writeOutcome } from './entries'
import { ensureWithoutFeature } from './without-feature'
import { readBoard, ticketCopy } from './worktree-board'

/** So oft sucht die App eine freie Nummer, wenn gleichzeitig jemand anlegt. */
const CREATE_TRIES = 20

/** Was die `spec.md` eines Features sagt; `unreadable`: Sie ließ sich nicht lesen, das gilt nie als aktiv. */
type SpecSays = 'sunset' | 'active' | 'missing' | 'unreadable'

/** Liest die `spec.md` von `feature` unter `base` und sagt, ob sie es einstellt (`Status: sunset`). */
async function specSays({ files, config }: BoardWrite, base: AbsolutePath, feature: string): Promise<SpecSays> {
  const root = relativePath(config.root)
  const path = root && childEntry(root, feature, 'spec.md')
  if (!path) return 'missing'
  const spec = await files.readText(base, path)
  if ('reason' in spec) return spec.reason === 'missing' ? 'missing' : 'unreadable'
  return featureInfo(feature, spec.text).sunset ? 'sunset' : 'active'
}

/** Holt die Fakten, die `change` braucht (`factsNeeded`). `copy`: der Worktree, in dessen Datei das Ticket steht. */
async function gatherFacts(
  write: BoardWrite,
  ticket: Ticket,
  change: Change,
  copy: AbsolutePath | undefined
): Promise<ChangeFacts> {
  const needed = factsNeeded(change)
  const facts: ChangeFacts =
    needed.board || needed.sunset ? await boardFacts(write, ticket.feature, !!needed.board, copy) : {}
  if (needed.reference !== undefined)
    facts.reference = (await checkReference(write.files, write.environmentPath, needed.reference)) ?? null
  return facts
}

/**
 * Die Fakten aus dem Board, wie es die Karten zeigt (`readBoard`): die Tickets mit den Fassungen aus den Worktrees
 * (worktree-management/12) und ob das Feature eingestellt ist (`knownSunset`). Ohne `tickets` liest es nur dieses Feature.
 */
async function boardFacts(
  write: BoardWrite,
  feature: string,
  tickets: boolean,
  copy?: AbsolutePath
): Promise<ChangeFacts> {
  const { state, files, environmentPath, config } = write
  // Vor dem Board gelesen: Was der Hauptordner sagt, hängt nicht daran, ob das Board danach noch lesen kann.
  const first = await specSays(write, environmentPath, feature)
  const read = tickets ? state.readWorkflow : featureReader(feature)
  const worktrees = state.worktreesOf?.(environmentPath) ?? []
  // Ein Worktree, der sich nicht lesen lässt, zählt hier nicht; das Protokoll hat ihn schon beim Lesen des Boards.
  const board = await readBoard(read, files, environmentPath, config.root, worktrees, { error: () => undefined })
  // Ein zweiter Versuch: Der erste kann an einem Augenblick gescheitert sein. Es gilt, was sich lesen ließ (M2-46).
  const main = first === 'unreadable' ? await specSays(write, environmentPath, feature) : first
  const shown = board.problem === undefined ? board.features.find(({ id }) => id === feature) : undefined
  const featureSunset = knownSunset(main, boardSays(shown)) ?? (await anySunset(write, feature, copy))
  // Blocker zählen nur mit ihrem Stand im Hauptordner (Q58), wie auf den Karten.
  return tickets
    ? { featureSunset, boardTickets: board.tickets, boardDoneInMain: board.doneInMain ?? [] }
    : { featureSunset }
}

/** Was das Board über die `spec.md` weiß, aus der es das Feature zeigt; ohne `specHash` hat es sie nicht gelesen. */
function boardSays(shown: Feature | undefined): SpecSays {
  if (!shown) return 'unreadable'
  if (shown.sunset) return 'sunset'
  if (shown.specHash !== '') return 'active'
  return shown.hasSpec ? 'unreadable' : 'missing'
}

/**
 * Ist das Feature eingestellt? Ja, wenn die `spec.md` im Hauptordner (`main`) es sagt oder das Board (`shown`) es so
 * zeigt. Sonst ist es aktiv, wenn einer von beiden es aus einer gelesenen `spec.md` sagt (M2-47) oder es für beide keine
 * gibt. `undefined`: offen, weil sich etwas nicht lesen ließ oder das Board das Feature nicht zeigt (über der Grenze,
 * kein Feature, anders geschrieben); das gilt nie als aktiv (workflow-board/67, M2-4).
 */
function knownSunset(main: SpecSays, shown: SpecSays): boolean | undefined {
  const told = [main, shown]
  if (told.includes('sunset')) return true
  return told.includes('active') || told.every((one) => one === 'missing') ? false : undefined
}

/** Für ein offenes Feature (`knownSunset`): Stellt eine `spec.md` in einem Worktree oder in `copy` es ein? */
async function anySunset(write: BoardWrite, feature: string, copy: AbsolutePath | undefined): Promise<boolean> {
  const { state, environmentPath } = write
  const worktrees = (state.worktreesOf?.(environmentPath) ?? []).map(({ path }) => gitFolder(path))
  const told = await Promise.all([...worktrees, ...(copy ? [copy] : [])].map((base) => specSays(write, base, feature)))
  return told.includes('sunset')
}

/**
 * Wendet `change` auf das Ticket an, wenn die Datei noch den Stand `hash` hat.
 * Geschrieben wird in eine Temp-Datei daneben, die dann die alte ersetzt. Gilt
 * die Fassung aus einem Worktree, geht das Schreiben in dessen Datei
 * (`ticketCopy`, worktree-management/12).
 */
export async function updateTicket(
  write: BoardWrite,
  path: EntryPath,
  hash: string,
  change: Change,
  prepare?: (ticket: Ticket, next: string, previous: string) => Promise<boolean>
): Promise<TicketWriteResult> {
  const entry = listedTicket(write.config.root, path)
  if (!entry) return { kind: 'refused', reason: 'outside' }
  const { state, files, environmentPath } = write
  const copy = await ticketCopy(files, environmentPath, entry, state.worktreesOf?.(environmentPath) ?? [])
  return writeTicket(write, entry, hash, change, copy, prepare)
}

type TicketRefusal = Extract<TicketWriteResult, { kind: 'refused' }>['reason']

/** Löst, was der Rechner sich zu diesen Sessions am Ticket merkt; `false`: Es ließ sich nicht speichern. */
async function releaseRows(write: BoardWrite, ticket: Ticket, sessionIds: readonly SessionId[]): Promise<boolean> {
  const { state, files, environmentPath, config } = write
  if (!state.sessions) return true
  const own = { id: ticketId(ticket), title: ticket.title }
  const rows = state.sessions.of(environmentPath).filter(({ session }) => sessionIds.includes(session))
  let targets = [own]
  if (needsBoard('ticket', own, rows)) {
    const worktrees = state.worktreesOf?.(environmentPath) ?? []
    const log = { error: () => undefined }
    const board = await readBoard(state.readWorkflow, files, environmentPath, config.root, worktrees, log)
    // Ohne lesbares Board bleibt, was vielleicht einem anderen Ticket gehört.
    const others = board.problem === undefined ? namedTickets(board.tickets) : rows
    targets = [own, ...others.filter(({ id }) => id !== own.id)]
  }
  return state.sessions.unlink(environmentPath, looseFrom('ticket', own, sessionIds, targets))
}

/**
 * Ob die Session vor dem Schreiben schon in der Datei steht, in irgendeiner Fassung, oder am Ticket arbeitet. Auch eine
 * Fassung, die sich nicht lesen lässt, zählt: Dann hält die Session das Ticket.
 */
async function alreadyLinked({ state, files, environmentPath }: BoardWrite, ticket: Ticket, id: SessionId) {
  const { sessions, onlyLinked = [] } = withTicketSessions(ticket, state.sessions?.of(environmentPath) ?? [])
  if (ticket.sessions.includes(id) || (sessions.includes(id) && !onlyLinked.includes(id))) return true
  const copies = (state.worktreesOf?.(environmentPath) ?? []).map(({ path }) => gitFolder(path))
  const inFiles = await Promise.all(
    [environmentPath, ...copies].map(async (base) => {
      const read = await files.readText(base, ticket.path)
      if ('reason' in read) return read.reason !== 'missing'
      return !!readTicket(ticket.path, read.text, read.version)?.sessions.includes(id)
    })
  )
  return inFiles.includes(true)
}

/**
 * Hält auf dem Rechner fest, was die Änderung an den Verknüpfungen bedeutet (remote-control/536). `false`: Es ließ sich
 * nicht speichern. Bei einer bloßen Verknüpfung zählt das nicht: Ohne die Zeile hält sie das Ticket, statt es für einen
 * zweiten Schreiber offen zu lassen.
 */
async function rowsSaved(write: BoardWrite, ticket: Ticket, change: Change, known: boolean): Promise<boolean> {
  if (change.kind === 'unlinkSession') return releaseRows(write, ticket, change.sessionIds)
  const { state, environmentPath } = write
  if (change.kind !== 'linkSession' || !state.sessions) return true
  const row = rowForLink(ticket, { ...change, known }, state.sessions.of(environmentPath))
  return !row || state.sessions.link(environmentPath, [row]) || row.linked === true
}

/**
 * Der Helfer für Tickets: ändert Frontmatter und Text des Tickets `path`
 * (relativ zur Umgebung, `ticketEntry`) mit `applyTicketChange`, in einem
 * Aufruf von `update`. `hash`: die Version, gegen die es schreibt; ohne gilt
 * der jeweils gelesene Stand, und ändert sich die Datei dazwischen, rechnet es
 * mit dem neuen noch einmal (Einstellen und Wiederbeleben). `copy`: der
 * Worktree, in dessen Datei es schreibt; die Fakten (Verweise, Board,
 * Einstellen) gelten weiter für die Umgebung, wie das Board sie zeigt. Das
 * Ticket danach trägt ihn.
 */
export async function writeTicket(
  write: BoardWrite,
  path: EntryPath,
  hash: string | undefined,
  change: Change,
  copy?: AbsolutePath,
  prepare?: (ticket: Ticket, next: string, previous: string) => Promise<boolean>
): Promise<TicketWriteResult> {
  const { files, environmentPath, config, language } = write
  const { sessions } = write.state
  let refused: TicketRefusal | undefined
  let known = false
  const base = copy ?? environmentPath
  const marked = (ticket: Ticket | undefined): Ticket | undefined =>
    ticket && copy !== undefined ? { ...ticket, worktree: copy } : ticket
  /** Wie das Board es zeigt, mit dem, was nur dieser Rechner weiß. */
  const shown = (ticket: Ticket | undefined): Ticket | undefined =>
    ticket && marked(withTicketSessions(ticket, sessions?.of(environmentPath) ?? []))
  const result = await files.update(
    base,
    path,
    async (text, version) => {
      const ticket = readTicket(path, text, version)
      if (!ticket) {
        refused = 'outside'
        return undefined
      }
      if (change.kind === 'linkSession') known = await alreadyLinked(write, ticket, change.sessionId)
      const facts = await gatherFacts(write, ticket, change, copy)
      const applied = applyTicketChange(ticket, text, change, facts, config, language)
      if ('text' in applied && prepare && !(await prepare(marked(ticket)!, applied.text, text))) {
        refused = 'gone'
        return undefined
      }
      refused = 'refused' in applied ? applied.refused : undefined
      return 'text' in applied ? applied.text : undefined
    },
    hash === undefined ? {} : { expect: { version: hash } }
  )
  if (refused) return { kind: 'refused', reason: refused }
  const outcome = writeOutcome(result, path)
  switch (outcome.kind) {
    case 'saved': {
      const ticket = readTicket(path, outcome.text, outcome.version)!
      if (!(await rowsSaved(write, ticket, change, known))) return { kind: 'failed', ...fileProblem('failed', path) }
      return { kind: 'saved', ticket: shown(ticket)! }
    }
    case 'changed':
    case 'exists': {
      const current = await readEntry(files, base, path)
      return { kind: 'changed', ticket: shown(current && readTicket(path, current.text, current.version)) }
    }
    case 'refused':
      return { kind: 'refused', reason: 'outside' }
    case 'failed':
      return outcome
  }
}

/**
 * Ein eingestelltes Feature bekommt keine neue Arbeit, ob das Board es so zeigt (auch nur aus einem Worktree) oder die
 * `spec.md` unter `base`, wo das Ticket entstünde.
 */
const takesNoWork = async (write: BoardWrite, base: AbsolutePath, feature: string): Promise<boolean> =>
  (await specSays(write, base, feature)) === 'sunset' || !!(await boardFacts(write, feature, false)).featureSunset

/** Warum sich die Eingabe nicht anlegen lässt; `undefined`, wenn sie passt. */
function inputProblem(input: NewTicket): 'name' | 'image' | undefined {
  if ((input.feature !== null && !isFolderName(input.feature)) || !input.title.trim()) return 'name'
  return imagesValid(input) ? undefined : 'image'
}

/**
 * Legt ein Ticket mit der nächsten freien Nummer an. Legt jemand gleichzeitig
 * eine Datei mit demselben Namen an, nimmt die App die nächste Nummer. Ein
 * neues Ticket ist `needs-triage` und steht darum in der Spalte dieses Status
 * (`columnOf`, workflow-board/44), ohne `stage`. Ohne Feature kommt es ins
 * Feature „Ohne Feature“, das bei Bedarf entsteht (releases/09).
 *
 * Bilder eines Bugs kommen vor dem Ticket nach `issues/assets/NN-<slug>-<i>.<ext>`
 * und als Markdown-Bild unter „Was passiert“. Eine Nummer, zu der es dort
 * schon Bilder gibt, nimmt die App nicht, damit nichts überschrieben wird;
 * ebenso keine, die es in einem aktiven Worktree schon gibt (worktree-management/12).
 */
export async function createTicket(write: BoardWrite, input: NewTicket, review?: ReviewSource): Promise<CreateResult> {
  const { state, files, config, language } = write
  const environmentPath = review?.base ?? write.environmentPath
  const problem = inputProblem(input)
  if (problem) return { kind: 'invalid', reason: problem }
  const root = await checkRoot(files, environmentPath, config.root)
  if ('problem' in root) return { kind: 'invalid', reason: 'root' }
  const created: string[] = []
  const home =
    input.feature === null
      ? await ensureWithoutFeature({ ...write, environmentPath }, root.root, created)
      : { folder: input.feature }
  if ('reason' in home) return { kind: 'failed', ...home, created }
  const feature = childEntry(root.root, home.folder)
  if (feature === undefined) return { kind: 'invalid', reason: 'name' }
  if (await takesNoWork(write, environmentPath, home.folder)) return { kind: 'invalid', reason: 'sunset' }
  if (typeof (await files.kind(environmentPath, feature)) === 'object') return { kind: 'invalid', reason: 'root' }
  const issues = childEntry(feature, 'issues')
  const made = await files.makeFolder(environmentPath, issues)
  if (typeof made === 'object') return { kind: 'failed', ...fileProblem(made.reason, issues), created }
  if (made === 'created') created.push(issues)
  const roots = (state.worktreesOf?.(write.environmentPath) ?? []).map(({ path }) => gitFolder(path))
  const worktrees = [write.environmentPath, ...roots].filter((path) => path !== environmentPath)
  return state.serially(await numbersKey(write, issues), () =>
    writeNewTicket(files, { environmentPath, worktrees, review }, input, issues, created, language)
  )
}

/** Legt `issues/assets` an, wenn es fehlt. Warum nicht, wenn es nicht geht oder dort kein Ordner ist. */
async function prepareAssets(
  files: EnvironmentFiles,
  environmentPath: AbsolutePath,
  assets: EntryPath,
  created: string[]
): Promise<FileProblem | undefined> {
  const made = await files.makeFolder(environmentPath, assets)
  if (typeof made === 'object') return fileProblem(made.reason, assets)
  if (made === 'created') created.push(assets)
  // Ein Verweis an dieser Stelle könnte nach draußen führen.
  return (await files.kind(environmentPath, assets, { follow: false })) === 'folder'
    ? undefined
    : fileProblem('not-a-file', assets)
}

/** Wo ein neues Ticket landet (die Umgebung) und wo seine Nummer sonst noch vergeben sein kann (die aktiven Worktrees). */
interface ReviewSource {
  base: AbsolutePath
  origin: BugOrigin
  current: () => Promise<boolean>
}
interface NewTicketPlace {
  review?: ReviewSource | undefined
  environmentPath: AbsolutePath
  worktrees: readonly AbsolutePath[]
}

/** Die Namen in einem Ordner der aktiven Worktrees; einer, der sich nicht lesen lässt, nennt keine. */
async function worktreeNames(
  files: EnvironmentFiles,
  worktrees: readonly AbsolutePath[],
  folder: EntryPath
): Promise<string[]> {
  const listed = await Promise.all(worktrees.map((worktree) => namesIn(files, worktree, folder)))
  return listed.flatMap((names) => (Array.isArray(names) ? names : []))
}

/**
 * Die Namen in `issues/` und, wenn es Bilder gibt, in `issues/assets`, im
 * Hauptordner und dazu in jedem aktiven Worktree (worktree-management/12):
 * Eine Nummer, die ein Agent dort schon vergab, nimmt die App nicht noch einmal.
 */
async function namesFor(
  files: EnvironmentFiles,
  { environmentPath, worktrees }: NewTicketPlace,
  issues: EntryPath,
  assets: EntryPath | undefined
): Promise<{ issues: string[]; assets: string[] } | Refused> {
  const names = await namesIn(files, environmentPath, issues)
  if (!Array.isArray(names)) return names
  const more = assets ? await namesIn(files, environmentPath, assets) : []
  if (!Array.isArray(more)) return more
  if (worktrees.length === 0) return { issues: names, assets: more }
  const [copies, copiedAssets] = await Promise.all([
    worktreeNames(files, worktrees, issues),
    assets ? worktreeNames(files, worktrees, assets) : []
  ])
  return { issues: [...names, ...copies], assets: [...more, ...copiedAssets] }
}

/**
 * Schreibt erst die Bilder, dann das Ticket, alle mit `wx`. `taken`, wenn
 * einer der Namen schon vergeben ist; sonst bei einem Fehler dessen Meldung.
 * Ohne Ticket keine Bilder: Was schon geschrieben ist, geht wieder.
 */
async function writeTicketFiles(
  files: EnvironmentFiles,
  environmentPath: AbsolutePath,
  ticket: EntryPath,
  text: string,
  images: readonly { file: EntryPath; data: TicketImage['data'] }[],
  current?: () => Promise<boolean>
): Promise<'written' | 'taken' | { problem: FileProblem }> {
  const written: EntryPath[] = []
  const rollBack = (): Promise<unknown> => Promise.all(written.map((file) => files.remove(environmentPath, file)))
  for (const { file, data } of [...images, { file: ticket, data: text }]) {
    const made = current
      ? await files.createExclusive(environmentPath, file, data, current)
      : await files.createExclusive(environmentPath, file, data)
    if ('reason' in made) {
      await rollBack()
      return made.reason === 'exists' ? 'taken' : { problem: fileProblem(made.reason, file) }
    }
    written.push(file)
  }
  return 'written'
}

/** `issues`: der Ordner des Features, relativ zur Umgebung. */
async function writeNewTicket(
  files: EnvironmentFiles,
  place: NewTicketPlace,
  input: NewTicket,
  issues: EntryPath,
  created: string[],
  language: Language
): Promise<CreateResult> {
  const { environmentPath } = place
  const slug = folderSlug(input.title) || 'ticket'
  const assets = assetsFolder(issues, input)
  const failed = (problem: FileProblem): CreateResult => ({ kind: 'failed', ...problem, created })
  const assetsProblem = assets && (await prepareAssets(files, environmentPath, assets, created))
  if (assetsProblem) return failed(assetsProblem)
  for (let attempt = 0; attempt < CREATE_TRIES; attempt++) {
    const names = await namesFor(files, place, issues, assets)
    if (!('issues' in names)) return failed(fileProblem(names.reason, issues))
    const ticket = newTicketFiles(input, slug, issues, assets, names, language)
    if (ticket === undefined) return { kind: 'invalid', reason: 'name' }
    const text = place.review ? bugMarkdown(ticket.text, place.review.origin) : ticket.text
    const result = await writeTicketFiles(
      files,
      environmentPath,
      ticket.path,
      text,
      ticket.images,
      place.review?.current
    )
    if (result === 'written') return { kind: 'created', path: ticket.path }
    if (result !== 'taken') return failed(result.problem)
  }
  return failed(fileProblem('exists', issues))
}
