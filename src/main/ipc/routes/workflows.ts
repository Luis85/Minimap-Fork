/**
 * Die Bibliothek der Workflows für das Fenster. Lesen geht als Operation durch das Tor (`workflow-look-ups.ts`,
 * workflow-board/73); Schreiben läuft noch hier, je Projekt nacheinander.
 */
import { workflows } from '../../../shared/contract/workflows'
import type { EnvironmentFiles } from '../../ports/environment-files'
import type { Connection } from '../../ports/connection'
import { processLanguage } from '../../../shared/i18n/current'
import { createProjectSkills, createWorkflowImport, createWorkflowLibrary } from '../../workflows'
import { readAgentProfile } from '../../agent-profiles'
import type { Language } from '../../../shared/i18n'
import type { Serially } from '../../../shared/util/serially'
import type { AppRouter } from '../sender'
import type { AgentOperationParts } from './agent-operations'
import { environmentPathIn } from './window'
import { workflowLookUpRoutes } from './workflow-look-ups'

export function routeWorkflows(
  router: AppRouter,
  files: EnvironmentFiles,
  operations: AgentOperationParts,
  serially: Serially
) {
  const { registry } = operations
  const path = environmentPathIn(registry)
  /**
   * Eine Vergabe der Workflow- und Versionskennungen je Projekt, auch bei mehreren Fenstern. Dieselbe
   * Warteschlange nimmt die Einrichtung für den Standard-Skill (`routeSetup`), damit zwei Schreibvorgänge
   * in einen Skill-Ordner nie verschränkt laufen.
   */
  function change<T>(sender: Connection, run: (library: ReturnType<typeof createWorkflowLibrary>) => Promise<T>) {
    const root = path(sender)
    return serially(root, () => run(createWorkflowLibrary(files, root)))
  }
  /** Skills (workflows/31): ohne Umgebung `folder-not-open`, ohne zu lesen; Schreiben nacheinander je Projekt. */
  const notOpen = { reason: 'folder-not-open' } as const
  function skills(sender: Connection) {
    const root = registry.environmentOf(sender)?.path
    return root && createProjectSkills(files, root)
  }
  const language = <T extends { language?: Language }>(input: T) => ({
    ...input,
    language: input.language ?? processLanguage()
  })
  return router.area(workflows, {
    ...workflowLookUpRoutes(operations),
    importDraft: (input, sender) => {
      const root = path(sender)
      const importDraft = createWorkflowImport(files, root, async (id) => {
        const result = await readAgentProfile(files, root, id)
        return 'profile' in result && !!result.profile
      })
      return change(sender, () => importDraft(input))
    },
    create: (input, sender) => change(sender, (lib) => lib.create(input)),
    save: (input, sender) => change(sender, (lib) => lib.save(input)),
    copy: (input, sender) => change(sender, (lib) => lib.copy(input)),
    rename: (input, sender) => change(sender, (lib) => lib.rename(input)),
    restore: (input, sender) => change(sender, (lib) => lib.restore(input)),
    publish: (input, sender) => change(sender, (lib) => lib.publish(input)),
    archive: (input, sender) => change(sender, (lib) => lib.archive(input)),
    remove: (input, sender) => change(sender, (lib) => lib.remove(input)),
    skillWrite: (input, sender) => {
      const service = skills(sender)
      return service ? change(sender, () => service.write(language(input))) : Promise.resolve(notOpen)
    },
    skillRename: (input, sender) => {
      const service = skills(sender)
      return service ? change(sender, () => service.rename(language(input))) : Promise.resolve(notOpen)
    },
    skillRemove: (input, sender) => {
      const service = skills(sender)
      return service ? change(sender, () => service.remove(input)) : Promise.resolve(notOpen)
    }
  })
}
