/** Anfragen des Bereichs Vorschau. */
import {
  filesReviewCurrent,
  filesReviewSource,
  filesMarkdownCurrent,
  filesReviewNotes,
  filesExternalImage,
  filesDocumentImage
} from '../../../shared/agent-api/operations/read-files'
import { fileShowPreview } from '../../../shared/agent-api/operations/watch-files'
import { askAsWindow, type AgentOperationParts } from './agent-operations'
import { askExplained, askOperation } from './gate-answers'
import {
  filesExportDiagram,
  filesSave,
  filesSaveDocumentImage,
  filesSaveReviewNote,
  filesHistoryList,
  filesHistoryOpen,
  filesHistoryCheckpoint,
  filesHistoryName,
  filesHistoryRestore,
  filesHistoryRemove
} from '../../../shared/agent-api/operations/write-files'
import type { RefusalDetail } from '../../../shared/agent-api/refusal-detail'
import { messages } from '../../../shared/i18n/current'
import { parse } from 'valibot'
import { preview } from '../../../shared/contract/preview'
import type { EditorProfile } from '../../ports/editor-profile'
import { openEntry } from '../../explorer'
import type { SystemHost } from '../../host'
import type { EnvironmentFiles } from '../../ports/environment-files'
import type { PlatformId } from '../../ports/host-platform'
import type { AppRouter } from '../sender'
import type { Disposable } from '../../ports/disposable'
import { environmentPathIn } from './window'

/** Was die Routen der Vorschau brauchen. Kommt aus dem Zusammenbau (`app/compose.ts`). */
interface PreviewParts extends AgentOperationParts {
  editor: EditorProfile
  host: PlatformId
  files: EnvironmentFiles
  system: Pick<SystemHost, 'dialog' | 'shell'>
}

function image({ data, mimeType }: { data: string; mimeType: string }) {
  return { data: Buffer.from(data, 'base64'), mimeType }
}

const history = {
  list: filesHistoryList,
  open: filesHistoryOpen,
  checkpoint: filesHistoryCheckpoint,
  name: filesHistoryName,
  restore: filesHistoryRestore,
  remove: filesHistoryRemove
}

function writeProblem<Reason extends string>({
  reason,
  detail
}: {
  reason: Reason | 'outside-scope'
  detail: RefusalDetail | undefined
}) {
  return { reason: detail?.file?.reason ?? (reason === 'outside-scope' ? ('outside' as const) : reason) }
}

function base64(data: Uint8Array) {
  return Buffer.from(data.buffer, data.byteOffset, data.byteLength).toString('base64')
}

export function routePreview(router: AppRouter, parts: PreviewParts): Disposable {
  const environmentPathOf = environmentPathIn(parts.registry)
  const diagram = askExplained(parts, filesExportDiagram)
  const saveImage = askExplained(parts, filesSaveDocumentImage)
  const saveNote = askExplained(parts, filesSaveReviewNote)
  const save = askExplained(parts, filesSave)
  const source = askExplained(parts, filesReviewSource)
  const current = askExplained(parts, filesReviewCurrent)
  const markdown = askExplained(parts, filesMarkdownCurrent)
  const external = askOperation(parts, filesExternalImage)
  const document = askExplained(parts, filesDocumentImage)
  const notes = askExplained(parts, filesReviewNotes)
  return router.area(preview, {
    reviewSource: async (request, sender) => {
      const answer = await source(request, sender)
      return 'reason' in answer ? null : answer.value
    },
    reviewCurrent: async (request, sender) => {
      const answer = await current(request, sender)
      return 'reason' in answer ? false : answer.value
    },
    markdownCurrent: async (request, sender) => {
      const answer = await markdown(request, sender)
      return 'reason' in answer ? false : answer.value
    },
    externalImage: async (request, sender) => {
      const answer = await external(request, sender)
      return 'data' in answer ? image(answer) : answer
    },
    markdownHistory: async ({ action, ...input }, sender) => {
      const answer = await askExplained(parts, history[action])(input, sender)
      if (!('reason' in answer)) return answer.value
      if (answer.reason === 'history-full') return { reason: 'full' as const }
      return { reason: answer.reason === 'outside-scope' ? ('unavailable' as const) : answer.reason }
    },
    exportDiagram: async (input, sender) => {
      const answer = await diagram(input.format === 'svg' ? input : { ...input, data: base64(input.data) }, sender)
      if (!('reason' in answer)) return answer.value
      return writeProblem(answer)
    },
    saveDocumentImage: async ({ folder, data, ...input }, sender) => {
      const answer = await saveImage({ ...input, directory: folder, data: base64(data) }, sender)
      if (!('reason' in answer)) return answer.value
      return writeProblem(answer)
    },
    readMarkdownDraft: (path, sender) => parts.editor.readDraft(environmentPathOf(sender), path),
    writeMarkdownDraft: (change, sender) => parts.editor.writeDraft(environmentPathOf(sender), change),
    documentImage: async (path, sender) => {
      const answer = await document({ path }, sender)
      if ('reason' in answer)
        return { reason: answer.reason === 'outside-scope' ? ('outside' as const) : answer.reason }
      return image(answer.value)
    },
    reviewNotes: async (path, sender) => {
      const answer = await notes({ path: parse(filesReviewNotes.input.entries.path, path) }, sender)
      if ('reason' in answer)
        return { reason: answer.reason === 'outside-scope' ? ('outside' as const) : answer.reason }
      return answer.value
    },
    saveReviewNote: async (change, sender) => {
      const answer = await saveNote(change, sender)
      if (!('reason' in answer)) return answer.value
      if (answer.reason === 'review-forbidden') return { reason: 'forbidden' as const }
      return writeProblem({ reason: answer.reason, detail: answer.detail })
    },
    show: async (input, sender) => {
      await askAsWindow(parts, fileShowPreview.id, input, sender)
    },
    openFile: async (path, sender) => (await openEntry(parts, environmentPathOf(sender), path, sender)) ?? null,
    save: async (input, sender) => {
      const answer = await save(input, sender)
      if (!('reason' in answer)) return { ok: true as const, ...answer.value }
      const reason = answer.reason === 'changed' ? 'changed' : 'failed'
      const key =
        answer.detail?.save ??
        (reason === 'changed' ? 'changed' : answer.reason === 'outside-scope' ? 'outside' : 'notSaved')
      return { ok: false, reason, message: messages().failures.save[key] } as const
    }
  })
}
