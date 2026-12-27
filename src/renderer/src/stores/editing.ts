import { toLf } from '../../../shared/text-shape'
import { defineStore } from 'pinia'
import { computed, shallowReactive, shallowRef } from 'vue'
import { api } from '../app/api'
import { followOnce } from '../composables/use-followers'
import { m } from '../composables/use-i18n'
import type { EditGuard } from '../explorer/edit-guard'
import { createParkedDrafts } from '../explorer/parked-drafts'
import { createAnswerEnds, saveLate, type UnsavedState } from '../frame/leave-answers'
import type { GuardDecision } from '../frame/leaving'
import type { LeaveDraft } from '../frame/view-contract'
import { createWindowLeave } from '../frame/window-leave'
import { inScope, type PaneId, type PaneScope } from '../../../shared/pane'
import { useSettingsStore } from './settings'

interface AskChoice {
  id: string
  label: string
}

export interface Ask {
  /** Jede Rückfrage hat eine neue Nummer, damit sich ihr Dialog neu aufbaut. */
  id: number
  message: string
  /** Zeilen bleiben Zeilen. */
  detail?: string
  /** Eine eigene, deutliche Warnung unter dem Text, etwa vor dem Löschen von `.git`. */
  warning?: string
  choices: AskChoice[]
  /** Der vorgewählte Knopf. Ohne Angabe der erste. */
  defaultId?: string
  /** Esc und das Schließen des Dialogs wählen dies. */
  cancelId: string
  resolve(id: string): void
}

/** Rückfrage „Speichern, Verwerfen, Abbrechen“. */
type UnsavedChoice = 'save' | 'discard' | 'cancel'

/** Eine Datei in einem Feld mit ihrem Wächter. */
interface OpenFile {
  pane: PaneId
  guard: EditGuard
}

const textOf = (guard: EditGuard): string | undefined => guard.snapshot()?.draft

/**
 * Eine Antwort zu dieser Datei gilt dem Text, der jetzt da steht (`leave-answers.ts`). Genannt ist die Datei, nicht ihr
 * Wächter: Kommt ihr Tab unterwegs nach vorn, hält ein neuer denselben Entwurf (`takeParked`). Pfade sind relativ zur
 * Umgebung, und ein Fenster hat eine.
 */
const about = (guard: EditGuard): GuardDecision => ({ of: [[guard.path, { state: textOf(guard) }]] })

/** „Speichern“: Die Antwort gilt dem Text, der gesichert wird. */
function saving(guard: EditGuard, save: () => Promise<boolean>) {
  const entry = { state: textOf(guard) }
  return {
    of: [[guard.path, entry]],
    save() {
      entry.state = textOf(guard)
      return save()
    }
  } satisfies GuardDecision
}

/** „Verwerfen“ beim Schließen des Fensters: Die Sicherung fällt erst mit seinem Ende weg, und nur dieser Text. */
async function discardWithWindow(guard: EditGuard): Promise<GuardDecision> {
  const answer = about(guard)
  const revision = await guard.draftRevision?.()
  return { ...answer, ...(revision && { drafts: [{ path: guard.path, revision }] }) }
}

/**
 * Die Dateien im Editor und was beim Verlassen mit ihren ungespeicherten
 * Änderungen geschieht. Jede offene Datei meldet sich mit der ID ihres Feldes an.
 */
export const useEditingStore = defineStore('editing', () => {
  const settings = useSettingsStore()
  /** „Automatisch speichern“, für die ganze App (Menü Datei). */
  const autoSave = computed(() => settings.values.autoSave)
  const guards = shallowReactive(new Map<PaneId, EditGuard>())
  /** Entwürfe in Feldern, deren Tab gerade hinten steht (Entscheidung 21): Ihr Wächter bleibt in `guards`. */
  const parked = createParkedDrafts(guards)
  /** Die Rückfrage, die gerade zu sehen ist. */
  const asking = shallowRef<Ask>()
  let queue: Promise<unknown> = Promise.resolve()
  let askCount = 0
  /** Alte Wächter, die sich ein „Verwerfen“ schon mit ihrer Antwort merken, bis ihr Weg endet. */
  const answerEnds = createAnswerEnds()
  /** Fenster schließen, App beenden: erst die weiteren Ansichten, dann die Dateien im Editor. */
  const windowLeave = createWindowLeave({
    answer: (answer) => api.app.answerLeave(answer),
    asking: (requestId) => api.app.checkingLeave({ requestId }),
    files: (except) => askLeave('all', { except, window: true }),
    unsavedFiles: (except) => unsaved('all', except),
    ended: answerEnds.ended
  })

  function register(pane: PaneId, guard: EditGuard): void {
    guards.set(pane, guard)
  }

  /** Nur wenn noch `guard` eingetragen ist, nicht die Datei, die inzwischen im Feld steht. */
  function unregister(pane: PaneId, guard: EditGuard): void {
    if (guards.get(pane) === guard) guards.delete(pane)
  }

  /** Eine Rückfrage nach der anderen: Zwei Dialoge zugleich gäbe es nicht. */
  function ask(question: Omit<Ask, 'id' | 'resolve'>): Promise<string> {
    const shown = new Promise<string>((resolve) => {
      queue = queue.then(
        () =>
          new Promise<void>((done) => {
            asking.value = {
              ...question,
              id: ++askCount,
              resolve(id) {
                asking.value = undefined
                resolve(id)
                done()
              }
            }
            // Eine Rückfrage zu einem Fenster im Hintergrund soll man sehen.
            api.app.focusWindow()
          })
      )
    })
    return shown
  }

  function askUnsaved(name: string): Promise<UnsavedChoice> {
    return askUnsavedWith(m().files.editing.unsaved(name))
  }

  async function askUnsavedWith(message: string): Promise<UnsavedChoice> {
    const text = m().files.editing
    return (await ask({
      message,
      detail: text.unsavedDetail,
      choices: [
        { id: 'save', label: text.save },
        { id: 'discard', label: text.discard },
        { id: 'cancel', label: text.cancel }
      ],
      cancelId: 'cancel'
    })) as UnsavedChoice
  }

  /** Eine Rückfrage für alle diese Dateien (Entscheidung 21): eine mit ihrem Namen, mehrere zusammen. */
  function askAllUnsaved(open: readonly EditGuard[]): Promise<UnsavedChoice> {
    const names = open.map(({ name }) => name)
    return names.length === 1 ? askUnsaved(names[0]!) : askUnsavedWith(m().files.editing.unsavedMany(names))
  }

  /** Die Datei ist nicht mehr, wie der Editor sie geladen hat. `true`: Überschreiben. */
  async function askOverwrite(name: string): Promise<boolean> {
    const text = m().files.editing
    return (
      (await ask({
        message: text.changedOutside(name),
        detail: text.changedOutsideDetail,
        choices: [
          { id: 'overwrite', label: text.overwrite },
          { id: 'cancel', label: text.cancel }
        ],
        cancelId: 'cancel'
      })) === 'overwrite'
    )
  }

  /** Ob in einem der Felder ungespeicherte Änderungen stehen. */
  const hasUnsaved = (panes: PaneScope = 'all'): boolean => unsaved(panes).length > 0

  /** Speichert sich diese Datei von selbst? */
  const savesItself = (guard: EditGuard): boolean => autoSave.value && guard.canAutoSave()

  /** Die ungespeicherten Dateien der Felder, je Pfad mit ihrem Text; ohne die Felder in `except`. */
  function unsaved(panes: PaneScope, except?: ReadonlySet<PaneId>): UnsavedState {
    const open = inScope(guards.keys(), panes).flatMap((pane) => (except?.has(pane) ? [] : (guards.get(pane) ?? [])))
    const dirty = open.filter((guard) => guard.isDirty() && !parked.stale(guard))
    return dirty.map((guard) => [
      guard.path,
      { state: textOf(guard), ...(savesItself(guard) && { save: () => guard.autoSave() }) }
    ])
  }

  /** Ob das Fenster irgendwo Ungespeichertes hat, auch in den weiteren Ansichten. */
  function windowUnsaved(): boolean {
    if (windowLeave.unsaved()) return true
    const answered = windowLeave.answered()
    return [...guards].some(([pane, guard]) => !answered.has(pane) && guard.isDirty() && !parked.stale(guard))
  }

  /** Die Wächter der Felder mit ungespeicherten Änderungen; was ein abgehängtes Feld nicht mehr hält, nicht. */
  function dirtyIn(panes: PaneScope): OpenFile[] {
    parked.prune()
    return inScope(guards.keys(), panes).flatMap((pane) => {
      const guard = guards.get(pane)
      return guard?.isDirty() ? [{ pane, guard }] : []
    })
  }

  /**
   * Prüft vor einem Weg, der die Dateien der Felder verlässt, ob das geht. Ist
   * „Automatisch speichern“ an, speichert die App sofort und fragt nicht. Gelingt
   * es nicht, oder ist es aus, fragt sie einmal für alle übrigen Dateien. Erst wenn
   * entschieden ist, wird gespeichert und verworfen: Mit „Abbrechen“ bleibt
   * alles, wie es war. `older` sind Antworten, die schon feststehen, `now` sagt vor dem
   * Verwerfen, was sie zusammen decken müssen (`saveLate`).
   */
  async function confirmLeave(
    panes: PaneScope = 'all',
    drafts?: LeaveDraft[],
    older: readonly GuardDecision[] = [],
    now: () => UnsavedState | undefined = () => unsaved(panes)
  ): Promise<boolean> {
    const decisions = await askLeave(panes, { window: !!drafts })
    if (!decisions) return false
    // Eine Datei nach der anderen; sobald eine scheitert, bleibt alles.
    for (const { save } of decisions) if (save && !(await save())) return false
    if (!(await saveLate([...older, ...decisions], now))) return false
    for (const decision of decisions) {
      decision.finish?.()
      drafts?.push(...(decision.drafts ?? []))
    }
    return true
  }

  /**
   * Die Fragen von `confirmLeave`, ohne auszuführen, was der Nutzer wählt; `undefined`: Abbrechen. `window`: Das Fenster
   * schließt, eine verworfene Sicherung fällt dann erst mit ihm weg. `except`: Felder, für die ihre Ansicht antwortet.
   * `onAsk` läuft, bevor die Rückfrage steht.
   */
  async function askLeave(
    panes: PaneScope,
    { except, window = false, onAsk }: { except?: ReadonlySet<PaneId>; window?: boolean; onAsk?: () => void } = {}
  ): Promise<GuardDecision[] | undefined> {
    const saved: GuardDecision[] = []
    const asking: EditGuard[] = []
    for (const { pane, guard } of dirtyIn(panes)) {
      if (except?.has(pane)) continue
      const { of, save } = saving(guard, () => guard.autoSave())
      if (savesItself(guard) && (await save())) saved.push({ of })
      else asking.push(guard)
    }
    if (!asking.length) return saved
    onAsk?.()
    const choice = await askAllUnsaved(asking)
    if (choice === 'cancel') return undefined
    const answers = asking.map((guard): GuardDecision | Promise<GuardDecision> => {
      // Auch wenn das Feld inzwischen weg ist, etwa mit seinem Tab: Der Nutzer wählte „Speichern“ für diese Datei.
      if (choice === 'save') return saving(guard, () => guard.save())
      return window ? discardWithWindow(guard) : { ...about(guard), finish: () => guard.discardDraft?.() }
    })
    return [...saved, ...(await Promise.all(answers))]
  }

  /**
   * Sammelt die Antworten, ohne sie auszuführen: eine Rückfrage für alle Dateien, die nicht von selbst speichern,
   * etwa beim Schließen eines Tabs (Entscheidung 21). Ein Schreibkonflikt bleibt im Editor lösbar.
   */
  async function prepareLeave(
    panes: readonly PaneId[],
    current: () => boolean,
    onAsk?: () => void
  ): Promise<GuardDecision[] | undefined> {
    if (!current()) return undefined
    const dirty = dirtyIn(panes)
    // Ein Konflikt nach der Rückfrage bricht den Wechsel ab, ohne eine Datei zu überschreiben.
    const quietly = ({ pane, guard }: OpenFile): GuardDecision =>
      saving(guard, () => (guards.get(pane) === guard ? guard.autoSave() : Promise.resolve(false)))
    const automatic = dirty.filter(({ guard }) => savesItself(guard))
    const asking = dirty.filter((entry) => !automatic.includes(entry))
    const decisions = automatic.map(quietly)
    if (!asking.length) return decisions
    onAsk?.()
    const choice = await askAllUnsaved(asking.map(({ guard }) => guard))
    if (choice === 'cancel' || !current() || asking.some(({ pane, guard }) => guards.get(pane) !== guard))
      return undefined
    for (const file of asking) {
      const { guard } = file
      if (choice === 'save') decisions.push(quietly(file))
      else decisions.push({ ...about(guard), ...(guard.discardDraft && { finish: guard.discardDraft }) })
    }
    return decisions
  }

  /**
   * Neue Dateien, die es noch nicht gibt (native-agent-sessions/57, „Hinzufügen“): Ihr Feld zeigt einen leeren
   * Editor statt „fehlt“; geschrieben wird erst beim Speichern, und nur, solange die Datei weiter fehlt.
   */
  const newFiles = shallowReactive(new Set<string>())
  const startNewFile = (path: string) => void newFiles.add(path)
  const isNewFile = (path: string) => newFiles.has(path)
  const forgetNewFile = (path: string) => void newFiles.delete(path)

  /** Hört auf den Hauptprozess, solange das Fenster offen ist. */
  const follow = followOnce(() => [
    api.app.onUnsavedQuestion((requestId) => api.app.answerUnsaved({ requestId, unsaved: windowUnsaved() })),
    api.app.onLeaveForReload(windowLeave.reload),
    // Fenster schließen und App beenden: Der Hauptprozess wartet auf die Antwort. Der eine Empfänger des Fensters.
    api.app.onLeaveRequested(windowLeave.request)
  ])

  function exportDiagram(request: Parameters<typeof api.preview.exportDiagram>[0]) {
    return api.preview.exportDiagram(request)
  }

  function saveDocumentImage(request: Parameters<typeof api.preview.saveDocumentImage>[0]) {
    return api.preview.saveDocumentImage(request)
  }

  /** Speichert eine Datei aus dem Editor; Argumente und Antwort gehen unverändert durch. */
  function savePreview(request: Parameters<typeof api.preview.save>[0]): ReturnType<typeof api.preview.save> {
    return api.preview.save(request)
  }

  /** Die Freigabe gilt für diese Umgebung bis zum Schließen des Fensters. */
  let reviewsConfirmed = false
  const reviewRevision = shallowRef(0)
  async function saveReviewNote(
    change: Parameters<typeof api.preview.saveReviewNote>[0],
    current: () => boolean = () => true
  ) {
    const text = m().files.editing
    if (!reviewsConfirmed) {
      const choice = await ask({
        message: text.reviewTitle,
        detail: text.reviewGit,
        choices: [
          { id: 'save', label: text.save },
          { id: 'cancel', label: text.cancel }
        ],
        defaultId: 'cancel',
        cancelId: 'cancel'
      })
      if (choice !== 'save') return { reason: 'cancelled' } as const
      reviewsConfirmed = true
    }
    if (!current()) return { reason: 'changed' } as const
    const saved = await api.preview.saveReviewNote(change)
    if (saved && 'note' in saved) reviewRevision.value++
    return saved
  }

  /** Auch ungesicherte Änderungen zwischen Tastendruck und nächster Entwurfssicherung beachten. */
  function matchesReviewSource(path: string, source: string) {
    const text = toLf(source)
    for (const guard of guards.values()) {
      if (guard.path !== path) continue
      const state = guard.snapshot()
      if (state && toLf(state.draft) !== text) return false
    }
    return true
  }
  async function currentReviews(path: string, notes: { id: string; version: string }[]) {
    if (!notes.length) return true
    const result = await api.preview.reviewNotes(path).catch(() => undefined)
    if (!result || 'reason' in result) return false
    const revisions = new Map(
      result.notes
        .filter(({ note }) => note.path === path && note.status === 'open')
        .map(({ note, version }) => [note.id, version])
    )
    return notes.every(({ id, version }) => revisions.get(id) === version)
  }

  return {
    autoSave,
    addReloadCheck: windowLeave.addReloadCheck,
    confirmReload: windowLeave.confirmReload,
    /** Fragt vor dem Schließen des Fensters und dem Beenden, vor den Dateien im Editor. */
    addLeaveCheck: windowLeave.addCheck,
    /** Meldet die Ansichten aus dem Register an, die vor allen anderen antworten (`stores/leave-guards.ts`). */
    connectViews: windowLeave.connectViews,
    /** Für einen alten Wächter, der sich „Verwerfen“ mit seiner Antwort merkt: wann es nicht mehr gilt. */
    onLeaveEnd: answerEnds.onEnd,
    /** Ein Weg mit Rückfragen brach ab. */
    leaveStayed: () => answerEnds.ended('stays'),
    asking,
    register,
    unregister,
    park: parked.park,
    takeParked: parked.take,
    adoptParked: parked.adopt,
    ask,
    askUnsaved,
    askOverwrite,
    hasUnsaved,
    unsaved,
    confirmLeave,
    askLeave,
    prepareLeave,
    exportDiagram,
    saveDocumentImage,
    savePreview,
    startNewFile,
    isNewFile,
    forgetNewFile,
    history: (request: Parameters<typeof api.preview.markdownHistory>[0]) => api.preview.markdownHistory(request),
    writeDraft: (change: Parameters<typeof api.preview.writeMarkdownDraft>[0]) =>
      api.preview.writeMarkdownDraft(change),
    currentReviews,
    matchesReviewSource,
    saveReviewNote,
    reviewRevision,
    follow
  }
})
