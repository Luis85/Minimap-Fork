/**
 * Ein Board aus einer Vorlage anlegen (whiteboard-vorlagen/02, Entscheidungen 3, 4 und 8): eine
 * unabhängige Kopie des Layouts unter eigenem Namen im Ordner neuer Boards des Bereichs.
 *
 * Die Bezüge prüft die Erstellung am Ziel erneut (`templatePolicy` mit der Vorlage als Quelle und
 * dem neuen Board als Ziel): Was dort nicht erreichbar oder nicht zulässig ist, wird ein neutraler
 * Platzhalter. Die Vorschau rechnet dasselbe, schreibt aber nichts. Den Inhalt rechnet immer der
 * Hauptprozess; die Oberfläche schickt nur die ID der Vorlage.
 *
 * Die Kopie ist ein reines Layout: Auch an einer Arbeitsvorlage bleibt der Arbeitsablauf aus. Was
 * `carryReferences` nicht mitnimmt (Sessions, Aufträge, Regeln, Freigaben), kommt nicht an, und
 * es entstehen weder Rollen noch Tickets noch Sessions; es entsteht genau eine Datei. Den Ablauf
 * nimmt erst „Arbeitsablauf hinzufügen“ dazu (whiteboard-vorlagen/04).
 *
 * Fehlt die Vorlage (kein Eintrag, keine Datei, ein Pfad außerhalb des Ordners der Vorlagen), heißt
 * das Ergebnis `{ refused: 'gone' }`, und nichts ist geschrieben.
 */
import { childEntry, type AbsolutePath, type EntryPath } from '../../../../../shared/brands'
import { CANVAS_EDIT_BYTES } from '../../../../../shared/canvas/model'
import { parseCanvas } from '../../../../../shared/canvas/parse'
import { serializeCanvas } from '../../../../../shared/canvas/serialize'
import type {
  WhiteboardFromTemplateResult,
  WhiteboardTemplate,
  WhiteboardTemplatePreview
} from '../../../../../shared/contract/whiteboard-library'
import { fileProblem, type FileReason, type Refused } from '../../../../../shared/file-problem'
import { newBoardPath, NEW_BOARD_FOLDER } from '../../../../../shared/whiteboards/board-name'
import { carryReferences } from '../../../../../shared/whiteboards/references'
import type { EnvironmentFiles } from '../../../../ports/environment-files'
import type { createIndexStore } from './index-store'
import { templateFile } from './library-templates'
import { boardName } from './scan'
import { templatePolicy } from './template-policy'

/** Ein Bereich: das Projekt einer Umgebung oder das Profil. */
type WhiteboardPlace = Parameters<ReturnType<typeof createIndexStore>['change']>[0]

interface TemplateUseParts {
  files: EnvironmentFiles
  rootOf(place: WhiteboardPlace): AbsolutePath
  /** Legt den Ordner neuer Boards an; die Wurzel des Bereichs oder warum nicht. */
  boardFolder(place: WhiteboardPlace): Promise<AbsolutePath | Refused<FileReason>>
  /** Die Vorlagen im Index des Bereichs. */
  templatesOf(place: WhiteboardPlace): Promise<WhiteboardTemplate[]>
}

/** Welche Vorlage, und die Umgebung des Fensters für Dateibezüge auf einem persönlichen Board. */
interface TemplateChoice {
  id: string
  environment: AbsolutePath | undefined
}

const GONE = { refused: 'gone' } as const

/**
 * Ein Ziel im Ordner neuer Boards für die Vorschau, solange der Name fehlt: Welche Dateien das Board
 * erreicht, hängt nur vom Ordner ab (dem Vault, in dem es liegt), nicht vom Namen.
 */
const previewTarget = (place: WhiteboardPlace): EntryPath => childEntry(NEW_BOARD_FOLDER[place.scope], 'preview.canvas')

export function whiteboardTemplateUse({ files, rootOf, boardFolder, templatesOf }: TemplateUseParts) {
  /** Die Kopie der Vorlage für `target`: Text und die IDs der neutralen Platzhalter, oder warum nicht. */
  async function copyFor(
    place: WhiteboardPlace,
    choice: TemplateChoice,
    target: EntryPath
  ): Promise<WhiteboardTemplatePreview> {
    const template = (await templatesOf(place)).find((entry) => entry.id === choice.id)
    const source = template === undefined ? undefined : templateFile(place, template.path)
    if (source === undefined) return GONE
    const read = await files.readText(rootOf(place), source, { maxBytes: CANVAS_EDIT_BYTES })
    if (!('text' in read)) return read.reason === 'missing' ? GONE : fileProblem(read.reason, source)
    const parsed = parseCanvas(read.text)
    if (!parsed.ok) return fileProblem('not-text', source)
    const environment = place.scope === 'project' ? place.environment : choice.environment
    const policy = await templatePolicy(files, parsed.file.doc, { scope: place.scope, environment, source, target })
    const carried = carryReferences(parsed.file.doc, policy)
    return { text: serializeCanvas({ ...parsed.file, doc: carried.doc }), neutral: carried.neutral }
  }

  /** Was das Board aus der Vorlage enthielte; schreibt nichts. */
  const previewFromTemplate = (place: WhiteboardPlace, choice: TemplateChoice): Promise<WhiteboardTemplatePreview> =>
    copyFor(place, choice, previewTarget(place))

  /** Legt das Board `name` als Kopie der Vorlage an; überschreibt nie ein vorhandenes. */
  async function createFromTemplate(
    place: WhiteboardPlace,
    name: string,
    choice: TemplateChoice
  ): Promise<WhiteboardFromTemplateResult> {
    const entry = newBoardPath(place.scope, name)
    if (entry === undefined) return fileProblem('outside', name)
    // Alles ist gelesen und geprüft, bevor etwas geschrieben wird.
    const copy = await copyFor(place, choice, entry)
    if (!('text' in copy)) return copy
    const root = await boardFolder(place)
    if (typeof root === 'object') return fileProblem(root.reason, entry)
    const written = await files.update(root, entry, () => copy.text, { expect: 'absent' })
    if ('reason' in written) return fileProblem(written.reason, entry)
    return { board: { id: entry, path: entry, name: boardName(entry), archived: false } }
  }

  return { previewFromTemplate, createFromTemplate }
}
