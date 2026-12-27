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
  /** Ordnet das Textfeld seinem festen Feld oder der Bibliothek zu. */
  identify?(pane: string | undefined): void
  /** Wirkt erst beim tatsächlichen Abbau nach einer bestätigten Wahl. */
  discard?(): void
  /** Wartet Text auf Übernahme? Bei `view` zählt nur die Eingabe dieser Ansicht, auch nach einem Neuaufbau. */
  hasUnsaved(scope?: 'document' | 'view'): boolean
}

interface PendingText {
  /** Das Feld im Hauptbereich. Ohne Feld gehört der Text der Bibliothek desselben Dokuments. */
  pane: string | undefined
  id: string
  base: string
  text: string
  group: string
}

/** Das Dokument hält die noch nicht übernommenen Texte und zählt die Sitzungen über alle Ansichten hinweg. */
export function createTextDrafts() {
  let sessions = 0
  const open = new Set<() => boolean>()
  const pending = shallowRef<readonly PendingText[]>([])
  const discarded = new WeakSet<PendingText>()
  return {
    pending,
    /** Erst beim Abbau verwirft die jeweilige Ansicht ihre eigenen Eingaben. */
    discard(pane: string | undefined) {
      const kept = pending.value.filter((entry) => {
        if (entry.pane !== pane) return true
        discarded.add(entry)
        return false
      })
      if (kept.length !== pending.value.length) pending.value = kept
    },
    /** Beim gemeinsamen Abbau dürfen nur die schon ausdrücklich verworfenen Eingaben fehlen. */
    afterDiscard(previous: readonly PendingText[]): boolean {
      const kept = previous.filter((entry) => !discarded.has(entry))
      return kept.length === pending.value.length && kept.every((entry, at) => pending.value[at] === entry)
    },
    open,
    hasOpenText: () => [...open].some((changed) => changed()),
    nextGroup: (id: string) => `text:${id}:${++sessions}`
  }
}

export function createTextEdit(deps: TextEditDeps, drafts = createTextDrafts()): TextEdit {
  const editing = ref<string | undefined>()
  const draft = ref('')
  const { pending } = drafts
  let pane: string | undefined
  let initial = ''
  const own = (entry: PendingText) => entry.pane === pane
  let base = ''
  let group = ''
  let cancel: (() => void) | undefined

  /** Eine andere Ansicht kann denselben Knoten inzwischen geändert haben. */
  function unsaved(id: string): boolean {
    return draft.value !== initial && draft.value !== deps.textOf(id)
  }

  function changed(): boolean {
    const id = editing.value
    return id !== undefined && unsaved(id)
  }

  function commit(): void {
    cancel?.()
    cancel = undefined
    const id = editing.value
    if (id === undefined || !deps.canEdit() || !unsaved(id) || deps.textOf(id) !== base) return
    deps.commit(id, draft.value, group)
    if (deps.textOf(id) === draft.value) {
      initial = draft.value
      base = draft.value
    }
  }

  function end(): void {
    const id = editing.value
    if (id === undefined) return
    commit()
    if (unsaved(id)) pending.value = [...pending.value, { pane, id, base, text: draft.value, group }]
    closeField()
  }

  function closeField(): void {
    cancel?.()
    cancel = undefined
    drafts.open.delete(changed)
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
    identify(owner) {
      pane = owner
    },
    discard() {
      if (editing.value !== undefined) closeField()
      drafts.discard(pane)
    },
    begin(id) {
      if (editing.value === id) return
      end()
      const current = deps.textOf(id)
      if (current === undefined) return
      // Beim Öffnen bleibt ein fremder Entwurf seiner Ansicht zugeordnet. Erst die eigene Eingabe zählt hier.
      const kept = pending.value.find((entry) => entry.id === id && own(entry))
      const shown = kept ?? pending.value.find((entry) => entry.id === id)
      draft.value = shown?.text ?? current
      initial = kept ? current : draft.value
      base = shown?.base ?? current
      group = kept?.group ?? drafts.nextGroup(id)
      drafts.open.add(changed)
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
      const waiting = scope === 'document' ? pending.value.length > 0 : pending.value.some(own)
      return waiting || changed()
    }
  }
}
