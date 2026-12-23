/**
 * Das Backlog eines Ordners (azure-devops/03, 04, ADR 0050): Ein Abruf liest erst alles aus Azure DevOps und den Stand
 * der Dateien, fragt dann nach von Hand geänderten, schreibt und entfernt zuletzt Erledigtes. Bis dahin ändert ein
 * Fehler, ein Abbruch oder eine Zeitgrenze keine Datei. Je Ordner läuft einer, über alle Fenster, und nur mit der
 * bestätigten Verbindung; er prüft sie vor jeder Änderung neu.
 */
import type { AbsolutePath } from '../../shared/brands'
import { sameConnection, type AzureConnection } from '../../shared/azure-devops/connection'
import type {
  BacklogItem,
  BacklogState,
  EditedFile,
  FetchProgress,
  FetchReason,
  FetchReport,
  KeptFile,
  OverwriteAnswer
} from '../../shared/azure-devops/backlog'
import type { AzureDevOps } from '../ports/azure-devops'
import type { Disposable } from '../ports/disposable'
import { backlogText } from './backlog-file'
import { createBacklogFolder, nameOf, type BacklogFiles, type FileChange, type FilePlan } from './backlog-folder'
import { connectionFile, type ConnectionFiles } from './connection-file'
import type { FetchLog } from './fetch-log'
import { createFieldMarkdown } from './markdown-text'
import { readWorkItems } from './read-work-items'

type FetchOutcome = { value: FetchReport } | { reason: FetchReason }

interface BacklogParts {
  azure: AzureDevOps
  files: BacklogFiles & ConnectionFiles
  /** Die einzige Verbindung, mit der etwas an den Dienst darf. */
  confirmed(root: AbsolutePath): Promise<AzureConnection | undefined>
  log: FetchLog
  now(): number
  /** Ein Abruf des Ordners begann, kam voran oder ist zu Ende: der neue Stand. */
  announce(root: AbsolutePath, state: BacklogState): void
}

/**
 * Das Fenster, das abrufen lässt. `signal`: Es ist zu Ende. `ask` fragt dort einmal nach allen von Hand geänderten
 * Dateien; ohne Antwort, also nach einem Abbruch, kommt `undefined`.
 */
export interface FetchWindow {
  signal: AbortSignal
  ask(files: EditedFile[], signal: AbortSignal): Promise<OverwriteAnswer | undefined>
}

type WorkItems = Extract<Awaited<ReturnType<typeof readWorkItems>>, { value: unknown }>['value']

const isEdited = (plan: FilePlan): plan is FileChange => 'change' in plan && !!plan.edited
/** Was auch der nächste Abruf so ließe, macht diesen nicht unvollständig. */
const isSettled = ({ why }: KeptFile): boolean => why === 'edited' || why === 'unseen'

interface AzureBacklog extends Disposable {
  state(root: AbsolutePath): Promise<BacklogState>
  /** Die Work Items aus den Dateien der Verbindung, nach Nummer; ohne Verbindung keine. */
  items(root: AbsolutePath): Promise<BacklogItem[]>
  /** Ob im Ordner ein Abruf läuft. */
  busy(root: AbsolutePath): boolean
  fetch(root: AbsolutePath, window: FetchWindow): Promise<FetchOutcome>
  /** Bricht den Abruf ab und wartet, bis er zu Ende ist. */
  cancel(root: AbsolutePath): Promise<void>
}

interface Running {
  progress: FetchProgress
  controller: AbortController
  ended?: Promise<unknown>
}

export function createAzureBacklog(parts: BacklogParts): AzureBacklog {
  const { azure, files, confirmed, log, now, announce } = parts
  const running = new Map<AbsolutePath, Running>()
  const folder = createBacklogFolder(files)
  const tools = { sha256: files.hash.sha256OfText, markdown: createFieldMarkdown() }

  /**
   * Was mit jeder Datei zu tun ist, erst das Schreiben, dann das Entfernen; noch geschieht nichts. Entfernt wird nur,
   * was Azure DevOps ausdrücklich als erledigt meldet.
   */
  async function planned(
    root: AbsolutePath,
    connection: AzureConnection,
    { open, missing }: WorkItems,
    signal: AbortSignal
  ): Promise<FilePlan[]> {
    const plans: (FilePlan | undefined)[] = []
    for (const { item, category } of open) {
      if (signal.aborted) return []
      plans.push(await folder.planWrite(root, connection, item.id, backlogText(item, category, connection, tools)))
    }
    for (const { id, standing } of missing) {
      if (signal.aborted) return []
      if (standing === 'closed') plans.push(await folder.planRemoval(root, connection, id))
      // Wieder offen: Der nächste Abruf holt den neuen Stand.
      else plans.push({ file: nameOf(id), kept: standing === 'open' ? 'changed' : 'unseen' })
    }
    return plans.filter((plan) => plan !== undefined)
  }

  /** Fragt nach den von Hand geänderten Dateien. Die Antwort gilt für die gelesenen Stände; `undefined`: keine. */
  async function decided(
    plans: readonly FilePlan[],
    ask: FetchWindow['ask'],
    signal: AbortSignal
  ): Promise<readonly FilePlan[] | undefined> {
    const edited = plans.filter(isEdited)
    if (edited.length === 0) return plans
    const files = edited.map(({ file, change, edited: known }) => ({
      file,
      ...(known?.title && { title: known.title }),
      change: change.kind === 'remove' ? ('remove' as const) : ('update' as const)
    }))
    const answer = await ask(files, signal)
    if (answer === undefined) return undefined
    if (answer === 'overwrite') return plans
    return plans.map((plan) => (isEdited(plan) ? { file: plan.file, kept: 'edited' } : plan))
  }

  /** Ändert Datei für Datei. Was dabei nicht geht, steht im Ergebnis; ein Grund beendet den Abruf. */
  async function carriedOut(
    root: AbsolutePath,
    allowed: () => Promise<boolean>,
    plans: readonly FilePlan[],
    signal: AbortSignal
  ): Promise<{ value: KeptFile[] } | { reason: FetchReason }> {
    const kept: KeptFile[] = []
    let made = false
    for (const plan of plans) {
      if ('kept' in plan) {
        kept.push({ file: plan.file, why: plan.kept })
        continue
      }
      if (!(await allowed())) return { reason: 'changed' }
      if (signal.aborted) return { reason: 'cancelled' }
      if (plan.change.kind === 'write') made ||= await folder.make(root)
      if (plan.change.kind === 'write' && !made) return { reason: 'not-written' }
      const why = await folder.apply(root, plan)
      if (why) kept.push({ file: plan.file, why })
    }
    return { value: kept.sort((one, other) => Number.parseInt(one.file, 10) - Number.parseInt(other.file, 10)) }
  }

  async function run(root: AbsolutePath, entry: Running, { ask, signal }: FetchWindow): Promise<FetchOutcome> {
    const connection = await confirmed(root)
    if (!connection) return { reason: 'changed' }
    const allowed = async () => sameConnection(connection, await confirmed(root))
    const before = await state(root)
    announce(root, before)
    const progress = (next: FetchProgress): void => {
      entry.progress = next
      announce(root, { ...before, running: next })
    }
    const known = async () => (await folder.all(root, connection)).map(({ id }) => id)
    const read = await readWorkItems({ azure, connection, signal, allowed, progress, known })
    if (signal.aborted) return { reason: 'cancelled' }
    if ('reason' in read) return read
    const plans = await planned(root, connection, read.value, signal)
    if (signal.aborted) return { reason: 'cancelled' }
    const wanted = await decided(plans, ask, signal)
    if (!wanted) return { reason: 'cancelled' }
    const done = await carriedOut(root, allowed, wanted, signal)
    if ('reason' in done) return done
    // Auch ohne Schreiben gilt der Abruf nur für die Verbindung, mit der er lief.
    if (!(await allowed())) return { reason: 'changed' }
    const incomplete = !done.value.every(isSettled)
    await log.save(root, { connection, at: now(), incomplete })
    return { value: { incomplete, kept: done.value } }
  }

  /** Die Verbindung aus der Datei, auch unbestätigt: Was im Ordner liegt, zeigt die Seite ohne Dienst. */
  const connectionOf = async (root: AbsolutePath): Promise<AzureConnection | undefined> =>
    (await connectionFile(files, root).read())?.connection

  async function state(root: AbsolutePath): Promise<BacklogState> {
    const connection = await connectionOf(root)
    const all = connection ? await folder.all(root, connection) : []
    const fetched = connection && (await log.last(root, connection))
    const edited = all.filter((file) => file.edited).length
    const progress = running.get(root)?.progress
    return { items: all.length, edited, ...(fetched && { fetched }), ...(progress && { running: progress }) }
  }

  /** Erst wenn der neue Stand gemeldet ist, gilt der Abruf als zu Ende. */
  async function finished(root: AbsolutePath, work: Promise<FetchOutcome>): Promise<FetchOutcome> {
    try {
      return await work
    } finally {
      running.delete(root)
      announce(root, await state(root))
    }
  }

  return {
    state,
    busy: (root) => running.has(root),

    async items(root) {
      const connection = await connectionOf(root)
      return connection ? folder.all(root, connection) : []
    },

    async fetch(root, { signal, ask }) {
      if (running.has(root)) return { reason: 'fetching' }
      const controller = new AbortController()
      const entry: Running = { progress: { done: 0 }, controller }
      running.set(root, entry)
      const work = finished(root, run(root, entry, { ask, signal: AbortSignal.any([controller.signal, signal]) }))
      entry.ended = work.catch(() => undefined)
      return work
    },

    async cancel(root) {
      const entry = running.get(root)
      entry?.controller.abort()
      await entry?.ended
    },

    dispose() {
      for (const { controller } of running.values()) controller.abort()
    }
  }
}
