/**
 * Die Handler von „Einen Workflow als Skill schreiben“ (workflow-board/87), über den Dienst `workflowWriting` der
 * Umgebung. Wer sie rufen darf, entscheidet allein das Tor (`callers: 'human'`).
 */
import type * as ops from '../../../shared/agent-api/operations/write-workflows-as-skills'
import type { EnvironmentServices, KernelServices } from '../../ports/environment-services'
import type { SkillsWritten } from '../../ports/workflow-writing'
import { callerScope, type OperationHandler } from '../gate'

export interface WorkflowSkillHandlerParts {
  services: EnvironmentServices<Pick<KernelServices, 'workflowWriting'>>
}

const answerOf = (done: SkillsWritten) => ('reason' in done ? done : { ok: true as const, value: done })

export function workflowSkillHandlers({ services }: WorkflowSkillHandlerParts) {
  const write: OperationHandler<typeof ops.workflowsSkillWrite> = {
    scope: callerScope,
    run: ({ caller, scope: { environment }, input }) =>
      services.use('workflowWriting', { caller, environment }, async (workflows) =>
        answerOf(await workflows.skillWrite(input))
      )
  }
  const rename: OperationHandler<typeof ops.workflowsSkillRename> = {
    scope: callerScope,
    run: ({ caller, scope: { environment }, input }) =>
      services.use('workflowWriting', { caller, environment }, async (workflows) =>
        answerOf(await workflows.skillRename(input))
      )
  }
  const remove: OperationHandler<typeof ops.workflowsSkillRemove> = {
    scope: callerScope,
    run: ({ caller, scope: { environment }, input }) =>
      services.use('workflowWriting', { caller, environment }, async (workflows) => ({
        ok: true as const,
        value: await workflows.skillRemove(input)
      }))
  }
  return { 'workflows.skill-write': write, 'workflows.skill-rename': rename, 'workflows.skill-remove': remove } as const
}
