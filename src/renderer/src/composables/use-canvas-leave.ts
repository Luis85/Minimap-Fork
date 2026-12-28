import { shallowRef, watch } from 'vue'
import type { PaneId } from '../../../shared/pane'
import { canvasSlots } from '../frame/pane-slots'
import type { Release } from '../canvas/document-registry'
import { canLeave, flushWithRetries } from '../canvas/leave'
import { unsavedOf, type GuardRequest } from '../frame/leave-answers'
import { useCanvasDocumentsStore } from '../stores/canvas-documents'
import type { GuardDecision, GuardPreparation } from '../frame/leaving'
import { useEditingStore } from '../stores/editing'
import type { createCanvasDocument } from './use-canvas-document'
import { m } from './use-i18n'
import type { TextEdit } from './use-text-edit'

interface CanvasLeave {
  /** Das Feld im Hauptbereich. Ein Board der Bibliothek hat keines. */
  pane?: PaneId | undefined
  path: string
  usable: () => boolean
  canvas: ReturnType<typeof createCanvasDocument>
  edit: TextEdit
  /** Gibt das gemeinsame Dokument frei (`stores/canvas-documents.ts`); abgebaut wird es erst mit der letzten Ansicht. */
  release: (how: Release) => void
}

/** Sichert Entwürfe beim Schließen und trennt beim Workspace-Wechsel Rückfrage und Wirkung. */
export function useCanvasLeave({ pane, path, usable, canvas, edit, release }: CanvasLeave) {
  edit.identify?.(pane)
  const editing = useEditingStore()
  const { hide, dropped: shared, dismissed } = useCanvasDocumentsStore().show(canvas)
  let detached = false
  let stop: ((how?: Release) => void) | undefined
  let closing: Promise<boolean> | undefined
  // Nach dem Zusammenführen kann die Zeichnung der Datei entsprechen, während nur der Hinweis den eigenen Stand hält.
  const conflict = () => canvas.recovery?.value
  const waiting = (scope: 'document' | 'view' = 'document') => !!conflict() || edit.hasUnsaved(scope)
  const standNow = () => ({
    doc: canvas.doc.value,
    pending: canvas.textDrafts?.pending.value,
    conflict: conflict(),
    id: edit.editing.value,
    text: edit.draft?.value
  })
  type Stand = ReturnType<typeof standNow>
  function isNow({ doc, pending, conflict: seen, id, text }: Stand, atClose = false): boolean {
    if (canvas.doc.value !== doc || edit.editing.value !== id || edit.draft?.value !== text) return false
    const current = conflict()
    if (seen !== current && !(atClose && seen && !current && dismissed.has(seen))) return false
    const drafts = canvas.textDrafts
    if (drafts?.pending.value === pending) return true
    return atClose && pending !== undefined && drafts.afterDiscard(pending)
  }
  /** Der verworfene Stand; wer danach weiterarbeitet, hat einen anderen, und der wird wieder geschrieben. */
  let discarded: Stand | undefined
  /** „Verwerfen“ auf die Rückfrage: Das letzte Schreiben beim Schließen bleibt, gehalten wird danach nichts. */
  const dropped = shallowRef<Stand>()
  /** Nach dem Ja kennt nur die Beobachtung diese Antwort. Ein neuer Versuch fragt wieder. */
  let approved: Stand | undefined
  const isDropped = () => dropped.value !== undefined && isNow(dropped.value)
  let offEnd = (): void => undefined
  function drop(atWindow: boolean): void {
    // Auch beim Abbau, etwa durch einen Tabwechsel, bleibt alles erhalten, solange das Fenster noch da ist.
    if (atWindow) {
      approved = standNow()
      return
    }
    dropped.value = standNow()
    offEnd()
    // Bricht der Weg danach ab, etwa an einer anderen Datei, fragt die Canvas beim nächsten Mal wieder.
    offEnd = editing.onLeaveEnd(() => (dropped.value = undefined))
  }

  // Weiterarbeiten widerruft „Verwerfen“; bis dahin gilt es für alle, die auf demselben Weg noch fragen.
  watch([canvas.doc, edit.editing], () => (dropped.value = undefined), { flush: 'sync' })

  const hasUnsaved = (observingWindow = false, scope: 'document' | 'view' = 'document'): boolean =>
    !(observingWindow && approved && isNow(approved)) &&
    !isDropped() &&
    usable() &&
    (canvas.dirty.value || waiting(scope))

  async function writeAll(): Promise<boolean> {
    edit.end()
    return flushWithRetries(
      () => canvas.flush(),
      (ms) => new Promise((resolve) => setTimeout(resolve, ms))
    )
  }

  /** Vorgemerkte Texte gehören schon zum gemeinsamen Stand, das offene Feld bleibt bei seiner Ansicht. */
  const hasOwnText = () =>
    edit.editing.value !== undefined || (edit.hasUnsaved() && !canvas.textDrafts?.pending.value.length)

  /** Eine Antwort aus der alten Ansicht gilt nur für dieselbe Datei ohne eigenen Text der neuen Ansicht. */
  function takeDiscard(source: object, atWindow = false): boolean {
    if (canvas !== source || !usable() || hasOwnText()) return false
    drop(atWindow)
    return true
  }

  async function askDiscard(stand: Stand, fromField: boolean, request?: GuardRequest): Promise<boolean> {
    request?.asking()
    const text = m().files.editing
    const choice = await editing.ask({
      message: m().canvas.edit.discard,
      choices: [
        { id: 'discard', label: text.discard },
        { id: 'cancel', label: text.cancel }
      ],
      defaultId: 'cancel',
      cancelId: 'cancel'
    })
    if (choice !== 'discard' || !isNow(stand)) return false
    const atWindow = request?.window ?? false
    if (request?.window && stand.doc)
      shared.set(request.asking, { doc: stand.doc, pending: stand.pending, conflict: stand.conflict })
    return discardInCurrentView(fromField, atWindow)
  }

  /** Nach einem Neuaufbau entscheidet die jetzt sichtbare Ansicht, ob sie die Antwort übernehmen kann. */
  function discardInCurrentView(fromField: boolean, atWindow: boolean): boolean {
    if (pane !== undefined && (fromField || !detached)) {
      const current = canvasSlots.current(pane)
      if (current?.owner !== confirmLeave) return !hasOwnText() && !!current?.info?.(canvas, atWindow)
    }
    drop(atWindow)
    return true
  }

  /** Der Melder gehört genau einem Ablauf. Ein eigenes Textfeld lässt sich über diesen Weg nie verwerfen. */
  function takeWindowAnswer(request?: GuardRequest): boolean {
    if (!request?.window) return false
    const answer = shared.get(request.asking)
    if (!answer || answer.doc !== canvas.doc.value || answer.pending !== canvas.textDrafts?.pending.value) return false
    return answer.conflict === conflict() && takeDiscard(canvas, true)
  }

  async function confirmLeave(request?: GuardRequest): Promise<boolean> {
    if (request?.window) approved = undefined
    if (isDropped() || !usable()) return true
    if (takeWindowAnswer(request)) return true
    const fromField = !detached
    for (;;) {
      const writing = closing ?? writeAll()
      const stand = standNow()
      const written = await writing
      // Ein unverändert geschlossenes Textfeld braucht keine zweite Frage zum selben Stand.
      if (takeWindowAnswer(request)) return true
      // Das Schreiben selbst kann eine neue Konfliktfassung ergeben. Die Frage gilt erst dem zusammengeführten Stand.
      if (written && !isNow(stand)) continue
      const unsaved = waiting(request?.window ? 'document' : 'view')
      if (!(await canLeave(written, unsaved, () => askDiscard(stand, fromField, request)))) return false
      // Wer weiterzeichnet oder ein Textfeld öffnet, während geschrieben wird, bekommt auch das geschrieben.
      if (isDropped() || isNow(stand)) {
        if (!canvas.dirty.value && !waiting()) stop?.()
        return true
      }
    }
  }

  async function prepareLeave(): Promise<GuardDecision | undefined> {
    const ownsChanges = () => hasUnsaved(false, 'view')
    if (!ownsChanges()) return { holds: () => !ownsChanges() }
    const stand = standNow()
    const choice = await editing.askUnsaved(path.slice(path.lastIndexOf('/') + 1))
    if (!isNow(stand)) return undefined
    switch (choice) {
      case 'cancel':
        return undefined
      case 'save':
        return {
          save: async () => isNow(stand) && (await writeAll()) && !waiting('view'),
          holds: () => !ownsChanges()
        }
      case 'discard': {
        return { holds: () => isNow(stand), finish: () => void (discarded = stand) }
      }
    }
  }

  /** Vor dem Entladen kann das Fenster nicht auf den Schreibvorgang warten. */
  function onUnload(): void {
    edit.end()
    void canvas.flush()
  }

  /**
   * Verworfen oder geschrieben gibt die Ansicht das Dokument frei. Nur geänderte Stände, die nicht in die Datei
   * kamen und nicht verworfen sind, bleiben für die nächste Ansicht stehen; eine nie gelesene Canvas nie.
   */
  function close(): void {
    offEnd()
    // Erst jetzt steht fest, dass kein anderer Wächter den Weg abgebrochen hat. Eine Fensterantwort genügt nie.
    const skipWrite = (discarded && isNow(discarded, true)) || !usable()
    const dropView = skipWrite || (dropped.value !== undefined && isNow(dropped.value, true))
    if (dropView) {
      const seen = conflict()
      if (seen) {
        dismissed.add(seen)
        canvas.recovery.value = undefined
      }
      edit.discard?.()
    }
    // Eine andere Ansicht kann schon abgebaut sein. Ihr Text bleibt auch dann am Fenster geschützt.
    const discard = dropView && !waiting()
    if (skipWrite) {
      stop = hide(discard ? undefined : protect)
      if (!stop) release({ unsaved: true, discard })
      return
    }
    closing = writeAll()
    const stand = standNow()
    // Auch beim letzten Schreibversuch nach „Verwerfen“ kann ein neuer Konflikt auftreten.
    stop = hide(protect)
    const done = (written: boolean) => {
      closing = undefined
      const same = isNow(stand)
      const unsaved = waiting() || ((!written || !same) && canvas.dirty.value)
      const how = { unsaved, discard: discard && same }
      if (!stop) release(how)
      else if (!unsaved || how.discard) stop(how)
    }
    void closing.then(done, () => done(false))
  }

  /** Solange die letzte Ansicht schreibt, und bei einem Fehler auch danach, bleibt das Dokument am Fenster angemeldet. */
  function protect(): (how?: Release) => void {
    detached = true
    const off = editing.addLeaveCheck(
      (_revoke, asking) => confirmLeave({ asking, window: true }),
      hasUnsaved,
      () => unsavedOf(canvas, hasUnsaved, true)
    )
    return (how = { unsaved: false, discard: false }) => {
      detached = false
      off()
      release(how)
    }
  }

  // Ein anderer Weg hat die Rückfrage schon beantwortet, kann aber noch an einer Datei scheitern.
  const prepare: GuardPreparation = Object.assign(prepareLeave, { pendingDiscard: isDropped })
  return { hasUnsaved, confirmLeave, takeDiscard, prepareLeave: prepare, onUnload, close }
}
