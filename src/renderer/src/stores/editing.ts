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
  /** Läuft mit der Zustimmung, bevor eine neue Eingabe sie widerrufen kann. */
  approved?: () => void
}

async function rememberDiscard(guard: EditGuard, drafts: DraftReference[]) {
  const revision = await guard.draftRevision?.()
  if (revision) drafts.push({ path: guard.path, revision })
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
  const parked = createParkedDrafts(guards, whenever)
  /** Die Rückfrage, die gerade zu sehen ist. */
  const asking = shallowRef<Ask>()
  let queue: Promise<unknown> = Promise.resolve()
  let askCount = 0
  /** Weitere Ansichten, die vor dem Schließen gefragt werden, etwa eine Canvas (`terminals.registerLeaveGuard`). */
  type LeaveCheck = (
    revoke: () => void,
    acknowledge: () => void,
    reloads?: boolean,
    signal?: AbortSignal
  ) => Promise<boolean>
  const leaveChecks = new Map<LeaveCheck, () => boolean>()
  /** Was gegen ein stilles Ende der App spricht, ohne dass beim Schließen jemand danach fragt (remote-control/121). */
  const holds: (() => boolean)[] = []
  const addHold = (hold: () => boolean): void => void holds.push(hold)
  /** Die Nummer der Frage, nach der das Fenster neu lädt statt zu schließen. */
  let announcedReload: number | undefined

  /**
   * Fragt `check` vor dem Schließen des Fensters und dem Beenden, vor den Dateien im Editor. `unsaved` sagt ohne Frage
   * und ohne etwas zu sichern, ob jetzt etwas verloren ginge. `reloads`: Das Fenster lädt danach neu (erweiterungen/97).
   */
  function addLeaveCheck(check: LeaveCheck, unsaved: () => boolean): () => void {
    leaveChecks.set(check, unsaved)
    return () => leaveChecks.delete(check)
  }

  // Nach dem Ja dieses Fensters kann eine andere Rückfrage das Beenden noch stoppen.
  const approvals = new WeakMap<AbortSignal, Set<() => void>>()
  function onWindowApproved(signal: AbortSignal, work: () => void) {
    approvals.get(signal)?.add(work)
  }

  const stays = new Set<() => void>()
  /** Läuft, wenn das Fenster nach einer solchen Frage doch bleibt: Dann gilt auch kein „Verwerfen“ mehr daraus. */
  function onStay(work: () => void): () => void {
    stays.add(work)
    return () => stays.delete(work)
  }
  const stay = () => stays.forEach((work) => work())

  /** Fenster schließen, App beenden: erst die weiteren Ansichten, dann die Dateien im Editor. */
  async function confirmWindowLeave(
    drafts: DraftReference[],
    revoke: () => void,
    requestId: number,
    signal: AbortSignal
  ): Promise<boolean> {
    stopWaiting?.()
    for (const check of leaveChecks.keys())
      if (!(await check(revoke, () => api.app.checkingLeave({ requestId }), requestId === announcedReload, signal)))
        return false
    // Steht die Rückfrage dieses Fensters, fragt der Hauptprozess nicht zusätzlich.
    return confirmLeave('all', {
      drafts,
      beforeAsk: () => api.app.checkingLeave({ requestId }),
      approved: () => revokeOnInput(revoke)
    })
  }

  /** Bis das Fenster geht, fragen womöglich noch andere: Wer solange weiterschreibt, widerruft die Zustimmung. */
  let stopWaiting: (() => void) | undefined
  function revokeOnInput(revoke: () => void): void {
    const known = leaving.openInputs()
    const isNewer = (): boolean => [...leaving.openInputs()].some(([path, input]) => known.get(path) !== input)
    const stop = watch(
      isNewer,
      (newer) => {
        if (!newer) return
        stop()
        revoke()
      },
      { flush: 'sync' }
    )
    stopWaiting = stop
  }

  function register(pane: PaneId, guard: EditGuard): void {
    guards.set(pane, guard)
  }

  /** Nur wenn noch `guard` eingetragen ist, nicht die Datei, die inzwischen im Feld steht. */
  function unregister(pane: PaneId, guard: EditGuard): void {
    if (guards.get(pane) === guard) guards.delete(pane)
  }

  /** Eine Rückfrage nach der anderen: Zwei Dialoge zugleich gäbe es nicht. */
  function ask(question: Omit<Ask, 'id' | 'resolve'>, { needed, answered }: AskHow = {}): Promise<string> {
    const shown = new Promise<string>((resolve) => {
      queue = queue.then(
        () =>
          new Promise<void>((done) => {
            if (needed && !needed()) {
              resolve(question.cancelId)
              return done()
            }
            asking.value = {
              ...question,
              id: ++askCount,
              resolve(id) {
                asking.value = undefined
                answered?.(id)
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
    answered: (choice: UnsavedChoice) => void
  ): Promise<UnsavedChoice> {
    const names = open.map(({ name }) => name)
    const { unsaved, unsavedMany } = m().files.editing
    return askUnsavedWith(names.length === 1 ? unsaved(names[0]!) : unsavedMany(names), {
      needed,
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

  /** Ob das Fenster irgendwo Ungespeichertes hat, auch in den weiteren Ansichten. Eine offene Rückfrage zählt mit. */
  const windowUnsaved = (): boolean =>
    !!asking.value || hasUnsaved() || [...leaveChecks.values(), ...holds].some((unsaved) => unsaved())

  /** Die Wächter der Felder mit ungespeicherten Änderungen; was ein abgehängtes Feld nicht mehr hält, nicht. */
  function dirtyIn(panes: PaneScope): DirtyFile[] {
    parked.prune()
    return inScope(guards.keys(), panes).flatMap((pane) => {
      const guard = guards.get(pane)
      return guard?.isDirty() ? [{ pane, guard }] : []
    })
  }

  /** Vor einem Weg, der die Dateien der Felder verlässt: still sichern, sonst fragen (`leaving-files.ts`). */
  const leaving = createLeavingFiles({
    guards,
    dirtyIn,
    stale: parked.stale,
    autoSave: () => autoSave.value,
    ask: askAllUnsaved,
    whenever,
    asking: () => asking.value !== undefined
  })
  function confirmLeave(panes: PaneScope = 'all', { drafts, ...how }: ConfirmHow = {}): Promise<boolean> {
    const remember = drafts && ((guard: EditGuard) => rememberDiscard(guard, drafts))
    return leaving.confirm(panes, { ...(remember && { remember }), ...how })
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
    api.app.onLeaveForReload((requestId) => void (announcedReload = requestId)),
    // Fenster schließen und App beenden: Der Hauptprozess wartet auf die Antwort.
    api.app.onLeaveRequested((requestId) => {
      const drafts: DraftReference[] = []
      let revoked = false
      let approved = false
      const leaving = new AbortController()
      const callbacks = new Set<() => void>()
      approvals.set(leaving.signal, callbacks)
      function revoke() {
        revoked = true
        if (!approved) return
        api.app.answerLeave({ requestId, allowed: false })
        leaving.abort()
        stay()
      }
      void confirmWindowLeave(drafts, revoke, requestId, leaving.signal)
        .catch(() => false)
        .then((result) => {
          approved = result && !revoked
          if (!approved) {
            leaving.abort()
            stay()
          }
          approvals.delete(leaving.signal)
          api.app.answerLeave({ requestId, allowed: approved, ...(approved && drafts.length ? { drafts } : {}) })
          if (approved) for (const work of callbacks) work()
        })
    })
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
    addLeaveCheck,
    addHold,
    onWindowApproved,
    onStay,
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
