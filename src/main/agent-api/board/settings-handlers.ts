/**
 * Die Handler von „Das Board einrichten“ (workflow-board/81), alle über den Dienst `boardSettings` der geprüften Umgebung.
 * Hier steht nur, wie Antworten und Ablehnungen heißen. Vorlagen im Profil und im Projekt teilen sich einen Handler: Wer
 * die im Profil schreibt, entscheidet das Tor am Merkmal der Operation.
 */
import type * as v from 'valibot'
import type { AgentCall } from '../../../shared/agent-api/define-operation'
import type * as ops from '../../../shared/agent-api/operations/set-up-the-board'
import type { FileProblem } from '../../../shared/file-problem'
import type { TemplateFileOrigin } from '../../../shared/workflow/templates'
import type { BoardSettings, ConfigSave, ConfigStore } from '../../ports/board-settings'
import type { EnvironmentServices, KernelServices } from '../../ports/environment-services'
import { callerScope, type OperationHandler } from '../gate'

export interface BoardSettingsHandlerParts {
  services: EnvironmentServices<Pick<KernelServices, 'boardSettings'>>
}

/** Eine Datei, die nicht ging; ohne sie stand es im Profil, und mehr ist darüber nicht zu sagen. */
const failed = ({ reason, entry }: FileProblem) => ({
  ...{ reason: 'write-failed' as const, detail: { file: { reason, entry } } }
})
const OUTSIDE = { reason: 'outside-scope' } as const

/** Warum die Konfiguration blieb, wo und wie sie ist. */
function configRefused(result: Exclude<ConfigSave | ConfigStore, { kind: 'saved' | 'changed' | 'exists' }>) {
  if (result.kind === 'failed') return failed(result)
  if (result.kind === 'unsaved') return { reason: 'write-failed' as const }
  return OUTSIDE
}

export function boardSettingsHandlers({ services }: BoardSettingsHandlerParts) {
  /** Ein Handler über dem Dienst der geprüften Umgebung. */
  const over = <Op extends AgentCall>(
    run: (
      settings: BoardSettings,
      input: Parameters<OperationHandler<Op>['run']>[0]['input']
    ) => Promise<Awaited<ReturnType<OperationHandler<Op>['run']>>>
  ): OperationHandler<Op> => ({
    scope: callerScope,
    run: ({ caller, scope: { environment }, input }) =>
      services.use('boardSettings', { caller, environment }, (settings) => run(settings, input))
  })
  const save =
    (origin: TemplateFileOrigin) =>
    async (settings: BoardSettings, { id, template, revision }: v.InferOutput<typeof ops.boardSaveTemplate.input>) => {
      const result = await settings.saveTemplate(origin, id, template, revision ?? null)
      switch (result.kind) {
        case 'saved':
          return { ok: true as const, value: { id, revision: result.template.hash ?? '' } }
        case 'changed':
          return { reason: 'revision-changed' as const }
        case 'exists':
          return { reason: 'name-taken' as const }
        case 'refused':
          return OUTSIDE
        case 'failed':
          return failed(result)
      }
    }
  const remove =
    (origin: TemplateFileOrigin) =>
    async (settings: BoardSettings, { id, revision }: v.InferOutput<typeof ops.boardDeleteTemplate.input>) => {
      const result = await settings.deleteTemplate(origin, id, revision)
      switch (result.kind) {
        case 'deleted':
          return { ok: true as const, value: { id } }
        case 'missing':
          return { reason: 'not-found' as const }
        case 'changed':
          return { reason: 'revision-changed' as const }
        case 'refused':
          return OUTSIDE
        case 'failed':
          return failed(result)
      }
    }
  const seed = (origin: TemplateFileOrigin) => async (settings: BoardSettings) => ({
    ...{ ok: true as const, value: { entries: await settings.seedTemplates(origin) } }
  })

  return {
    'board.set-review-history': over<typeof ops.boardSetReviewHistory>(async (settings, { enabled }) => {
      const history = settings.setReviewHistory(enabled)
      return 'reason' in history ? history : { ok: true, value: history }
    }),
    'board.save-config': over<typeof ops.boardSaveConfig>(async (settings, { config, revision }) => {
      const result = await settings.saveConfig(config, revision)
      if (result.kind === 'saved') return { ok: true, value: { source: result.source, revision: result.revision } }
      if (result.kind === 'changed') return { reason: 'revision-changed' }
      if (result.kind === 'invalid' && result.problem !== 'outside') return { reason: 'root-invalid' }
      return configRefused(result)
    }),
    'board.store-config-in-repo': over<typeof ops.boardStoreConfigInRepo>(async (settings) => {
      const result = await settings.storeConfigInRepo()
      if (result.kind === 'saved') return { ok: true, value: { source: result.source, revision: result.revision } }
      return result.kind === 'exists' ? { reason: 'config-exists' } : configRefused(result)
    }),
    'board.save-template': over<typeof ops.boardSaveTemplate>(save('repo')),
    'board.delete-template': over<typeof ops.boardDeleteTemplate>(remove('repo')),
    'board.seed-templates': over<typeof ops.boardSeedTemplates>(seed('repo')),
    'board.save-local-template': over<typeof ops.boardSaveLocalTemplate>(save('local')),
    'board.delete-local-template': over<typeof ops.boardDeleteLocalTemplate>(remove('local')),
    'board.seed-local-templates': over<typeof ops.boardSeedLocalTemplates>(seed('local'))
  } as const
}
