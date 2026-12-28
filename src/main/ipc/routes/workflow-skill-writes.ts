/**
 * Einen Workflow als Skill schreiben, umbenennen und entfernen im Fenster (workflow-board/87): je Eintrag die Operation aus
 * `write-workflows-as-skills.ts` am Tor. Alle nimmt das Tor nur vom Fenster an. Ohne offenen Ordner bleibt es
 * `folder-not-open`.
 */
import type { AgentCall } from '../../../shared/agent-api/define-operation'
import * as ops from '../../../shared/agent-api/operations/write-workflows-as-skills'
import type { WindowConnection } from '../../ports/connection'
import type { AgentOperationParts } from './agent-operations'
import { askOperation } from './gate-answers'

export function workflowSkillWriteRoutes(operations: AgentOperationParts) {
  function inFolder<Op extends AgentCall>(operation: Op) {
    const ask = askOperation(operations, operation)
    return async (input: Parameters<typeof ask>[0], sender: WindowConnection) =>
      operations.registry.environmentOf(sender) ? ask(input, sender) : { reason: 'folder-not-open' as const }
  }
  return {
    skillWrite: inFolder(ops.workflowsSkillWrite),
    skillRename: inFolder(ops.workflowsSkillRename),
    skillRemove: inFolder(ops.workflowsSkillRemove)
  }
}
