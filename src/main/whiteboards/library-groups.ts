/**
 * Gruppen und Zuordnungen eines Speicherbereichs (whiteboards/04, Spec Entscheidungen 6, 9
 * und 14): Jede Aktion ändert nur den Index des Bereichs, nie eine Datei eines Boards und nie
 * den anderen Bereich. Im Projekt teilt Git Baum und Zuordnungen; persönlich bleiben sie im
 * Profil. Die Priorisierung (`views.ts`) hängt an den IDs und bleibt deshalb unberührt.
 */
import type { EntryPath } from '../../shared/brands'
import type { WhiteboardGroupResult } from '../../shared/contract/whiteboards'
import { fileProblem } from '../../shared/file-problem'
import { withBoard } from './index-file'
import { hasGroup, withGroupPlace, withNewGroup, withoutGroup } from './index-groups'
import type { createIndexStore, IndexWrite } from './index-store'
import { isCanvasEntry } from './scan'

type IndexStore = ReturnType<typeof createIndexStore>
type Place = Parameters<IndexStore['change']>[0]

/** Wohin und wie die Gruppe heißt; ohne `parent` die oberste Ebene. */
interface GroupPlace {
  name: string
  parent?: string | undefined
}

const withId = (written: IndexWrite, id: string): WhiteboardGroupResult =>
  'ok' in written ? { ok: true, id } : written

export function whiteboardGroups(store: IndexStore, newId: () => string) {
  async function createGroup(place: Place, group: GroupPlace): Promise<WhiteboardGroupResult> {
    const id = newId()
    return withId(await store.change(place, (raw) => withNewGroup(raw, { id, ...group }), ''), id)
  }

  async function updateGroup(place: Place, id: string, group: GroupPlace): Promise<WhiteboardGroupResult> {
    return withId(await store.change(place, (raw) => withGroupPlace(raw, id, group), ''), id)
  }

  async function dissolveGroup(place: Place, id: string): Promise<WhiteboardGroupResult> {
    return withId(await store.change(place, (raw) => withoutGroup(raw, id), ''), id)
  }

  /** Ordnet das Board der Gruppe zu, ohne `group` keiner; eine verschwundene Gruppe weist es ab. */
  async function setBoardGroup(
    place: Place,
    board: { id: string; path: EntryPath },
    group: string | undefined
  ): Promise<WhiteboardGroupResult> {
    if (!isCanvasEntry(board.path)) return fileProblem('outside', board.path)
    const written = await store.change(
      place,
      (raw) =>
        group !== undefined && !hasGroup(raw, group)
          ? { refused: 'gone' }
          : { index: withBoard(raw, board, { group: group ?? null }) },
      board.path
    )
    return withId(written, board.id)
  }

  return { createGroup, updateGroup, dissolveGroup, setBoardGroup }
}
