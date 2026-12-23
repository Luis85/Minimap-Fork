/**
 * Whiteboards speichern, öffnen und verlassen (app-whiteboards/05, 06). Eine Zeichnung bleibt offen, bis ihr Schreiben
 * gelang; wurde die Datei außen geändert, entscheidet der Nutzer. Nur die leere Fläche fragt vor dem Schließen.
 */
import { computed, onScopeDispose, shallowRef, watch } from 'vue'
import { isEmpty } from '../../../shared/whiteboard/board'
import type {
  ListedWhiteboard,
  WhiteboardFile,
  WhiteboardPage,
  WhiteboardReason,
  WhiteboardTarget
} from '../../../shared/whiteboard/saved'
import { api } from '../app/api'
import { useEditingStore } from '../stores/editing'
import { useEnvironmentStore } from '../stores/environment'
import { BLANK_PAGE, useWhiteboardStore } from '../stores/whiteboard'
import { useMessages } from './use-i18n'
import type { WhiteboardPageAccess } from './use-whiteboard-page'
import { useWhiteboardRefresh } from './use-whiteboard-refresh'

/** Was die Leiste über die Datei der Zeichnung zeigt. */
export interface WhiteboardStorage {
  name?: string | undefined
  /** Ohne Zeichnung und Datei gibt es nichts zu sagen. */
  state?: 'saved' | 'unsaved' | undefined
  problem?: WhiteboardReason | undefined
}

/** `commitNote`: übernimmt den Text einer Notiz, an der gerade geschrieben wird. */
export function useWhiteboardFiles(page: WhiteboardPageAccess, commitNote: () => void) {
  const t = useMessages()
  const store = useWhiteboardStore()
  const editing = useEditingStore()
  const environments = useEnvironmentStore()
  const problem = shallowRef<WhiteboardReason>()
  /** Der Dialog mit dem Namen ist offen; gerufen wird, ob danach gespeichert ist. */
  const naming = shallowRef<(saved: boolean) => void>()
  /** „Whiteboard öffnen“ zeigt diese Dateien. */
  const listed = shallowRef<readonly ListedWhiteboard[]>()
  const { refresh, adopt } = useWhiteboardRefresh(page, (reason) => (problem.value = reason))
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

  /** In dieselbe Datei; wurde sie außen geändert oder gelöscht, erst nach der Rückfrage. */
  async function overwrite(at: string, file: WhiteboardFile, home: WhiteboardPage | undefined): Promise<boolean> {
    const target = { kind: 'file' as const, path: file.path, ...(home && { page: home }) }
    if (await write(at, { ...target, version: file.version })) return true
    if (problem.value !== 'changed' || !(await editing.askOverwrite(file.name))) return false
    return write(at, { ...target, version: null })
  }

  async function savePage(at: string): Promise<boolean> {
    const home = page.describe()
    if (!(await refresh(at))) return false
    if (!isUnsaved(at)) return true
    const saved = store.savedOf(at)
    return saved ? overwrite(at, saved.file, home) : write(at, { kind: 'page', page: home })
  }

  async function saveNow(): Promise<boolean> {
    commitNote()
    problem.value = undefined
    const at = page.key.value
    if (!isUnsaved(at)) return true
    if (at !== BLANK_PAGE) return savePage(at)
    const saved = store.savedOf(at)
    return saved ? overwrite(at, saved.file, undefined) : askName()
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

  async function openList(): Promise<void> {
    problem.value = undefined
    const stillHere = environments.staysHere()
    const found = await api.whiteboards.list().catch(() => ({ reason: 'failed' as const }))
    if (!stillHere()) return
    if ('reason' in found) problem.value = found.reason
    else listed.value = found.files
  }

  const closeList = (): void => void (listed.value = undefined)

  /** Das Whiteboard einer Seite öffnet sich auf ihr; ein leeres und eines ohne erreichbare Seite auf der leeren Fläche. */
  async function openFile({ path }: ListedWhiteboard): Promise<void> {
    closeList()
    const stillHere = environments.staysHere()
    const opened = await api.whiteboards.open({ path }).catch(() => ({ reason: 'failed' as const }))
    if (!stillHere()) return
    if ('reason' in opened) return void (problem.value = opened.reason)
    if (!(await confirmLeave())) return
    const { page: home, ...file } = opened.file
    if (home?.view && (await page.reach(home.view))) {
      if (!stillHere()) return
      store.showOverApp()
      return adopt(page.key.value, opened)
    }
    store.openBlank()
    store.draw(BLANK_PAGE, opened.board)
    store.setSaved(BLANK_PAGE, { file, board: opened.board })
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
  watch(
    [page.key, () => environments.environment],
    ([at, environment]) => {
      problem.value = undefined
      if (environment && at !== BLANK_PAGE) void refresh(at)
    },
    { immediate: true, flush: 'sync' }
  )
  onScopeDispose(() => finishNaming(false))

  /** `undefined`, wo es nichts zu speichern gibt: ohne geöffneten Ordner. */
  const storage = computed((): WhiteboardStorage | undefined => {
    const at = page.key.value
    if (!environments.environment) return undefined
    const saved = store.savedOf(at)
    return {
      name: saved?.file.name ?? (store.blank ? undefined : page.describe().title),
      state: isUnsaved(at) ? 'unsaved' : saved && 'saved',
      problem: naming.value ? undefined : problem.value
    }
  })

  return {
    storage,
    problem,
    naming: computed(() => !!naming.value),
    listed,
    save,
    saveNamed,
    cancelNaming,
    openList,
    closeList,
    openFile,
    confirmLeave
  }
}
