import { toLf } from '../../../shared/text-shape'
import type { DraftReference } from '../../../shared/markdown-draft'
import { defineStore } from 'pinia'
import { computed, shallowReactive, shallowRef, watch } from 'vue'
import { api } from '../app/api'
import { followOnce } from '../composables/use-followers'
import { m } from '../composables/use-i18n'
import { whenever } from '../composables/use-whenever'
import type { EditGuard } from '../explorer/edit-guard'
import { createLeavingFiles, type DirtyFile, type UnsavedChoice } from '../explorer/leaving-files'
import { createParkedDrafts } from '../explorer/parked-drafts'
import { answersTo, createAnswerEnds, saveLate, type UnsavedState } from '../frame/leave-answers'
import type { GuardDecision } from '../frame/leaving'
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

interface AskHow {
  /** Beendet auch eine noch wartende Rückfrage ohne Nutzerantwort mit `cancelId`. */
  signal?: AbortSignal | undefined
  /** Hat sich die Frage erledigt, bevor sie an die Reihe kommt, gilt „Abbrechen“. */
  needed?: () => boolean
  /** Läuft mit der Antwort, noch vor der nächsten Rückfrage. */
  answered?: (id: string) => void
}

/** Womit ein Weg fragt, der Felder verlässt. */
interface ConfirmHow {
  /** Nimmt das Verworfene auf, statt es gleich wegzuräumen. */
  drafts?: DraftReference[]
  /** Läuft, bevor eine Rückfrage kommt. */
  beforeAsk?: () => void
  /** Ginge der Weg jetzt noch? Sonst bleibt auch nach „Verwerfen“ alles, wie es ist. */
  goes?: () => boolean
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
  // Baut sich im selben Feld schon die nächste Datei auf, darf die bisherige eine laufende
  // Fensterfrage noch beantworten, bis sie sich abmeldet oder ihren Entwurf übergibt.
  const replaced = new WeakSet<EditGuard>()
  /** Entwürfe in Feldern, deren Tab gerade hinten steht (Entscheidung 21): Ihr Wächter bleibt in `guards`. */
  const parked = createParkedDrafts(guards, whenever)
  /** Die Rückfrage, die gerade zu sehen ist. */
  const asking = shallowRef<Ask>()
  let queue: Promise<unknown> = Promise.resolve()
  let askCount = 0
  const stays = new Set<() => void>()
  /** Läuft bei jeder abgelehnten Fensterfrage und jedem Widerruf, bis zur Abmeldung. */
  function onStay(work: () => void): () => void {
    stays.add(work)
    return () => stays.delete(work)
  }
  const stay = () => stays.forEach((work) => work())

  /** Alte Wächter, die sich ein „Verwerfen“ schon mit ihrer Antwort merken, bis ihr Weg endet. */
  const answerEnds = createAnswerEnds()
  /** Fenster schließen, App beenden: erst die weiteren Ansichten, dann die Dateien im Editor. */
  const windowLeave = createWindowLeave({
    checks: shallowReactive(new Map()),
    answer: (answer) => api.app.answerLeave(answer),
    asking: (requestId) => api.app.checkingLeave({ requestId }),
    files: (except, onAsk) => askLeave('all', { except, window: true, onAsk }),
    unsavedFiles: (except) => unsaved('all', except),
    ended(how) {
      answerEnds.ended(how)
      if (how === 'stays') stay()
    },
    observe: (agreed, revoke) =>
      watch(
        agreed,
        (holds) => {
          if (!holds) revoke()
        },
        { flush: 'sync' }
      )
  })

  function register(pane: PaneId, guard: EditGuard): void {
    const previous = guards.get(pane)
    if (previous && previous.path !== guard.path && !parked.stale(previous)) replaced.add(previous)
    guards.set(pane, guard)
  }

  /** Nur wenn noch `guard` eingetragen ist, nicht die Datei, die inzwischen im Feld steht. */
  function unregister(pane: PaneId, guard: EditGuard): void {
    replaced.delete(guard)
    if (guards.get(pane) === guard) guards.delete(pane)
  }

  /** Eine Rückfrage nach der anderen: Zwei Dialoge zugleich gäbe es nicht. */
  function ask(question: Omit<Ask, 'id' | 'resolve'>, how: AskHow | (() => void) = {}): Promise<string> {
    const { needed, answered, signal }: AskHow = typeof how === 'function' ? { answered: how } : how
    if (signal?.aborted) return Promise.resolve(question.cancelId)
    const shown: Promise<string> = new Promise((resolve, reject) => {
      const number = ++askCount
      function close() {
        signal?.removeEventListener('abort', abort)
        if (asking.value?.id === number) asking.value = undefined
      }
      function abort() {
        close()
        resolve(question.cancelId)
      }
      function choose(id: string) {
        if (asking.value?.id !== number || signal?.aborted) return
        signal?.removeEventListener('abort', abort)
        try {
          answered?.(id)
          resolve(id)
        } catch (error) {
          reject(error)
        } finally {
          asking.value = undefined
        }
      }

      // Der Aufrufer darf sofort abbrechen. Die nächste Frage wartet trotzdem auf alle vor dieser.
      signal?.addEventListener('abort', abort, { once: true })
      queue = queue
        .then(() => {
          if (signal?.aborted) return
          if (needed && !needed()) return abort()
          if (signal?.aborted) return
          asking.value = { ...question, id: number, resolve: choose }
          // Eine Rückfrage zu einem Fenster im Hintergrund soll man sehen.
          if (asking.value?.id === number) api.app.focusWindow()
          return shown
        })
        .catch((error) => {
          close()
          reject(error)
        })
    })
    return shown
  }

  function askUnsaved(name: string, signal?: AbortSignal): Promise<UnsavedChoice> {
    return askUnsavedWith(m().files.editing.unsaved(name), { signal })
  }

  async function askUnsavedWith(message: string, how?: AskHow): Promise<UnsavedChoice> {
    const text = m().files.editing
    return (await ask(
      {
        message,
        detail: text.unsavedDetail,
        choices: [
          { id: 'save', label: text.save },
          { id: 'discard', label: text.discard },
          { id: 'cancel', label: text.cancel }
        ],
        cancelId: 'cancel'
      },
      how
    )) as UnsavedChoice
  }

  /** Eine Rückfrage für alle diese Dateien (Entscheidung 21): eine mit ihrem Namen, mehrere zusammen. */
  function askAllUnsaved(
    open: readonly EditGuard[],
    needed: () => boolean,
    answered: (choice: UnsavedChoice) => void,
    signal?: AbortSignal
  ): Promise<UnsavedChoice> {
    const names = open.map(({ name }) => name)
    const { unsaved, unsavedMany } = m().files.editing
    return askUnsavedWith(names.length === 1 ? unsaved(names[0]!) : unsavedMany(names), {
      needed,
      signal,
      answered: (id) => answered(id as UnsavedChoice)
    })
  }

  /** Die Datei ist nicht mehr, wie der Editor sie geladen hat. `true`: Überschreiben. `needed`: Das Schreiben gilt noch. */
  async function askOverwrite(name: string, needed = () => true): Promise<boolean> {
    const text = m().files.editing
    return (
      (await ask(
        {
          message: text.changedOutside(name),
          detail: text.changedOutsideDetail,
          choices: [
            { id: 'overwrite', label: text.overwrite },
            { id: 'cancel', label: text.cancel }
          ],
          cancelId: 'cancel'
        },
        { needed }
      )) === 'overwrite'
    )
  }

  /** Ob in einem der Felder ungespeicherte Änderungen stehen. */
  function hasUnsaved(panes: PaneScope = 'all'): boolean {
    return inScope(guards.keys(), panes).some((pane) => {
      const guard = guards.get(pane)
      return !!guard?.isDirty() && !parked.stale(guard)
    })
  }

  /** Die Editoren dieser Dateien, auch wenn ein geparkter Entwurf noch unter dem alten Feld angemeldet ist. */
  function editorsOf(paths: ReadonlySet<string>, answered: ReadonlySet<PaneId>): ReadonlyMap<PaneId, string> {
    const found = new Map<PaneId, string>()
    for (const [pane, guard] of guards) {
      if (paths.has(guard.path) && (!answered.has(pane) || parked.holds(guard))) found.set(pane, guard.path)
    }
    return found
  }

  /** Ob das Fenster irgendwo Ungespeichertes hat, auch in den weiteren Ansichten. */
  function windowUnsaved(): boolean {
    if (windowLeave.unsaved()) return true
    const answered = windowLeave.answered()
    return [...guards].some(([pane, guard]) => !answered.has(pane) && guard.isDirty() && !parked.stale(guard))
  }

  /** Nur die Felder, für die keine eigene Ansicht antwortet. Beim Beobachten einer Zustimmung nichts ändern. */
  function dirtyIn(panes: PaneScope, except?: ReadonlySet<PaneId>): DirtyFile[] {
    return inScope(guards.keys(), panes).flatMap((pane) => {
      const guard = guards.get(pane)
      return !except?.has(pane) && guard?.isDirty() && !parked.stale(guard) ? [{ pane, guard }] : []
    })
  }

  /** Vor einem Weg, der die Dateien der Felder verlässt: still sichern, sonst fragen (`leaving-files.ts`). */
  const leaving = createLeavingFiles({
    guards,
    dirtyIn(panes, except) {
      parked.prune()
      return dirtyIn(panes, except)
    },
    stale: parked.stale,
    replaced: (guard) => replaced.has(guard),
    autoSave: () => autoSave.value,
    ask: askAllUnsaved,
    whenever,
    asking: () => asking.value !== undefined
  })
  const askLeave = leaving.askLeave

  /** Jeder Entwurf zählt, auch wenn gerade zwei Felder denselben Pfad zeigen. */
  function unsaved(panes: PaneScope, except?: ReadonlySet<PaneId>): UnsavedState {
    return dirtyIn(panes, except).map(leaving.unsaved)
  }

  /**
   * Erst alle Antworten einholen, dann speichern und zuletzt verwerfen. Vor dem Verwerfen zählt nochmals, was
   * der Weg jetzt verließe, einschließlich der Antworten älterer Wächter. Beim Fenster bleiben die Sicherungen
   * bis zur Freigabe durch den Hauptprozess erhalten.
   */
  async function confirmLeave(
    panes: PaneScope = 'all',
    how: ConfirmHow | DraftReference[] = {},
    older: readonly GuardDecision[] = [],
    now: () => UnsavedState | undefined = () => unsaved(panes)
  ): Promise<boolean> {
    const { drafts, goes, beforeAsk }: ConfirmHow = Array.isArray(how) ? { drafts: how } : how
    const decisions = await askLeave(panes, { window: !!drafts, ...(beforeAsk && { onAsk: beforeAsk }) })
    if (!decisions) return false
    const current = () => (goes?.() === false ? undefined : now())
    for (const { save } of decisions) if (save && (!current() || !(await save()))) return false
    const answers = [...older, ...decisions]
    if (!(await saveLate(answers, current))) return false
    const left = current()
    if (!left || !answersTo(answers, left) || answers.some(({ holds }) => holds?.() === false)) return false
    for (const decision of decisions) {
      decision.finish?.()
      drafts?.push(...(decision.drafts ?? []))
    }
    return true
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
    api.app.onLeaveRequested(windowLeave.request),
    windowLeave.stopObserving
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
      if (guard.path !== path || parked.stale(guard)) continue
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
    confirmReload: (revoke: () => void = () => undefined) => windowLeave.confirmReload(revoke),
    onStay,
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
    park(pane: PaneId, guard: EditGuard, held: () => boolean) {
      replaced.delete(guard)
      return parked.park(pane, guard, held)
    },
    takeParked: parked.take,
    adoptParked: parked.adopt,
    ask,
    askUnsaved,
    askOverwrite,
    hasUnsaved,
    editorsOf,
    unsaved,
    askLeave,
    confirmLeave,
    prepareLeave: leaving.prepare,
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
