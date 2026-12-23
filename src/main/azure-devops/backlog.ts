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
import type { Confirmation } from './confirmations'
import { createBacklogFolder, nameOf, type BacklogFiles, type FileChange, type FilePlan } from './backlog-folder'
import type { KeptAnswer, KeptAnswers } from './kept-answers'
import { connectionFile, type ConnectionFiles } from './connection-file'
import type { FetchLog } from './fetch-log'
import { createFieldMarkdown } from './markdown-text'
import { readWorkItems } from './read-work-items'

type FetchOutcome = { value: FetchReport } | { reason: FetchReason }

interface BacklogParts {
  azure: AzureDevOps
  files: BacklogFiles & ConnectionFiles
  /** Die einzige Verbindung, mit der etwas an den Dienst darf. */
  confirmed(root: AbsolutePath): Promise<Confirmation | undefined>
  log: FetchLog
  answers: KeptAnswers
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
type OpenItem = WorkItems['open'][number]

/** Was mit einer Datei zu tun ist und zu welcher Revision in Azure DevOps. */
type Plan = FilePlan & { id: number; revision?: number | undefined }
type EditedPlan = Plan & FileChange

const isEdited = (plan: Plan): plan is EditedPlan => 'change' in plan && !!plan.edited
const changeOf = ({ change }: FileChange): KeptAnswer['change'] => (change.kind === 'remove' ? 'remove' : 'update')
/** Warum eine Datei bleibt, deren Work Item nicht erledigt ist. Wieder offen: Der nächste Abruf holt den neuen Stand. */
const whyStaying = (standing: 'open' | 'unseen' | undefined): KeptFile['why'] =>
  standing === 'open' ? 'changed' : 'unseen'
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
  const { azure, files, confirmed, log, answers, now, announce } = parts
  const running = new Map<AbsolutePath, Running>()
  const folder = createBacklogFolder(files)
  const tools = { sha256: files.hash.sha256OfText, markdown: createFieldMarkdown() }

  /** `undefined`: Aus dem Work Item wurde kein Text. Das trifft nur seine Datei, nicht den ganzen Abruf. */
  function textOf({ item, category }: OpenItem, connection: AzureConnection): string | undefined {
    try {
      return backlogText(item, category, connection, tools)
    } catch {
      return undefined
    }
  }

  /**
   * Was mit jeder Datei zu tun ist, erst das Schreiben, dann das Entfernen; noch geschieht nichts. Entfernt wird nur,
   * was Azure DevOps ausdrücklich als erledigt meldet.
   */
  async function planned(
    root: AbsolutePath,
    connection: AzureConnection,
    { open, missing }: WorkItems,
    signal: AbortSignal
  ): Promise<Plan[]> {
    const plans: Plan[] = []
    const add = (id: number, revision: number | undefined, plan: FilePlan | undefined): void => {
      if (plan) plans.push({ ...plan, id, revision })
    }
    for (const { item, category } of open) {
      if (signal.aborted) return []
      const text = textOf({ item, category }, connection)
      const plan: FilePlan | undefined =
        text === undefined
          ? { file: nameOf(item.id), kept: 'not-written' }
          : await folder.planWrite(root, connection, item, text)
      add(item.id, item.revision, plan)
    }
    for (const { id, standing, revision } of missing) {
      if (signal.aborted) return []
      if (standing === 'closed') add(id, revision, await folder.planRemoval(root, connection, { id, revision }))
      else add(id, revision, { file: nameOf(id), kept: whyStaying(standing) })
    }
    return plans
  }

  /**
   * Fragt nach den von Hand geänderten Dateien, außer der Nutzer hat eine zu genau diesem Stand schon behalten
   * (Entscheidung 23). Die Antwort gilt für die genannten Dateien im gelesenen Stand; `undefined`: keine.
   */
  async function decided(
    root: AbsolutePath,
    connection: AzureConnection,
    plans: readonly Plan[],
    ask: (files: EditedFile[]) => Promise<OverwriteAnswer | undefined>
  ): Promise<{ plans: readonly Plan[]; answers: KeptAnswer[]; asked: boolean } | undefined> {
    const before = new Map((await answers.of(root, connection)).map((answer) => [answer.id, answer]))
    const isAnswered = (plan: EditedPlan): boolean => {
      const answer = before.get(plan.id)
      return answer?.revision === plan.revision && answer?.change === changeOf(plan)
    }
    const open = plans.filter(isEdited).filter((plan) => !isAnswered(plan))
    const files = open.map((plan) => ({
      file: plan.file,
      ...(plan.edited?.title && { title: plan.edited.title }),
      change: changeOf(plan)
    }))
    const answer = files.length > 0 ? await ask(files) : 'keep'
    if (answer === undefined) return undefined
    const asked = new Set(open.map(({ id }) => id))
    const staying = (plan: Plan): boolean => isEdited(plan) && (answer === 'keep' || !asked.has(plan.id))
    const kept = open.flatMap((plan) =>
      answer === 'keep' && plan.revision !== undefined
        ? { id: plan.id, revision: plan.revision, change: changeOf(plan) }
        : []
    )
    return {
      plans: plans.map((plan) => (staying(plan) ? { id: plan.id, file: plan.file, kept: 'edited' } : plan)),
      asked: files.length > 0,
      answers: [...[...before.values()].filter(({ id }) => !asked.has(id)), ...kept]
    }
  }

  /**
   * Eine Frage kann lange offen sein: Danach verschwindet nur, was auch jetzt noch als erledigt gilt. Scheitert das
   * Nachlesen, endet der Abruf mit dem Grund, und keine Datei ist geändert.
   */
  async function stillClosed(
    plans: readonly Plan[],
    standings: WorkItems['standings']
  ): Promise<{ value: readonly Plan[] } | { reason: FetchReason }> {
    const removals = new Set(
      plans.flatMap((plan) => ('change' in plan && plan.change.kind === 'remove' ? plan.id : []))
    )
    const read = await standings([...removals])
    if ('reason' in read) return read
    const now = new Map(read.value.map(({ id, standing }) => [id, standing]))
    return {
      value: plans.map((plan) => {
        const standing = now.get(plan.id)
        if (!removals.has(plan.id) || standing === 'closed') return plan
        return { id: plan.id, file: plan.file, kept: whyStaying(standing) }
      })
    }
  }

  /** Merkt sich die Antworten zu Dateien, die noch von Hand geändert sind; die übrigen sind vergessen. */
  async function remember(
    root: AbsolutePath,
    connection: AzureConnection,
    current: readonly KeptAnswer[]
  ): Promise<void> {
    const before = await answers.of(root, connection)
    if (before.length === 0 && current.length === 0) return
    const edited = new Set((await folder.all(root, connection)).flatMap((item) => (item.edited ? item.id : [])))
    const next = current.filter(({ id }) => edited.has(id))
    if (JSON.stringify(next) !== JSON.stringify(before)) await answers.save(root, connection, next)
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
    const confirmation = await confirmed(root)
    if (!confirmation) return { reason: 'changed' }
    const { connection, projectName = connection.project } = confirmation
    const allowed = async () => sameConnection(connection, (await confirmed(root))?.connection)
    const before = await state(root)
    announce(root, before)
    const progress = (next: FetchProgress): void => {
      entry.progress = next
      announce(root, { ...before, running: next })
    }
    const known = async () => (await folder.all(root, connection)).map(({ id }) => id)
    const read = await readWorkItems({ azure, connection, projectName, signal, allowed, progress, known })
    if (signal.aborted) return { reason: 'cancelled' }
    if ('reason' in read) return read
    // So alt ist der Stand der Dateien, auch wenn eine Frage danach lange offen bleibt.
    const readAt = now()
    const plans = await planned(root, connection, read.value, signal)
    if (signal.aborted) return { reason: 'cancelled' }
    const wanted = await decided(root, connection, plans, (files) => ask(files, signal))
    if (!wanted || signal.aborted) return { reason: 'cancelled' }
    if (!(await allowed())) return { reason: 'changed' }
    // Vor dem Schreiben: Bricht es ab, gilt die Antwort trotzdem.
    await remember(root, connection, wanted.answers)
    const current = wanted.asked ? await stillClosed(wanted.plans, read.value.standings) : { value: wanted.plans }
    if (signal.aborted) return { reason: 'cancelled' }
    if ('reason' in current) return current
    const done = await carriedOut(root, allowed, current.value, signal)
    if ('reason' in done) return done
    // Auch ohne Schreiben gilt der Abruf nur für die Verbindung, mit der er lief.
    if (!(await allowed())) return { reason: 'changed' }
    const incomplete = !done.value.every(isSettled)
    await log.save(root, { connection, at: readAt, incomplete })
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
