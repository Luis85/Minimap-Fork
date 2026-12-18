/**
 * „Anforderungen importieren“ (workflow-board/60): Quelle wählen, Übersicht,
 * Vorschau und Import. Die Quelle bleibt hier im Hauptprozess, je Fenster eine;
 * ihre gelesenen Dateien hält der Import-Planer in seinem Worker (so rechnen
 * Übersicht, Vorschau und Plan auf denselben Einträgen, ohne die
 * Ereignisschleife zu blockieren). Das Fenster kennt nur das Token. Geschrieben wird nur über den Datei-Port der
 * Umgebung in deren Basisordner, nie in die Quelle.
 */
import { randomUUID } from 'node:crypto'
import { basename } from 'node:path'
import type { AbsolutePath } from '../../../shared/brands'
import { workflowImport } from '../../../shared/contract/workflow-import'
import type { FileProblem } from '../../../shared/file-problem'
import { messagesFor } from '../../../shared/i18n'
import { processLanguage } from '../../../shared/i18n/current'
import { pathPlatformFor } from '../../../shared/path-containment'
import { MAX_EPICS } from '../../../shared/workflow/config'
import { REPO_CONFIG_PATH, type WorkflowEpic } from '../../../shared/workflow/model'
import { fileHeadings } from '../../../shared/workflow/prompt'
import type { ImportMapping } from '../../../shared/workflow/import/mapping'
import { defaultImportMapping } from '../../../shared/workflow/import/survey-model'
import { disposeAll } from '../../lifecycle'
import { publish } from '../../page/publish'
import { WindowPart, type ScopeOf } from '../../page/connection-scope'
import type { Connection } from '../../ports/connection'
import type { DialogHost } from '../../ports/host-dialog'
import type { Disposable } from '../../ports/disposable'
import type { HostPlatform } from '../../ports/host-platform'
import type { ImportPlanner, PlannerSource } from '../../ports/import-planner'
import type { MarkdownSource } from '../../ports/markdown-source'
import {
  IMPORT_SOURCE_LIMITS,
  importOverlap,
  readImportExisting,
  saveConfigState,
  workflowConfigOf,
  workflowState,
  writeImport,
  type BoardWrite
} from '../../workflow'
import type { WorkflowParts } from './workflow'
import type { AppRouter } from '../sender'

/** Was die Routen des Imports brauchen; der Rest wie beim Board. */
interface WorkflowImportParts extends Pick<
  WorkflowParts,
  'files' | 'board' | 'appData' | 'appFiles' | 'registry' | 'log'
> {
  markdownSource: MarkdownSource
  importPlanner: ImportPlanner
  system: { dialog: Pick<DialogHost, 'chooseFolder'> }
  scopes: { scopeOf: ScopeOf }
  platform: Pick<HostPlatform, 'id'>
}

/** So oft versucht der Import, die Epics in eine sich ändernde Konfiguration zu schreiben. */
const SAVE_TRIES = 3

/** Die gewählte Quelle eines Fensters. */
interface Selection {
  token: string
  environment: AbsolutePath
  /** Der volle Pfad der Quelle; bleibt im Hauptprozess, für die Prüfung vor dem Schreiben. */
  source: string
  /** Die gelesenen Dateien im Worker des Planers. */
  planned: PlannerSource
}

const texts = () => {
  const language = processLanguage()
  const words = messagesFor(language).workflow.requirementsImport
  return {
    withoutFeature: words.withoutFeature,
    file: { criteria: fileHeadings[language].criteria, ...words.file }
  }
}

export function routeWorkflowImport(router: AppRouter, parts: WorkflowImportParts): Disposable {
  const { scopeOf } = parts.scopes
  const platform = pathPlatformFor(parts.platform.id)
  /** Umgebungen, in die gerade ein Import schreibt. */
  const running = new Set<AbsolutePath>()
  const selections = new WindowPart<{ current?: Selection | undefined; dispose(): void }>()
  const holder = (sender: Connection) =>
    selections.of(scopeOf(sender), () => ({
      current: undefined as Selection | undefined,
      dispose() {
        this.current?.planned.release()
        this.current = undefined
      }
    }))
  /** Die Wahl des Fensters zum Token, solange es noch denselben Ordner zeigt. */
  const selected = (sender: Connection, token: string): Selection | undefined => {
    const current = selections.find(scopeOf(sender))?.current
    const environment = parts.registry.environmentOf(sender)?.path
    return current?.token === token && current.environment === environment ? current : undefined
  }
  const boardWrite = async (environmentPath: AbsolutePath): Promise<BoardWrite> => ({
    state: parts.board.state,
    files: parts.files,
    environmentPath,
    config: await workflowConfigOf(parts, environmentPath),
    language: processLanguage()
  })
  const planFor = async (selection: Selection, mapping: ImportMapping) => {
    const write = await boardWrite(selection.environment)
    const existing = await readImportExisting(write, texts().withoutFeature)
    return 'reason' in existing ? existing : { write, args: { mapping, existing, labels: texts() } }
  }

  /**
   * Neue Epics in die Konfiguration, auf den Stand, der gerade gilt; ändert er
   * sich dazwischen, noch einmal. Mehr als `MAX_EPICS` liest die Konfiguration
   * nicht: die übrigen entstehen nicht, ihre Features sind dann „nicht eingetragen“.
   */
  async function saveEpics(environment: AbsolutePath, epics: readonly WorkflowEpic[]): Promise<string[] | FileProblem> {
    for (let attempt = 0; attempt < SAVE_TRIES; attempt++) {
      const state = await workflowState(parts, environment)
      const known = new Set(state.config.epics.map(({ id }) => id))
      const added = epics.filter(({ id }) => !known.has(id)).slice(0, MAX_EPICS - state.config.epics.length)
      if (!added.length) return []
      const wanted = { ...state.config, epics: [...state.config.epics, ...added] }
      const saved = await saveConfigState(parts, environment, wanted, state.hash)
      if (saved.kind === 'saved') return added.map(({ id }) => id)
      if (saved.kind === 'failed') return { reason: saved.reason, entry: saved.entry }
    }
    return { reason: 'changed', entry: REPO_CONFIG_PATH }
  }

  /** Liegt der Basisordner in der Quelle oder sie in ihm, schriebe der Import in die Quelle; nicht auflösbar: `failed`. */
  async function overlapReason(environment: AbsolutePath, source: string) {
    const overlap = await importOverlap(parts, environment, source, platform)
    if (overlap === 'unresolved') return { reason: 'failed' as const }
    return overlap ? { reason: overlap } : undefined
  }

  const area = router.area(workflowImport, {
    choose: async (_input, sender) => {
      const environment = parts.registry.environmentOf(sender)?.path
      if (!environment) return { reason: 'no-environment' as const }
      const chosen = await parts.system.dialog.chooseFolder(sender)
      if (chosen === null) return { reason: 'cancelled' as const }
      const overlap = await overlapReason(environment, chosen)
      if (overlap) return overlap
      const read = await parts.markdownSource.readMarkdown(chosen, IMPORT_SOURCE_LIMITS)
      if ('reason' in read) return read
      if (!read.files.length) return { reason: 'no-files' as const }
      const planned = await parts.importPlanner.open(read.files)
      if ('reason' in planned) return planned
      const survey = await planned.survey()
      if ('reason' in survey) {
        planned.release()
        return survey
      }
      const selection: Selection = { token: randomUUID(), environment, source: chosen, planned }
      const window = holder(sender)
      window.current?.planned.release()
      window.current = selection
      return {
        token: selection.token,
        name: basename(chosen),
        files: read.files.length,
        skipped: read.skipped,
        survey,
        mapping: defaultImportMapping(survey)
      }
    },
    survey: async ({ token, fields }, sender) => {
      const selection = selected(sender, token)
      if (!selection) return { reason: 'unknown-token' as const }
      const survey = await selection.planned.survey(fields)
      return 'reason' in survey ? survey : { survey, mapping: defaultImportMapping(survey) }
    },
    preview: async ({ token, mapping }, sender) => {
      const selection = selected(sender, token)
      if (!selection) return { reason: 'unknown-token' as const }
      const planned = await planFor(selection, mapping)
      return 'reason' in planned ? planned : selection.planned.preview(planned.args)
    },
    run: async ({ token, mapping }, sender) => {
      const selection = selected(sender, token)
      if (!selection) return { reason: 'unknown-token' as const }
      // Je Umgebung ein Lauf, auch über Fenster und Token hinweg (ein neu geladenes Fenster wählt neu).
      if (running.has(selection.environment)) return { reason: 'busy' as const }
      running.add(selection.environment)
      try {
        const overlap = await overlapReason(selection.environment, selection.source)
        if (overlap) return overlap
        const planned = await planFor(selection, mapping)
        if ('reason' in planned) return planned
        const { write, args } = planned
        const plan = await selection.planned.plan(args)
        if ('reason' in plan) return plan
        const result = await writeImport(write, plan, texts().file, {
          saveEpics: (epics) => saveEpics(selection.environment, epics),
          progress: (done, total) => publish(sender, workflowImport.progress, { token, done, total })
        })
        // Ein eben angelegter Basisordner braucht einen Wächter.
        parts.board.watch.showWorkflow(selection.environment, write.config.root, sender)
        parts.board.watch.refreshWorkflow(sender)
        return result
      } finally {
        running.delete(selection.environment)
      }
    }
  })
  return disposeAll([area, selections], parts.log)
}
