import { watch, type Ref } from 'vue'
import { nextFocus } from '../../../shared/explorer-delete'
import { treeKey, treeMove } from '../explorer/explorer-keys'
import { isDeleteKey, pageSize, TypeAhead } from '../explorer/explorer-navigation'
import { deleteTargets, menuTargets, ROW_HEIGHT } from '../explorer/explorer-view'
import type { useEntryMenuStore } from '../stores/entry-menu'
import type { ExplorerRow } from '../stores/explorer'
import { sessionFiles } from '../terminal/mention'

/** Eine Zeile mit Eintrag, also kein Hinweis wie „leer“. */
export type EntryRow = Exclude<ExplorerRow, { kind: 'note' }>

/** Der Ausschnitt (`useExplorerViewport`), soweit die Tasten ihn brauchen. */
interface KeysViewport {
  cursorIndex: Readonly<Ref<number | undefined>>
  cursorPath: Ref<string | undefined>
  height: Readonly<Ref<number>>
  measureNow: () => void
  moveCursor: (index: number, step: number) => void
}

/** Die Mehrfachauswahl (`useExplorerSelection`). */
interface KeysSelection {
  selection: Ref<string[]>
  anchorPath: Ref<string | undefined>
  selected: Readonly<Ref<ReadonlySet<string>>>
  orderedSelection: () => string[]
  beforeMove: (event: KeyboardEvent, path: string) => boolean
  selectTo: (cursorPath: string | undefined) => void
}

/** Was die Tasten auslösen; der Baum reicht Stores und DOM herein. */
export interface ExplorerKeyServices {
  rows: () => readonly ExplorerRow[]
  entryPaths: () => string[]
  /** macOS löscht mit Cmd+Rücktaste, die anderen mit Entf. */
  isMac: boolean
  /** Öffnet die Datei oder klappt den Ordner (`clicked` im Baum). */
  open: (row: EntryRow) => void
  /** Was die Zeile beim Ziehen aufs Terminal einfügt. */
  mention: (row: EntryRow) => string | undefined
  /** Die Datei steht schon in einem Feld. */
  inField: (row: EntryRow) => boolean
  remove: (targets: string[]) => void
  showEntryMenu: ReturnType<typeof useEntryMenuStore>['showEntryMenu']
  endReveal: () => void
  /** Der Lauf von „Löschen …“ (`useDeletingStore().current`). */
  deleting: () => { deleted?: string[] } | undefined
  /** Gibt dem Baum den Fokus zurück, wenn ihn sonst niemand hat. */
  refocus: () => void
}

/** Mit Alt, Strg oder Cmd oder mitten in einer IME-Eingabe gehört die Taste jemand anderem. */
const modified = (event: KeyboardEvent): boolean => event.altKey || event.ctrlKey || event.metaKey || event.isComposing

/**
 * Die Tastatur im Datei-Baum (infrastructure/24): Pfeile, Seiten, Anfang und Ende bewegen den Cursor
 * (mit Umschalt wählen sie dazu), Enter öffnet, die Menü-Taste zeigt das Menü, Esc leert die
 * Auswahl, Tippen springt zum ersten passenden Eintrag, Entf löscht die Auswahl oder ohne sie den
 * Eintrag unter dem Cursor. Nach dem Löschen ist die Auswahl leer und der Cursor auf dem nächsten
 * Eintrag, der bleibt.
 */
export function useExplorerKeys(viewport: KeysViewport, choice: KeysSelection, services: ExplorerKeyServices) {
  const { selection, selected } = choice
  const typeAhead = new TypeAhead()

  let rowsBeforeDelete: string[] = []
  watch(services.deleting, (run) => {
    if (!run) return
    if (run.deleted === undefined) {
      rowsBeforeDelete = services.entryPaths()
      return
    }
    if (!run.deleted.length) return
    const next = nextFocus(rowsBeforeDelete, run.deleted)
    selection.value = []
    choice.anchorPath.value = next
    if (next !== undefined) viewport.cursorPath.value = next
    services.refocus()
  })

  /** Entf: die Auswahl löschen, ohne Auswahl den Eintrag unter dem Cursor. */
  function deleteSelection(row: EntryRow): void {
    services.remove(deleteTargets(selection.value, choice.orderedSelection(), row.path))
  }

  /**
   * Das Menü eines Eintrags. Gehört er zur Auswahl, gilt „Löschen …“ für die ganze Auswahl,
   * „Neue Session mit Datei…“ für ihre Dateien (session-templates/10). „In Session einfügen“
   * fügt `mention` ein; das Menü selbst gibt nur den Pfad zurück, der Text steht nie im
   * Hauptprozess.
   */
  function showMenu(row: EntryRow): void {
    const targets = menuTargets(selected.value, choice.orderedSelection(), row.path)
    const selectedRows = services
      .rows()
      .filter((entry): entry is EntryRow => entry.kind !== 'note' && selected.value.has(entry.path))
    services.showEntryMenu(row.path, services.mention(row), row.kind === 'file', {
      targets,
      sessionFiles: sessionFiles(row, selectedRows),
      inPane: services.inField(row)
    })
  }

  /** Tasten außer den Bewegungen: öffnen, Menü, Auswahl leeren, Tippen zum Springen. */
  function otherKeyUsed(event: KeyboardEvent, index: number, row: EntryRow): boolean {
    const state = {
      repeat: event.repeat,
      shiftKey: event.shiftKey,
      typing: typeAhead.typing(),
      selected: selection.value.length > 0
    }
    const action = treeKey(event.key, state)
    if (action === 'jump') {
      const next = typeAhead.find(services.rows(), index, event.key)
      if (next !== undefined) viewport.moveCursor(next, 1)
    } else if (action === 'open') services.open(row)
    else if (action === 'menu') showMenu(row)
    else if (action === 'clear') selection.value = []
    return action !== 'none'
  }

  /** Führt die Taste an der Zeile unter dem Cursor aus. `false`: Sie gehört jemand anderem. */
  function keyUsed(event: KeyboardEvent, index: number, row: EntryRow): boolean {
    const move = treeMove(event.key, services.rows(), index, pageSize(viewport.height.value, ROW_HEIGHT))
    if (move?.kind === 'move') viewport.moveCursor(move.index, move.step)
    else if (move?.kind === 'toggle') services.open(row)
    return !!move || otherKeyUsed(event, index, row)
  }

  /** Die Zeile mit Eintrag an `index`; ein Hinweis zählt nicht. */
  function entryAt(index: number | undefined): EntryRow | undefined {
    const row = index === undefined ? undefined : services.rows()[index]
    return row?.kind === 'note' ? undefined : row
  }

  /** Auch ohne Eintrag unter dem Cursor gehört die Taste dem Baum; gehalten löscht sie nicht noch einmal. */
  function deleteKey(event: KeyboardEvent, row: EntryRow | undefined): void {
    event.preventDefault()
    if (!event.repeat && row) deleteSelection(row)
  }

  function navigate(event: KeyboardEvent): void {
    viewport.measureNow()
    const index = viewport.cursorIndex.value
    const row = entryAt(index)
    if (isDeleteKey(event, services.isMac)) return deleteKey(event, row)
    if (modified(event) || index === undefined || !row) return
    const extending = choice.beforeMove(event, row.path)
    if (!keyUsed(event, index, row)) return
    if (extending) choice.selectTo(viewport.cursorPath.value)
    event.preventDefault()
    services.endReveal()
  }

  return { navigate, showMenu }
}
