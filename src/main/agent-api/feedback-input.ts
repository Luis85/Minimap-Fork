/** Eine Folge von Eingaben gehört genau zu einem Dialog an einer Verbindung (release/08). */
import type { ConnectionId } from '../../shared/brands'
import { refOf, type FeedbackDraftFailure, type FeedbackRef, type FeedbackSave } from '../../shared/feedback'
import type { createFeedbackDrafts } from './feedback-drafts'

type Save = ReturnType<typeof createFeedbackDrafts>['save']
export type SendingUpdate = (ref: FeedbackRef, sending: boolean) => void
const changed = { reason: 'feedback-changed' } as const

/**
 * Eingaben kommen in Reihenfolge, die Antworten nicht. Eine Folgeeingabe darf nur auf derselben
 * Fassung oder der gerade selbst gesicherten aufsetzen. Nach einem Konflikt ist ein neuer Bezug nötig.
 */
function writes(save: Save) {
  let latest = 0
  let last: FeedbackRef | { reason: FeedbackDraftFailure } | undefined = changed
  function target(sequence: number, ref: FeedbackSave['edit']['ref']) {
    if (!ref || !('after' in ref)) return ref
    return ref.after === latest && sequence === latest + 1 ? last : changed
  }
  return ({ sequence, edit }: FeedbackSave) => {
    if (sequence <= latest) return changed
    const ref = target(sequence, edit.ref)
    latest = sequence
    if (ref && 'reason' in ref) {
      last = ref
      return ref
    }
    last = changed
    const result = save({ ref, fields: edit.fields })
    // Bei einem E/A-Fehler hat das Profil nichts ersetzt. Die nächste Eingabe darf es selbst
    // versuchen. Dabei prüft save dieselbe Revision noch einmal, auch nach einem fremden Schreibzugriff.
    if ('value' in result) last = refOf(result.value)
    else last = result.reason === 'feedback-storage' ? ref : result
    return result
  }
}

export function createFeedbackInputs(save: Save) {
  type Editor = {
    registration: number
    leaving: () => boolean
    write: ReturnType<typeof writes>
    checks: Set<AbortController>
    update: SendingUpdate | undefined
  }
  const editors = new Map<ConnectionId, Editor>()
  function forget(window: ConnectionId) {
    const editor = editors.get(window)
    if (!editor) return
    editors.delete(window)
    for (const check of editor.checks) check.abort()
  }
  function begin(window: ConnectionId, registration: number, leaving: () => boolean, update?: SendingUpdate) {
    forget(window)
    editors.set(window, { registration, leaving, write: writes(save), checks: new Set(), update })
  }
  function report(ref: FeedbackRef, sending: boolean) {
    for (const editor of editors.values()) editor.update?.(ref, sending)
  }
  /** Bis zur Freigabe des POST beendet ein Dialogwechsel auch die laufende Kontoabfrage. */
  function accountCheck(window: ConnectionId, signal?: AbortSignal) {
    const editor = editors.get(window)
    if (!editor) return { signal }
    const check = new AbortController()
    editor.checks.add(check)
    return {
      signal: signal ? AbortSignal.any([signal, check.signal]) : check.signal,
      finish: () => editor.checks.delete(check)
    }
  }
  function has(window: ConnectionId, registration: number) {
    return editors.get(window)?.registration === registration
  }
  function record(window: ConnectionId, input: FeedbackSave) {
    const current = editors.get(window)
    if (!current || current.registration !== input.registration) return changed
    return current.write(input)
  }
  const leaving = (window: ConnectionId) => editors.get(window)?.leaving() ?? false
  return { begin, has, record, leaving, forget, accountCheck, report }
}
