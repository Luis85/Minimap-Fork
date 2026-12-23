/**
 * Whiteboards speichern und verlassen (app-whiteboards/05). Eine Zeichnung bleibt offen, bis ihr Schreiben gelang; wurde
 * die Datei außen geändert, entscheidet der Nutzer. Nur die leere Fläche fragt vor dem Schließen.
 */
import { computed, onScopeDispose, shallowRef, watch } from 'vue'
import { isEmpty } from '../../../shared/whiteboard/board'
import type { WhiteboardReason, WhiteboardTarget } from '../../../shared/whiteboard/saved'
import { useEditingStore } from '../stores/editing'
import { useEnvironmentStore } from '../stores/environment'
import { BLANK_PAGE, useWhiteboardStore } from '../stores/whiteboard'
import { useMessages } from './use-i18n'

/** Was die Leiste über die Datei der Zeichnung zeigt. */
export interface WhiteboardStorage {
  name?: string | undefined
  /** Ohne Zeichnung und Datei gibt es nichts zu sagen. */
  state?: 'saved' | 'unsaved' | undefined
  problem?: WhiteboardReason | undefined
}

/** `commitNote`: übernimmt den Text einer Notiz, an der gerade geschrieben wird. */
export function useWhiteboardFiles(page: () => string, commitNote: () => void) {
  const t = useMessages()
  const store = useWhiteboardStore()
  const editing = useEditingStore()
  const environments = useEnvironmentStore()
  const problem = shallowRef<WhiteboardReason>()
  /** Der Dialog mit dem Namen ist offen; gerufen wird, ob danach gespeichert ist. */
  const naming = shallowRef<(saved: boolean) => void>()
  let running: Promise<boolean> | undefined

  function isUnsaved(at: string): boolean {
    const board = store.boardOf(at)
    const saved = store.savedOf(at)
    if (!board) return false
    return saved ? board !== saved.board : !isEmpty(board)
  }

  async function write(at: string, target: WhiteboardTarget): Promise<boolean> {
    const stillHere = environments.staysHere()
    const refused = await store.save(at, target, stillHere)
    if (!stillHere()) return false
    problem.value = refused
    return !refused
  }

  const askName = (): Promise<boolean> => new Promise((resolve) => (naming.value = resolve))

  function finishNaming(saved: boolean): void {
    const done = naming.value
    naming.value = undefined
    done?.(saved)
  }

  async function saveNamed(name: string): Promise<void> {
    if (await write(BLANK_PAGE, { kind: 'new', name })) finishNaming(true)
  }

  function cancelNaming(): void {
    problem.value = undefined
    finishNaming(false)
  }

  async function saveNow(): Promise<boolean> {
    commitNote()
    problem.value = undefined
    const at = page()
    if (!isUnsaved(at)) return true
    const saved = store.savedOf(at)
    if (!saved) return askName()
    const { path, version, name } = saved.file
    if (await write(at, { kind: 'file', path, version })) return true
    if (problem.value !== 'changed' || !(await editing.askOverwrite(name))) return false
    return write(at, { kind: 'file', path, version: null })
  }

  /** `true`: Es steht in der Datei. Ein zweiter Aufruf wartet auf den ersten. */
  function save(): Promise<boolean> {
    running ??= saveNow().finally(() => (running = undefined))
    return running
  }

  /** Ob die leere Fläche schließen darf; mit Ungespeichertem entscheidet der Nutzer. */
  async function confirmLeave(): Promise<boolean> {
    commitNote()
    if (!store.blank || !isUnsaved(BLANK_PAGE)) return true
    const { save: yes, discard, cancel } = t.value.files.editing
    const choice = await editing.ask({
      message: t.value.whiteboard.question,
      choices: [
        { id: 'save', label: yes },
        { id: 'discard', label: discard },
        { id: 'cancel', label: cancel }
      ],
      cancelId: 'cancel'
    })
    return choice === 'save' ? save() : choice === 'discard'
  }

  // Beim Schließen des Fensters. Wer nach der Zustimmung weiterzeichnet, widerruft sie.
  let revoke: (() => void) | undefined
  onScopeDispose(
    editing.addLeaveCheck(async (invalidate, acknowledge) => {
      revoke = undefined
      acknowledge()
      if (!(await confirmLeave())) return false
      revoke = invalidate
      return true
    })
  )
  watch(
    () => store.boardOf(BLANK_PAGE),
    () => {
      revoke?.()
      revoke = undefined
    },
    { flush: 'sync' }
  )
  watch(page, () => (problem.value = undefined), { flush: 'sync' })
  onScopeDispose(() => finishNaming(false))

  /** `undefined`, wo es nichts zu speichern gibt: ohne geöffneten Ordner. */
  const storage = computed((): WhiteboardStorage | undefined => {
    const at = page()
    if (!environments.environment || !store.blank) return undefined
    const saved = store.savedOf(at)
    return {
      name: saved?.file.name,
      state: isUnsaved(at) ? 'unsaved' : saved && 'saved',
      problem: naming.value ? undefined : problem.value
    }
  })

  return { storage, problem, naming: computed(() => !!naming.value), save, saveNamed, cancelNaming, confirmLeave }
}
