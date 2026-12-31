import type { AbsolutePath, EntryPath } from '../../../../shared/brands'
import { catalog, kinds, umlExample } from '../../../../shared/diagrams/uml/catalog'
import { readUml } from '../../../../shared/diagrams/uml/model'
import { umlBoard } from '../../../../shared/diagrams/uml/board'
import type { canvasOperations } from '../../../../shared/plugins/canvas/operations'
import { isWhiteboardName, isCanvasName } from '../../../../shared/whiteboard/file-name'
import { callerScope } from '../../../agent-api'
import type { EnvironmentFiles } from '../../../ports/environment-files'
import { whiteboardLocation, createCanvasFile } from '../../../whiteboards'
import type { HandlersOf } from '../core-operations'

/** Wie beim schnellen Zeichnen: nur das aktuelle Projekt, ohne Zugriff auf das persönliche Profil. */
export function canvasHandlers(
  files: EnvironmentFiles,
  saved: (root: AbsolutePath, path: EntryPath) => void
): HandlersOf<typeof canvasOperations> {
  return {
    'canvas.uml': {
      scope: callerScope,
      async run({ input }) {
        const { kind } = input
        const list = [...kinds]
        if (!kind) return { ok: true, value: { kinds: list } }
        const { elements, links } = catalog[kind]
        const read = readUml(umlExample(kind))
        if ('problem' in read) return { reason: 'model-invalid', detail: { path: '/example' + read.problem.path } }
        return { ok: true, value: { kinds: list, elements, links, example: read.model } }
      }
    },
    'canvas.draw-uml': {
      scope: callerScope,
      async run({ caller, input }) {
        const { name } = input
        if (!isWhiteboardName(name) || isCanvasName(name)) return { reason: 'invalid-name' }
        const read = readUml(input.model)
        if ('problem' in read) return { reason: 'model-invalid', detail: { path: '/model' + read.problem.path } }
        const root = caller.environment
        const folder = await whiteboardLocation(files, root)
        if (typeof folder !== 'string') return { reason: 'write-failed' }
        const written = await createCanvasFile(files, root, { folder, names: [name], text: umlBoard(read.model) })
        if ('reason' in written) return { reason: written.reason === 'exists' ? 'exists' : 'write-failed' }
        saved(root, written.entry)
        return { ok: true, value: { path: written.entry, title: read.model.title } }
      }
    }
  }
}
