/**
 * Der Dienst hinter dem Port „Den Assistenten der Workflows fragen“ (`ports/workflow-assistant.ts`, workflow-board/83),
 * je Umgebung. Er hält nichts. Der Anbieter und das Leasing entstehen erst mit den Routen (`runtime`).
 */
import * as v from 'valibot'
import { profileIdSchema } from '../../../shared/agent-profiles/model'
import type { AbsolutePath } from '../../../shared/brands'
import { relativePath } from '../../../shared/workflow/paths'
import { agentView } from '../../ports/data-folder'
import type { EnvironmentFiles } from '../../ports/environment-files'
import type { SharedService } from '../../ports/environment-services'
import type { WorkflowAssistant } from '../../ports/workflow-assistant'
import { askWorkflowAssistant, type AssistantRuntime } from './index'

export interface WorkflowAssistantParts {
  files: EnvironmentFiles
  /** Bei jeder Frage neu gelesen; `undefined`: noch nicht verbunden. */
  runtime(): AssistantRuntime | undefined
  /** Gibt es dieses Agentenprofil in der Umgebung? */
  hasAgent(files: EnvironmentFiles, environment: AbsolutePath, id: string): Promise<boolean>
}

export const createWorkflowAssistants =
  ({ files, runtime, hasAgent }: WorkflowAssistantParts) =>
  (environment: AbsolutePath): SharedService<WorkflowAssistant> => ({
    for(viewer) {
      const seen = agentView(files, viewer)
      async function known(kind: 'agent' | 'skill', name: string) {
        if (kind === 'agent') {
          const id = name.slice('agent:'.length)
          return name.startsWith('agent:') && v.is(profileIdSchema, id) && hasAgent(seen, environment, id)
        }
        if (!/^[a-zA-Z0-9_-]+$/u.test(name)) return false
        const entry = relativePath('.claude/skills/' + name + '/SKILL.md')
        return !!entry && (await seen.kind(environment, entry, { follow: false })) === 'file'
      }
      return {
        async ask(request, signal) {
          const connected = runtime()
          if (!connected) return { reason: 'unavailable' }
          return askWorkflowAssistant({ ...connected, known }, environment, request, signal)
        }
      }
    }
  })
