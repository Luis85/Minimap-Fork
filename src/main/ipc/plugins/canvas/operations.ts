import { childEntry, type AbsolutePath, type EntryPath } from '../../../../shared/brands'
import { CANVAS_EDIT_BYTES, DEFAULT_LAYOUT } from '../../../../shared/canvas/model'
import { serializeCanvas } from '../../../../shared/canvas/serialize'
import { readDesign } from '../../../../shared/diagrams/architecture/model'
import { inspectArchitecture, iterate, summary } from '../../../../shared/diagrams/architecture/review'
import { catalog, kinds, umlExample } from '../../../../shared/diagrams/uml/catalog'
import { readUml } from '../../../../shared/diagrams/uml/model'
import { umlBoard } from '../../../../shared/diagrams/uml/board'
import type { canvasOperations } from '../../../../shared/plugins/canvas/operations'
import { isWhiteboardName, isCanvasName } from '../../../../shared/whiteboard/file-name'
import { callerScope } from '../../../agent-api'
import type { EnvironmentFiles } from '../../../ports/environment-files'
import { whiteboardLocation, createCanvasFile } from '../../../whiteboards'
import type { HandlersOf } from '../core-operations'

function previewChanges(...args: Parameters<typeof iterate>) {
  const next = iterate(...args)
  if (!('problem' in next)) return { changed: next.changes.map((c) => c.id), conflicts: [] }
  const issue = next.problem
  return {
    changed: [],
    problem: issue.rule,
    conflicts: [...(issue.ids ?? []), ...(issue.conflicts ?? []).map((c) => c.id), ...(issue.id ? [issue.id] : [])]
  }
}
/** Wie beim schnellen Zeichnen: nur das aktuelle Projekt, ohne Zugriff auf das persönliche Profil. */
export function canvasHandlers(
  files: EnvironmentFiles,
  saved: (root: AbsolutePath, path: EntryPath) => void
): HandlersOf<typeof canvasOperations> {
  async function save(root: AbsolutePath, name: string, text: string) {
    const folder = await whiteboardLocation(files, root)
    if (typeof folder !== 'string') return { reason: 'write-failed' } as const
    const written = await createCanvasFile(files, root, { folder, names: [name], text })
    if ('reason' in written) return { reason: written.reason === 'exists' ? 'exists' : 'write-failed' } as const
    saved(root, written.entry)
    return { path: written.entry }
  }
  async function open(root: AbsolutePath, name: string) {
    if (!isWhiteboardName(name) || isCanvasName(name)) return { reason: 'invalid-name' } as const
    const folder = await whiteboardLocation(files, root)
    const entry = typeof folder === 'string' && childEntry(folder, name + '.canvas')
    if (!entry) return { reason: 'board-unavailable' } as const
    const read = await files.readText(root, entry, { maxBytes: CANVAS_EDIT_BYTES })
    if ('reason' in read) return { reason: 'board-unavailable' } as const
    const review = inspectArchitecture(read.text)
    if ('problem' in review) return { reason: 'board-unavailable' } as const
    return { review, version: read.version }
  }
  async function previous(root: AbsolutePath, from?: { name: string; version: string }) {
    if (!from) return { review: undefined }
    const prior = await open(root, from.name)
    if (prior.reason) return prior
    if (prior.version !== from.version) return { reason: 'revision-changed' } as const
    return prior
  }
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
        const result = await save(caller.environment, name, umlBoard(read.model))
        if (result.reason) return result
        return { ok: true, value: { ...result, title: read.model.title } }
      }
    },
    'canvas.review-architecture': {
      scope: callerScope,
      async run({ caller, input }) {
        const result = await open(caller.environment, input.name)
        if (result.reason) return result
        const candidate = input.proposal && readDesign(input.proposal)
        if (candidate && 'problem' in candidate)
          return { reason: 'model-invalid', detail: { path: '/proposal' + candidate.problem.path } }
        const preview = candidate && previewChanges(candidate.model, result.review)
        const {
          review: { model, round, edits },
          version
        } = result
        return {
          ok: true,
          value: {
            ...summary(model),
            name: input.name,
            round,
            edits,
            version,
            questions: model.questions,
            ...(preview && { preview }),
            ...(input.includeModel && { model })
          }
        }
      }
    },
    'canvas.draw-architecture': {
      scope: callerScope,
      async run({ caller, input }) {
        const { name, from } = input
        if (!isWhiteboardName(name) || isCanvasName(name)) return { reason: 'invalid-name' }
        const read = readDesign(input.model)
        if ('problem' in read) return { reason: 'model-invalid', detail: { path: '/model' + read.problem.path } }
        const prior = await previous(caller.environment, from)
        if (prior.reason) return prior
        const next = iterate(read.model, prior.review)
        if ('problem' in next) return { reason: 'conflict', detail: { path: next.problem.path } }
        const result = await save(caller.environment, name, serializeCanvas({ doc: next.doc, layout: DEFAULT_LAYOUT }))
        if (result.reason) return result
        return {
          ok: true,
          value: { ...result, ...summary(read.model), round: next.round, changed: next.changes.map((c) => c.id) }
        }
      }
    }
  }
}
