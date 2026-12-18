import { defineStore } from 'pinia'
import { shallowRef } from 'vue'
import { api } from '../app/api'
import { reportError } from '../errors/report-error'
import { latest } from '../util/latest'
import type { ImportMapping, ImportTicketType } from '../../../shared/workflow/import/mapping'
import type { ImportSurvey } from '../../../shared/workflow/import/survey'
import type { TriageStatus } from '../../../shared/workflow/model'
import {
  canImport,
  canPreview,
  emptyImportView,
  importResultOf,
  importWrites,
  rememberedMapping,
  sameFields,
  withField,
  withStatus,
  withTicketType,
  withTypeLevel,
  type FieldKey,
  type ImportDialogView,
  type ImportLevel,
  type ImportReason,
  type ProblemKind
} from '../workflow/requirements-import'
import { useEnvironmentStore } from './environment'
import { useSettingsStore } from './settings'
import { useWorkflowDialogsStore } from './workflow-dialogs'
import { useWorkflowNavigationStore } from './workflow-navigation'

/**
 * „Anforderungen importieren“ (workflow-board/62, Spec anforderungen-importieren): führt den Dialog durch
 * Quelle wählen (`workflow-import.choose`), Zuordnung (bei neuen Feldern `survey`), Vorschau und Import mit
 * Fortschritt. Jede Änderung verwirft die Vorschau; nur die letzte Antwort zählt. Die Zuordnung der Vorschau
 * merkt sich der Store je Ordner (`requirementsImport` in den Einstellungen, Entscheidung 11).
 */
export const useRequirementsImportStore = defineStore('requirements-import', () => {
  const settings = useSettingsStore()
  const environment = useEnvironmentStore()
  const workflowDialogs = useWorkflowDialogsStore()
  const navigation = useWorkflowNavigationStore()
  // Flach: Zuordnung und Vorschau gehen als Eingabe über IPC, ein Proxy von Vue ließe sich nicht kopieren. Jede
  // Änderung ersetzt das ganze View-Model.
  const view = shallowRef<ImportDialogView>(emptyImportView())
  /** Die Quelle im Hauptprozess; die Oberfläche kennt nur das Token. */
  let token: string | undefined
  const next = latest()

  const folder = (): string | undefined => environment.environment?.path
  const remembered = (): ImportMapping | undefined => {
    const path = folder()
    return path ? settings.values.requirementsImport[path] : undefined
  }
  const patch = (change: Partial<ImportDialogView>): void => {
    view.value = { ...view.value, ...change }
  }

  /** Neu beginnen; späte Antworten verwerfen sich selbst. */
  function reset(): void {
    next()
    token = undefined
    view.value = emptyImportView()
  }

  /** Die Quelle ist im Hauptprozess nicht mehr gewählt: zurück zur Wahl. */
  function lost(): void {
    reset()
    patch({ refusal: 'unknown-token' })
  }

  function refuse(reason: ImportReason): void {
    if (reason === 'unknown-token') lost()
    else patch({ refusal: reason, pending: false })
  }

  /** Ordnerdialog des Systems, dann die Übersicht; mit gemerkten anderen Feldern noch einmal gezählt. */
  async function choose(): Promise<void> {
    const isLatest = next()
    const before = view.value.phase
    patch({ phase: { kind: 'reading' }, refusal: null })
    try {
      const chosen = await api.workflowImport.choose()
      if (!isLatest()) return
      if ('reason' in chosen) {
        patch({ phase: before, refusal: chosen.reason === 'cancelled' ? null : chosen.reason })
        return
      }
      token = chosen.token
      let { survey, mapping } = chosen
      const stored = remembered()
      if (stored && !sameFields(stored.fields, survey.fields)) {
        const again = await api.workflowImport.survey({ token: chosen.token, fields: stored.fields })
        if (!isLatest()) return
        if (!('reason' in again)) ({ survey, mapping } = again)
      }
      view.value = {
        ...emptyImportView(),
        phase: { kind: 'mapping' },
        source: { name: chosen.name, files: chosen.files, skipped: chosen.skipped },
        survey,
        mapping: rememberedMapping(mapping, survey, stored),
        fieldsOpen: !survey.types.length
      }
    } catch (error) {
      if (!isLatest()) return
      reportError('Anforderungen importieren: Quelle', error)
      patch({ phase: before, refusal: 'failed' })
    }
  }

  /** Jede Änderung an der Zuordnung verwirft die Vorschau. */
  function change(mapping: ImportMapping): void {
    next()
    patch({ mapping, preview: null, openProblems: [], pending: false, refusal: null })
  }

  const setLevel = (type: string, level: ImportLevel): void => {
    if (view.value.mapping) change(withTypeLevel(view.value.mapping, type, level))
  }
  const setTicketType = (type: string, ticketType: ImportTicketType): void => {
    if (view.value.mapping) change(withTicketType(view.value.mapping, type, ticketType))
  }
  const setStatus = (value: string, status: TriageStatus): void => {
    if (view.value.mapping) change(withStatus(view.value.mapping, value, status))
  }

  /** Ein anderes Feld: Typen und Status neu gezählt; die Wahl bleibt für Werte, die es noch gibt. */
  async function setField(key: FieldKey, value: string): Promise<void> {
    const current = view.value.mapping
    const fields = current && withField(current.fields, key, value)
    if (!current || !fields || !token) return
    change({ ...current, fields })
    const isLatest = next()
    patch({ pending: true })
    try {
      const counted = await api.workflowImport.survey({ token, fields })
      if (!isLatest()) return
      if ('reason' in counted) return refuse(counted.reason)
      const survey: ImportSurvey = counted.survey
      patch({
        survey,
        mapping: rememberedMapping(counted.mapping, survey, view.value.mapping ?? undefined),
        pending: false
      })
    } catch (error) {
      if (!isLatest()) return
      reportError('Anforderungen importieren: Übersicht', error)
      refuse('failed')
    }
  }

  /** Rechnet die Vorschau, ohne zu schreiben, und merkt die Zuordnung für den Ordner. */
  async function preview(): Promise<void> {
    const mapping = view.value.mapping
    if (!canPreview(view.value) || !mapping || !token) return
    const isLatest = next()
    patch({ pending: true, refusal: null })
    try {
      const counted = await api.workflowImport.preview({ token, mapping })
      if (!isLatest()) return
      if ('reason' in counted) return refuse(counted.reason)
      patch({ preview: counted, openProblems: [], pending: false })
      const path = folder()
      if (path) settings.setEntry('requirementsImport', path, mapping)
    } catch (error) {
      if (!isLatest()) return
      reportError('Anforderungen importieren: Vorschau', error)
      refuse('failed')
    }
  }

  /** Schreibt; der Fortschritt kommt als Ereignis, nur der zu diesem Token zählt. */
  async function start(): Promise<void> {
    const { mapping, preview } = view.value
    const running = token
    if (!canImport(view.value) || !mapping || !preview || !running) return
    patch({ phase: { kind: 'writing', done: 0, total: importWrites(preview) }, refusal: null })
    const off = api.workflowImport.onProgress((progress) => {
      if (progress.token === running && view.value.phase.kind === 'writing')
        patch({ phase: { kind: 'writing', done: progress.done, total: progress.total } })
    })
    try {
      const ran = await api.workflowImport.run({ token: running, mapping })
      if ('reason' in ran) {
        patch({ phase: { kind: 'mapping' } })
        refuse(ran.reason)
      } else patch({ phase: { kind: 'done', result: importResultOf(ran) } })
    } catch (error) {
      reportError('Anforderungen importieren: Schreiben', error)
      patch({ phase: { kind: 'mapping' }, refusal: 'failed' })
    } finally {
      off()
    }
  }

  function toggleProblem(kind: ProblemKind, open: boolean): void {
    const rest = view.value.openProblems.filter((one) => one !== kind)
    patch({ openProblems: open ? [...rest, kind] : rest })
  }

  /** „Zum Feature Backlog“: zu und die Übersicht mit den neuen Epics und Features. */
  function toBacklog(): void {
    workflowDialogs.close()
    navigation.showFeatures()
  }

  return {
    view,
    reset,
    choose,
    setField,
    setLevel,
    setTicketType,
    setStatus,
    setFieldsOpen: (open: boolean) => patch({ fieldsOpen: open }),
    preview,
    start,
    toggleProblem,
    toBacklog
  }
})
