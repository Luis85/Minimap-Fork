/**
 * Vorlagen eines Speicherbereichs verwalten (whiteboard-vorlagen/01, Entscheidungen 1 bis 3 und 8):
 * ein Board als Vorlage sichern, umbenennen, entfernen.
 *
 * Sichern schreibt direkt das Layout als eigene Datei in den Ordner der Vorlagen des Bereichs
 * (`TEMPLATE_FOLDER`) und trägt sie in den Index ein. Die Vorlage ist eine unabhängige Kopie:
 * Ändern der Vorlage berührt weder die Quelle noch bestehende Boards. Zulässige Bezüge bleiben,
 * die anderen werden neutrale Platzhalter (`shared/whiteboards/references.ts`); persönliche
 * Ausgaben, Freigaben, Regeln und Sessions gehen nicht mit. Im Projekt teilt Git Datei und
 * Indexeintrag; persönlich bleibt beides im Profil.
 *
 * Umbenennen ändert nur den Namen im Index. Entfernen trägt zuerst aus dem Index aus und löscht
 * dann die Datei, aber nur im Ordner der Vorlagen, nie ein Board.
 */
import { childEntry, type AbsolutePath, type EntryPath } from '../../../../../shared/brands'
import { CANVAS_EDIT_BYTES } from '../../../../../shared/canvas/model'
import { parseCanvas } from '../../../../../shared/canvas/parse'
import { serializeCanvas } from '../../../../../shared/canvas/serialize'
import type { WhiteboardGroupResult } from '../../../../../shared/contract/whiteboard-library'
import { fileProblem, type FileReason, type Refused } from '../../../../../shared/file-problem'
import { carryReferences } from '../../../../../shared/whiteboards/references'
import { inTemplateFolder, newTemplatePath, TEMPLATE_FOLDER } from '../../../../../shared/whiteboards/template-path'
import type { EnvironmentFiles } from '../../../../ports/environment-files'
import { readIndex } from './index-file'
import type { createIndexStore, IndexWrite } from './index-store'
import { withNewTemplate, withoutTemplate, withTemplateName } from './index-templates'
import { isCanvasEntry } from './scan'
import { templatePolicy } from './template-policy'

type IndexStore = ReturnType<typeof createIndexStore>
/** Ein Bereich: das Projekt einer Umgebung oder das Profil. */
type WhiteboardPlace = Parameters<IndexStore['change']>[0]

interface TemplateParts {
  files: EnvironmentFiles
  store: IndexStore
  rootOf(place: WhiteboardPlace): AbsolutePath
  /** Legt den Ordner der Vorlagen an; die Wurzel des Bereichs oder warum nicht. */
  folderOf(place: WhiteboardPlace): Promise<AbsolutePath | Refused<FileReason>>
  newId(): string
}

/** Was eine neue Vorlage braucht: das Board, ihr Name und die Umgebung des Fensters für Dateibezüge. */
interface TemplateSource {
  source: EntryPath
  name: string
  environment: AbsolutePath | undefined
}

/**
 * Die Datei einer Vorlage, nur direkt im Ordner der Vorlagen und als `.canvas`: Ein Eintrag, der
 * auf ein Board oder anderswohin zeigt, löscht nichts.
 */
export function templateFile(place: WhiteboardPlace, path: string): EntryPath | undefined {
  if (!isCanvasEntry(path) || !inTemplateFolder(place.scope, path)) return undefined
  const name = path.slice(TEMPLATE_FOLDER[place.scope].length + 1)
  return name.includes('/') ? undefined : childEntry(TEMPLATE_FOLDER[place.scope], name)
}

/** So viele Dateinamen probiert das Sichern, bevor es aufgibt. */
const MAX_FILE_TRIES = 20

const withId = (written: IndexWrite, id: string): WhiteboardGroupResult =>
  'ok' in written ? { ok: true, id } : written

export function whiteboardTemplates({ files, store, rootOf, folderOf, newId }: TemplateParts) {
  /** Das Layout des Boards für die Vorlage unter `target`, oder warum nicht. */
  async function layoutOf(place: WhiteboardPlace, input: TemplateSource, target: EntryPath) {
    const read = await files.readText(rootOf(place), input.source, { maxBytes: CANVAS_EDIT_BYTES })
    if (!('text' in read)) return fileProblem(read.reason, input.source)
    const parsed = parseCanvas(read.text)
    if (!parsed.ok) return fileProblem('not-text', input.source)
    const environment = place.scope === 'project' ? place.environment : input.environment
    const policy = await templatePolicy(files, parsed.file.doc, {
      scope: place.scope,
      environment,
      source: input.source,
      target
    })
    return { text: serializeCanvas({ ...parsed.file, doc: carryReferences(parsed.file.doc, policy).doc }) }
  }

  /**
   * Schreibt die Datei unter dem Namen, sonst unter „Name 2“, „Name 3“ …: Nach einem Umbenennen
   * trägt eine Datei noch den alten Namen. Nichts wird überschrieben.
   */
  async function writeFree(root: AbsolutePath, place: WhiteboardPlace, name: string, text: string) {
    let last = fileProblem('exists', name)
    for (let count = 1; count <= MAX_FILE_TRIES; count++) {
      const target = newTemplatePath(place.scope, count === 1 ? name : `${name.trim()} ${count}`)
      if (target === undefined) return fileProblem('outside', name)
      const written = await files.update(root, target, () => text, { expect: 'absent' })
      if (!('reason' in written)) return target
      last = fileProblem(written.reason, target)
      if (written.reason !== 'exists') return last
    }
    return last
  }

  async function saveTemplate(place: WhiteboardPlace, input: TemplateSource): Promise<WhiteboardGroupResult> {
    if (!isCanvasEntry(input.source) || inTemplateFolder(place.scope, input.source))
      return fileProblem('outside', input.source)
    if (!input.name.trim()) return { refused: 'empty' }
    const first = newTemplatePath(place.scope, input.name)
    if (first === undefined) return fileProblem('outside', input.name)
    const layout = await layoutOf(place, input, first)
    if ('reason' in layout) return layout
    const root = await folderOf(place)
    if (typeof root === 'object') return fileProblem(root.reason, first)
    const target = await writeFree(root, place, input.name, layout.text)
    if (typeof target === 'object') return target
    const id = newId()
    const indexed = await store.change(place, (raw) => withNewTemplate(raw, { id, name: input.name, path: target }), '')
    // Ohne Eintrag bliebe die Datei verwaist: Sie geht wieder, der Grund des Index zählt.
    if (!('ok' in indexed)) await files.remove(root, target)
    return withId(indexed, id)
  }

  async function renameTemplate(place: WhiteboardPlace, id: string, name: string): Promise<WhiteboardGroupResult> {
    return withId(await store.change(place, (raw) => withTemplateName(raw, id, name), ''), id)
  }

  async function removeTemplate(place: WhiteboardPlace, id: string): Promise<WhiteboardGroupResult> {
    let path: string | undefined
    const written = await store.change(
      place,
      (raw) => {
        path = readIndex(raw).templates.find((template) => template.id === id)?.path
        return withoutTemplate(raw, id)
      },
      ''
    )
    if (!('ok' in written)) return written
    const file = path === undefined ? undefined : templateFile(place, path)
    if (file === undefined) return { ok: true, id }
    const removed = await files.remove(rootOf(place), file)
    return removed === 'removed' || removed.reason === 'missing' ? { ok: true, id } : fileProblem(removed.reason, file)
  }

  return { saveTemplate, renameTemplate, removeTemplate }
}
