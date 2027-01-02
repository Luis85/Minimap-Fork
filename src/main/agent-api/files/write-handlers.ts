/** Dateiänderungen über die Sicht des Aufrufers. Nur für das Fenster bleibt der Schlüssel seiner Speichermeldung. */
import type { CallerInEnvironment } from '../../../shared/agent-api/caller'
import type { fileWrites } from '../../../shared/agent-api/operations/write-files'
import { SAVE_KEYS } from '../../../shared/agent-api/refusal-detail'
import type { AbsolutePath } from '../../../shared/brands'
import type { FileReason } from '../../../shared/file-problem'
import { messages } from '../../../shared/i18n/current'
import type { HistoryAction } from '../../../shared/markdown-history'
import type { FileWriting, FileWriterView } from '../../ports/file-writing'
import { callerScope, type OperationHandlers } from '../gate'

export interface FileWriteHandlerParts {
  fileWriting?: FileWriting | undefined
}

const valueOf = <T>(value: T) => ({ ok: true, value }) as const
const pathReason = (reason: 'outside' | 'credential-file') =>
  ({ reason: reason === 'outside' ? 'outside-scope' : reason }) as const

function refused(reason: FileReason | 'invalid', entry: string) {
  switch (reason) {
    case 'credential-file':
    case 'outside':
      return pathReason(reason)
    case 'invalid':
    case 'changed':
    case 'missing':
    case 'exists':
      return { reason } as const
    default:
      return { reason: 'failed', detail: { file: { entry, reason } } } as const
  }
}

async function history(view: FileWriterView, request: HistoryAction) {
  const answer = await view.markdownHistory(request)
  if (!('reason' in answer)) return valueOf(answer)
  const { reason } = answer
  if (reason === 'outside' || reason === 'credential-file') return pathReason(reason)
  return { reason: reason === 'full' ? 'history-full' : reason } as const
}

export function fileWriteHandlers({ fileWriting }: FileWriteHandlerParts): OperationHandlers<typeof fileWrites> {
  function use<Input, Answer>(
    run: (view: FileWriterView, input: Input, caller: CallerInEnvironment) => Promise<Answer>
  ) {
    return {
      scope: callerScope,
      async run({
        caller,
        input,
        scope: { environment },
        signal
      }: {
        caller: CallerInEnvironment
        input: Input
        scope: { environment: AbsolutePath }
        signal: AbortSignal
      }) {
        // Nach Beginn lässt der Datei-Port den atomaren Austausch auch bei einem Abbruch zu Ende laufen.
        if (!fileWriting || signal.aborted) return { reason: 'operation-failed' } as const
        return run(fileWriting(environment, caller), input, caller)
      }
    }
  }

  return {
    'files.delete': use(async (view, input) => {
      const answer = await view.delete(input)
      return 'reason' in answer ? pathReason(answer.reason) : valueOf(answer)
    }),
    'files.export-diagram': use(async (view, input) => {
      const answer = await view.exportDiagram(
        input.format === 'svg' ? input : { ...input, data: Buffer.from(input.data, 'base64') }
      )
      return 'reason' in answer ? refused(answer.reason, input.path) : valueOf(answer)
    }),
    'files.save-document-image': use(async (view, { directory, data, ...input }) => {
      const answer = await view.saveDocumentImage({ ...input, folder: directory, data: Buffer.from(data, 'base64') })
      if (!('reason' in answer)) return valueOf(answer)
      return answer.reason === 'type' ? ({ reason: answer.reason } as const) : refused(answer.reason, input.path)
    }),
    'files.save-review-note': use(async (view, input) => {
      const answer = await view.saveReviewNote(input)
      if (!('reason' in answer)) return valueOf(answer)
      return answer.reason === 'forbidden'
        ? ({ reason: 'review-forbidden' } as const)
        : refused(answer.reason, 'path' in input ? input.path : '')
    }),
    'files.save': use(async (view, input, caller) => {
      const answer = await view.save(input)
      if (!('ok' in answer)) return pathReason(answer.reason)
      if (answer.ok)
        return valueOf({ hash: answer.hash, ...(answer.historyFailed && { historyFailed: true as const }) })
      if (caller.kind !== 'owner') return { reason: answer.reason }
      const words = messages().failures.save
      const save = SAVE_KEYS.find((key) => words[key] === answer.message)
      return { reason: answer.reason, ...(save && { detail: { save } }) }
    }),
    'files.history-list': use((view, input) => history(view, { ...input, action: 'list' })),
    'files.history-open': use((view, input) => history(view, { ...input, action: 'open' })),
    'files.history-checkpoint': use((view, input) => history(view, { ...input, action: 'checkpoint' })),
    'files.history-name': use((view, input) => history(view, { ...input, action: 'name' })),
    'files.history-restore': use((view, input) => history(view, { ...input, action: 'restore' })),
    'files.history-remove': use((view, input) => history(view, { ...input, action: 'remove' }))
  }
}
