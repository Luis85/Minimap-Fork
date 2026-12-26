/**
 * Die Handler von „Anforderungen importieren“ (workflow-board/84), alle über den Dienst `requirementsImport` der geprüften
 * Umgebung. Wessen Quelle er hält und welche Pfade ihm offenstehen, entscheidet der Dienst am Aufrufer.
 */
import type {
  boardOpenImportSource,
  boardPreviewImport,
  boardRunImport,
  boardSurveyImport
} from '../../../shared/agent-api/operations/import-requirements'
import type { AgentCall } from '../../../shared/agent-api/define-operation'
import type { EnvironmentServices, KernelServices } from '../../ports/environment-services'
import type { ImportWritten, RequirementsImport } from '../../ports/requirements-import'
import { callerScope, type OperationHandler, type StreamHandler } from '../gate'
import { workStream } from '../work-stream'

export interface BoardImportHandlerParts {
  services: EnvironmentServices<Pick<KernelServices, 'requirementsImport'>>
}

/** So viele Byte Einträge nennt ein Ergebnis; ein Strom hält ungelesen höchstens 1 MiB (`STREAM_BUFFER_BYTES`). */
const RESULT_BYTES = 768 * 1024

/** Das Ergebnis, so weit es in ein Element passt: zuerst, was nicht ging. */
export function listedResult({ epics, created, failed }: ImportWritten) {
  let left = RESULT_BYTES
  const fitting = <Entry>(entries: readonly Entry[]): Entry[] => {
    const end = entries.findIndex((entry) => (left -= Buffer.byteLength(JSON.stringify(entry)) + 1) < 0)
    return end < 0 ? [...entries] : entries.slice(0, end)
  }
  const listed = { epics, failed: fitting(failed), created: fitting(created) }
  const omitted = failed.length + created.length - listed.failed.length - listed.created.length
  return { ...listed, omitted }
}

export function boardImportHandlers({ services }: BoardImportHandlerParts) {
  /** Ein Handler über dem Dienst; sein Wert geht hinaus, wie er ist. */
  const over = <Op extends AgentCall>(
    ask: (
      imports: RequirementsImport,
      input: Parameters<OperationHandler<Op>['run']>[0]['input']
    ) => Promise<Awaited<ReturnType<OperationHandler<Op>['run']>>>
  ): OperationHandler<Op> => ({
    scope: callerScope,
    run: ({ caller, scope: { environment }, input }) =>
      services.use('requirementsImport', { caller, environment }, (imports) => ask(imports, input))
  })
  const run: StreamHandler<typeof boardRunImport> = {
    scope: callerScope,
    open: ({ caller, signal, scope: { environment }, input: { source, mapping } }) =>
      workStream((step: (value: { done: number; total: number }) => void) =>
        // Der Aufruf hält den Dienst, bis der Import vorbei ist, auch wenn niemand mehr zuhört.
        services.use('requirementsImport', { caller, environment }, async (imports) => {
          let now = { done: 0, total: 0 }
          const report = (done: number, total: number) => step((now = { done, total }))
          const ran = await imports.run(source, mapping, {
            planned: (total) => report(0, total),
            progress: report,
            signal
          })
          return 'reason' in ran ? ran : { last: { ...now, result: listedResult(ran.result) } }
        })
      )
  }
  return {
    'board.open-import-source': over<typeof boardOpenImportSource>(async (imports, { source }) => {
      const opened = await imports.open(source)
      if ('reason' in opened) return opened
      const { read, survey, mapping } = opened
      return { ok: true, value: { files: read.files.length, skipped: read.skipped, survey, mapping } }
    }),
    'board.survey-import': over<typeof boardSurveyImport>(async (imports, { source, fields }) => {
      const counted = await imports.survey(source, fields)
      return 'reason' in counted ? counted : { ok: true, value: counted }
    }),
    'board.preview-import': over<typeof boardPreviewImport>(async (imports, { source, mapping }) => {
      const preview = await imports.preview(source, mapping)
      return 'reason' in preview ? preview : { ok: true, value: preview }
    }),
    'board.run-import': run
  } as const
}
