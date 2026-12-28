/**
 * Die Bibliothek der Workflows für das Fenster. Lesen und Schreiben gehen als Operationen durch das Tor
 * (`workflow-look-ups.ts`, workflow-board/73, und `workflow-writes.ts`, workflow-board/85); nur einen Workflow als Skill
 * schreibt es noch hier.
 */
import { workflows } from '../../../shared/contract/workflows'
import type { EnvironmentFiles } from '../../ports/environment-files'
import type { Connection, WindowConnection } from '../../ports/connection'
import { processLanguage } from '../../../shared/i18n/current'
import { createProjectSkills } from '../../workflows'
import type { Language } from '../../../shared/i18n'
import type { Serially } from '../../../shared/util/serially'
import type { AppRouter } from '../sender'
import type { AgentOperationParts } from './agent-operations'
import { workflowLookUpRoutes } from './workflow-look-ups'
import { workflowWriteRoutes } from './workflow-writes'

/**
 * `serially` ist die eine Warteschlange je Projekt: Bibliothek (`workflowWriting`), Skills und die Einrichtung
 * (`routeSetup`) schreiben darin nacheinander, damit sich zwei nie im selben Ordner verschränken.
 */
export function routeWorkflows(
  router: AppRouter,
  files: EnvironmentFiles,
  operations: AgentOperationParts,
  serially: Serially
) {
  const { registry } = operations
  const notOpen = { reason: 'folder-not-open' } as const
  /** Skills (workflows/31): ohne Umgebung `folder-not-open`, ohne zu lesen; Schreiben nacheinander je Projekt. */
  async function skill<T>(sender: Connection, write: (service: ReturnType<typeof createProjectSkills>) => Promise<T>) {
    const root = registry.environmentOf(sender as WindowConnection)?.path
    return root ? serially(root, () => write(createProjectSkills(files, root))) : notOpen
  }
  const language = <T extends { language?: Language }>(input: T) => ({
    ...input,
    language: input.language ?? processLanguage()
  })
  return router.area(workflows, {
    ...workflowLookUpRoutes(operations),
    ...workflowWriteRoutes(operations),
    skillWrite: (input, sender) => skill(sender, (service) => service.write(language(input))),
    skillRename: (input, sender) => skill(sender, (service) => service.rename(language(input))),
    skillRemove: (input, sender) => skill(sender, (service) => service.remove(input))
  })
}
