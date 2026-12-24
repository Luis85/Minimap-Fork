/**
 * Ein Board in den anderen Speicherbereich kopieren oder verschieben (whiteboards/07, Spec
 * Entscheidungen 7, 8, 15 und 16).
 *
 * Die Vorschau liest die Quelle und rechnet ihre Bezüge auf das Ziel um (`transfer-policy.ts`,
 * `carryReferences`), ohne zu schreiben. Die Übertragung prüft danach in dieser Reihenfolge:
 *
 * 1. Die Quelle hat noch den Stand der Vorschau, sonst `changed` (Änderung von außen).
 * 2. Das Ziel entsteht nur, wo noch nichts liegt (`exists`); nichts wird überschrieben.
 * 3. Das Ziel wird zurückgelesen und verglichen; erst dann gilt es als geschrieben.
 * 4. Gruppe und Index des Ziels: ein alter Eintrag unter demselben Pfad fällt weg, die gewählte
 *    Gruppe kommt dazu. Gibt es die Gruppe nicht mehr (`gone`), geht das eigene Ziel wieder.
 * 5. Nur beim Verschieben: die Quelle löschen, wenn sie noch den gelesenen Stand hat. Erst danach
 *    fallen ihr Indexeintrag und ihre Anheftungen weg. Scheitert das Löschen, bleiben beide Stände
 *    in ihrem Bereich (`remove-failed`).
 *
 * Das Ziel beginnt in jeder Ansicht ohne Pin. Eine Kopie lässt die Quelle samt Priorisierung, wie
 * sie ist. Referenzierte Dateien werden nie mitkopiert, nur ihre Bezüge umgerechnet.
 */
import { childEntry, type AbsolutePath, type EntryPath } from '../../../../../shared/brands'
import { CANVAS_EDIT_BYTES } from '../../../../../shared/canvas/model'
import { parseCanvas } from '../../../../../shared/canvas/parse'
import { serializeCanvas } from '../../../../../shared/canvas/serialize'
import type {
  WhiteboardTransferPreviewResult,
  WhiteboardTransferResult,
  WhiteboardTransferSource
} from '../../../../../shared/contract/whiteboard-library'
import type { FileReason, Refused } from '../../../../../shared/file-problem'
import { isRecord } from '../../../../../shared/util/as-object'
import { canvasEntry, whiteboardNameOf } from '../../../../../shared/whiteboard/file-name'
import { newBoardPath } from '../../../../../shared/whiteboards/board-name'
import { carryReferences } from '../../../../../shared/whiteboards/references'
import { replacedReferences } from '../../../../../shared/whiteboards/transfer'
import type { WhiteboardProfile } from '../../../../ports/whiteboard-profile'
import type { EnvironmentFiles } from '../../../../ports/environment-files'
import type { createCanvasFile } from '../../../../whiteboards'
import { readIndex, sorted, withBoard } from './index-file'
import { hasGroup } from './index-groups'
import type { createIndexStore } from './index-store'
import { transferPolicy } from './transfer-policy'
import { changeViews, viewsOf } from './views'

type IndexStore = ReturnType<typeof createIndexStore>
/** Ein Bereich: das Projekt einer Umgebung oder das Profil. */
type Place = Parameters<IndexStore['change']>[0]

interface TransferParts {
  files: EnvironmentFiles
  stored: WhiteboardProfile
  store: IndexStore
  rootOf(place: Place): AbsolutePath
  /** Der Ordner neuer Boards, relativ zur Wurzel des Bereichs, oder warum er sich nicht lesen lässt. */
  boardFolder(place: Place): Promise<EntryPath | Refused<FileReason>>
  /** Legt eine Datei an, wo noch keine liegt; der Ordner entsteht mit. */
  createIn(place: Place, file: Parameters<typeof createCanvasFile>[2]): ReturnType<typeof createCanvasFile>
  /** Der Index des Bereichs als Objekt, ohne zu schreiben. */
  rawIndexOf(place: Place): Promise<unknown>
}

/** Was übertragen wird: Quelle und Ziel; einer der beiden Bereiche ist das Projekt mit der Umgebung des Fensters. */
interface TransferRequest {
  from: Place
  to: Place
  source: { id: string; path: EntryPath }
}

/** Die Bestätigung: Name und Gruppe im Ziel, der Stand der Vorschau und ob die Quelle danach geht. */
interface TransferChoice {
  name: string
  hash: string
  group: string | undefined
  move: boolean
}

/** Ein Board im Ordner neuer Boards des Ziels: Von dort aus rechnet die Vorschau die Bezüge. */
const PROBE_FILE = 'board.canvas'

const refused = <R extends string>(reason: R): Refused<R> => ({ reason })

/** Der Index ohne Einträge zum Board: unter seiner ID oder mit seinem Pfad. */
function withoutBoard(raw: Record<string, unknown>, board: { id: string; path: string }): Record<string, unknown> {
  const boards = isRecord(raw['boards']) ? raw['boards'] : {}
  const kept = Object.entries(boards).filter(
    ([key, value]) => key !== board.id && !(isRecord(value) && value['path'] === board.path)
  )
  return { ...raw, boards: sorted(Object.fromEntries(kept)) }
}

/** Ob der Index einen Eintrag zum Board hat. */
function indexes(raw: unknown, board: { id: string; path: string }): boolean {
  const boards = readIndex(raw).boards
  return boards.has(board.id) || [...boards.values()].some((entry) => entry.path === board.path)
}

const environmentOf = (place: Place): AbsolutePath | undefined =>
  place.scope === 'project' ? place.environment : undefined

export function whiteboardTransfer({ files, stored, store, rootOf, boardFolder, createIn, rawIndexOf }: TransferParts) {
  /** Nimmt das Board aus jeder Ansicht des Bereichs: keine Anheftung, kein Platz in einer Reihenfolge. */
  function forgetEverywhere(place: Place, id: string): void {
    const views = viewsOf(stored.views, place.scope, environmentOf(place))
    const listed = Object.values(views).some((view) => view.pinned.includes(id) || view.order.includes(id))
    if (!listed) return
    const without = (ids: readonly string[]) => ids.filter((other) => other !== id)
    changeViews(stored.views, place, (current) =>
      Object.fromEntries(
        Object.entries(current).map(([name, view]) => [
          name,
          { pinned: without(view.pinned), order: without(view.order) }
        ])
      )
    )
  }

  /**
   * Das Board, wie es im Ziel stünde, mit dem gelesenen Stand der Quelle; oder warum nicht. Die
   * Bezüge hängen nur vom Ordner neuer Boards im Ziel ab, nicht vom Namen: Die Vorschau gilt für
   * jeden Namen, der im Dialog noch kommt.
   */
  async function carried({ from, to, source }: TransferRequest, folder: EntryPath) {
    if (from.scope === to.scope || !canvasEntry(source.path)) return refused('outside')
    const read = await files.readText(rootOf(from), source.path, { maxBytes: CANVAS_EDIT_BYTES })
    if (!('text' in read)) return refused(read.reason)
    const parsed = parseCanvas(read.text)
    if (!parsed.ok) return refused('not-text')
    // Dateiknoten zeigen in die Umgebung, auch auf einem persönlichen Board.
    const environment = environmentOf(from) ?? environmentOf(to)
    const policy = await transferPolicy(files, parsed.file.doc, environment, {
      source: { scope: from.scope, path: source.path },
      target: { scope: to.scope, path: childEntry(folder, PROBE_FILE) }
    })
    const { doc, neutral } = carryReferences(parsed.file.doc, policy)
    return {
      hash: read.version,
      text: serializeCanvas({ ...parsed.file, doc }),
      replaced: replacedReferences(parsed.file.doc, neutral)
    }
  }

  async function transferPreview(request: TransferRequest): Promise<WhiteboardTransferPreviewResult> {
    const folder = await boardFolder(request.to)
    if (typeof folder === 'object') return folder
    const result = await carried(request, folder)
    if ('reason' in result) return result
    return { ok: true, text: result.text, hash: result.hash, replaced: result.replaced }
  }

  /** Schreibt das Ziel, wo noch nichts liegt, und liest es zurück; sonst der Grund, und kein eigenes Ziel bleibt. */
  async function writeTarget(to: Place, file: Parameters<typeof createCanvasFile>[2]) {
    const made = await createIn(to, file)
    if ('reason' in made) return made
    const root = rootOf(to)
    const back = await files.readText(root, made.entry, { maxBytes: CANVAS_EDIT_BYTES })
    if ('text' in back && back.text === file.text) return { version: back.version }
    await files.remove(root, made.entry, { expect: { version: made.version } })
    return refused('failed')
  }

  /** Trägt das Ziel im Index ein: ein alter Eintrag unter dem Pfad fällt weg, die Gruppe kommt dazu. */
  async function indexTarget(to: Place, target: EntryPath, group: string | undefined) {
    const board = { id: target, path: target }
    if (group === undefined && !indexes(await rawIndexOf(to), board)) return undefined
    const written = await store.change(
      to,
      (raw) => {
        if (group !== undefined && !hasGroup(raw, group)) return { refused: 'gone' }
        const clean = withoutBoard(raw, board)
        return { index: group === undefined ? clean : withBoard(clean, board, { group }) }
      },
      target
    )
    if ('ok' in written) return undefined
    return 'refused' in written ? refused(written.refused === 'gone' ? 'gone' : 'failed') : refused(written.reason)
  }

  /** Entfernt die Quelle, wenn sie noch den gelesenen Stand hat; danach ihren Indexeintrag und ihre Anheftungen. */
  async function removeSource(request: TransferRequest, hash: string): Promise<WhiteboardTransferSource> {
    const { from, source } = request
    const removed = await files.remove(rootOf(from), source.path, { expect: { version: hash } })
    if (removed !== 'removed') return 'remove-failed'
    if (indexes(await rawIndexOf(from), source))
      await store.change(from, (raw) => ({ index: withoutBoard(raw, source) }), source.path)
    forgetEverywhere(from, source.id)
    if (source.id !== source.path) forgetEverywhere(from, source.path)
    return 'removed'
  }

  async function transfer(request: TransferRequest, choice: TransferChoice): Promise<WhiteboardTransferResult> {
    const folder = await boardFolder(request.to)
    if (typeof folder === 'object') return folder
    const target = newBoardPath(folder, choice.name)
    if (target === undefined) return refused('outside')
    const board = await carried(request, folder)
    if ('reason' in board) return board
    if (board.hash !== choice.hash) return refused('changed')
    const written = await writeTarget(request.to, { folder, names: [choice.name.trim()], text: board.text })
    if ('reason' in written) return written
    const indexed = await indexTarget(request.to, target, choice.group)
    if (indexed) {
      await files.remove(rootOf(request.to), target, { expect: { version: written.version } })
      return indexed
    }
    forgetEverywhere(request.to, target)
    const source = choice.move ? await removeSource(request, choice.hash) : 'kept'
    return {
      ok: true,
      board: {
        id: target,
        path: target,
        name: whiteboardNameOf(target),
        archived: false,
        ...(choice.group !== undefined ? { group: choice.group } : {})
      },
      source
    }
  }

  return { transferPreview, transfer }
}
