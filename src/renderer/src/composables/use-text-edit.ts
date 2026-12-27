/**
 * Das offene Textfeld eines Textknotens. Getippt wird nur im Feld; ins Dokument kommt der Text nach 2 s
 * ohne Tippen oder beim Schließen. Eine Sitzung ist eine Gruppe fürs Rückgängigmachen, und solange sie
 * offen ist, hält das Dokument den Knoten, damit Änderungen von außen daran warten.
 */
import { ref, shallowRef, type Ref } from 'vue'

export const TEXT_COMMIT_MS = 2000

interface TextEditDeps {
  /** Der Text im Dokument; `undefined`, wenn es den Knoten nicht mehr gibt. */
  textOf(id: string): string | undefined
  commit(id: string, text: string, undoGroup: string): void
  hold(id: string | undefined): void
  /** Lässt sich der Stand ändern? Ruht die Datei (ungültig, gelöscht), bleibt der Text vorgemerkt. */
  canEdit(): boolean
  setTimer(fn: () => void, ms: number): () => void // für Tests ersetzbar
}

export interface TextEdit {
  readonly editing: Ref<string | undefined>
  readonly draft: Ref<string>
  begin(id: string): void
  /** Es wurde getippt: Die Übernahme beginnt von vorn zu zählen. */
  typed(): void
  end(): void
  /** Übernimmt Vorgemerktes. Beim Ende der Schreibpause kommt auch das offene Feld ins Dokument. */
  resume(which?: 'pending' | 'all'): void
  /** Wartet Text auf Übernahme? Bei `view` zählen nur die eigenen und beim Aufbau übernommenen Felder. */
  hasUnsaved(scope?: 'document' | 'view'): boolean
}

interface PendingText {
  id: string
  base: string
  text: string
  group: string
}

/** Das Dokument hält die noch nicht übernommenen Texte und zählt die Sitzungen über alle Ansichten hinweg. */
export function createTextDrafts() {
  let sessions = 0
  return {
    pending: shallowRef<readonly PendingText[]>([]),
    nextGroup: (id: string) => `text:${id}:${++sessions}`
  }
}

export function createTextEdit(deps: TextEditDeps, drafts = createTextDrafts()): TextEdit {
  const editing = ref<string | undefined>()
  const draft = ref('')
  const { pending } = drafts
  const own = new WeakSet(pending.value)
  let base = ''
  let group = ''
  let cancel: (() => void) | undefined

  /** Eine andere Ansicht kann denselben Knoten inzwischen geändert haben. */
  function unsaved(id: string): boolean {
    return draft.value !== base && draft.value !== deps.textOf(id)
  }

  function commit(): void {
    cancel?.()
    cancel = undefined
    const id = editing.value
    if (id === undefined || !deps.canEdit() || !unsaved(id) || deps.textOf(id) !== base) return
    deps.commit(id, draft.value, group)
    if (deps.textOf(id) === draft.value) base = draft.value
  }

  function end(): void {
    const id = editing.value
    if (id === undefined) return
    commit()
    if (unsaved(id)) {
      const entry = { id, base, text: draft.value, group }
      own.add(entry)
      pending.value = [...pending.value, entry]
    }
    editing.value = undefined
    deps.hold(undefined)
  }

  /** Ein gelöschter oder von außen geänderter Text wartet weiter. Erst die tatsächliche Übernahme gibt ihn frei. */
  function resumePending(): void {
    const waiting = pending.value.filter(({ id, base, text, group }) => {
      if (deps.textOf(id) === base) deps.commit(id, text, group)
      return deps.textOf(id) !== text
    })
    if (waiting.length !== pending.value.length) pending.value = waiting
  }

  return {
    editing,
    draft,
    begin(id) {
      if (editing.value === id) return
      end()
      const current = deps.textOf(id)
      if (current === undefined) return
      const kept = pending.value.find((entry) => entry.id === id)
      draft.value = kept?.text ?? current
      base = kept?.base ?? current
      group = kept?.group ?? drafts.nextGroup(id)
      editing.value = id
      if (kept) pending.value = pending.value.filter((entry) => entry !== kept)
      deps.hold(id)
    },
    typed() {
      cancel?.()
      cancel = deps.setTimer(commit, TEXT_COMMIT_MS)
    },
    end,
    resume(which = 'all') {
      if (!deps.canEdit()) return
      resumePending()
      if (which === 'all') commit()
    },
    hasUnsaved(scope = 'document') {
      const id = editing.value
      const waiting = pending.value.some((entry) => scope === 'document' || own.has(entry))
      return waiting || (id !== undefined && unsaved(id))
    }
  }
}
