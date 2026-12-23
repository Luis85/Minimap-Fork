/**
 * Das Backlog eines Ordners (azure-devops/03, ADR 0050): Ein Abruf liest erst alles aus Azure DevOps und den Stand der
 * Dateien, dann schreibt er. Bis dahin ändert ein Fehler, ein Abbruch oder eine Zeitgrenze keine Datei. Je Ordner läuft
 * einer, über alle Fenster, und nur mit der bestätigten Verbindung; er prüft sie vor jedem Schreiben neu.
 */
import type { AbsolutePath } from '../../shared/brands'
import { sameConnection, type AzureConnection } from '../../shared/azure-devops/connection'
import type { BacklogState, FetchProgress, FetchReason, FetchResult, KeptFile } from '../../shared/azure-devops/backlog'
import type { AzureDevOps } from '../ports/azure-devops'
import type { Disposable } from '../ports/disposable'
import { backlogText } from './backlog-file'
import { createBacklogFolder, type BacklogFiles, type FilePlan } from './backlog-folder'
import { connectionFile, type ConnectionFiles } from './connection-file'
import type { FetchLog } from './fetch-log'
import { createFieldMarkdown } from './markdown-text'
import { readOpenItems, type OpenItem } from './read-open-items'

type FetchOutcome = { value: FetchResult } | { reason: FetchReason }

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

interface AzureBacklog extends Disposable {
  state(root: AbsolutePath): Promise<BacklogState>
  /** `signal`: Das Fenster, das abrufen lässt, ist zu Ende. */
  fetch(root: AbsolutePath, signal: AbortSignal): Promise<FetchOutcome>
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

  /** Der Stand der Dateien zu allen gelesenen Work Items; noch wird nichts geschrieben. */
  async function planned(
    root: AbsolutePath,
    connection: AzureConnection,
    items: readonly OpenItem[],
    signal: AbortSignal
  ): Promise<FilePlan[]> {
    const plans: FilePlan[] = []
    for (const { item, category } of items) {
      if (signal.aborted) break
      const plan = await folder.plan(root, connection, item.id, backlogText(item, category, connection, tools))
      if (plan) plans.push(plan)
    }
    return plans
  }

  /** Schreibt Datei für Datei. Was dabei nicht geht, steht im Ergebnis; ein Grund beendet den Abruf. */
  async function written(
    root: AbsolutePath,
    allowed: () => Promise<boolean>,
    plans: readonly FilePlan[],
    signal: AbortSignal
  ): Promise<{ value: KeptFile[] } | { reason: FetchReason }> {
    const kept: KeptFile[] = []
    let made = false
    for (const { file, write, kept: before } of plans) {
      let why = before
      if (write) {
        if (!(await allowed())) return { reason: 'changed' }
        if (signal.aborted) return { reason: 'cancelled' }
        made ||= await folder.make(root)
        if (!made) return { reason: 'not-written' }
        why = await folder.write(root, file, write)
      }
      if (why) kept.push({ file, why })
    }
    return { value: kept }
  }

  async function run(root: AbsolutePath, entry: Running, signal: AbortSignal): Promise<FetchOutcome> {
    const connection = await confirmed(root)
    if (!connection) return { reason: 'changed' }
    const allowed = async () => sameConnection(connection, await confirmed(root))
    const before = await state(root)
    announce(root, before)
    const progress = (next: FetchProgress): void => {
      entry.progress = next
      announce(root, { ...before, running: next })
    }
    const read = await readOpenItems({ azure, connection, signal, allowed, progress })
    if (signal.aborted) return { reason: 'cancelled' }
    if ('reason' in read) return read
    const plans = await planned(root, connection, read.value, signal)
    if (signal.aborted) return { reason: 'cancelled' }
    const done = await written(root, allowed, plans, signal)
    if ('reason' in done) return done
    // Auch ohne Schreiben gilt der Abruf nur für die Verbindung, mit der er lief.
    if (!(await allowed())) return { reason: 'changed' }
    const incomplete = done.value.some(({ why }) => why !== 'edited')
    await log.save(root, { connection, at: now(), incomplete })
    return { value: { incomplete, kept: done.value } }
  }

  async function state(root: AbsolutePath): Promise<BacklogState> {
    const connection = (await connectionFile(files, root).read())?.connection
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

    async fetch(root, signal) {
      if (running.has(root)) return { reason: 'fetching' }
      const controller = new AbortController()
      const entry: Running = { progress: { done: 0 }, controller }
      running.set(root, entry)
      const work = finished(root, run(root, entry, AbortSignal.any([controller.signal, signal])))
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
