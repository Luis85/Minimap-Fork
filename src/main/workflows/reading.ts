/**
 * Der Dienst hinter dem Port „Die Workflows eines Projekts lesen“ (`ports/workflow-reading.ts`, workflow-board/73), je
 * Umgebung. Er hält nichts und schreibt nichts: Jede Frage liest neu, mit den Dateien ihres Aufrufers.
 */
import type { AbsolutePath } from '../../shared/brands'
import { processLanguage } from '../../shared/i18n/current'
import { agentView } from '../ports/data-folder'
import type { ContributedWorkflows } from '../ports/contributed-workflows'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { SharedService } from '../ports/environment-services'
import type { WorkflowReading } from '../ports/workflow-reading'
import { createWorkflowLibrary } from './library'
import { createWorkflowExport, inspectTransfer } from './packages'
import { createProjectSkills } from './skills'

export const createWorkflowReadings =
  ({ files, contributed }: { files: EnvironmentFiles; contributed?: ContributedWorkflows | undefined }) =>
  (environment: AbsolutePath): SharedService<WorkflowReading> => ({
    for(caller) {
      const seen = agentView(files, caller)
      const library = createWorkflowLibrary(seen, environment, contributed)
      const skills = createProjectSkills(seen, environment)
      return {
        list: library.list,
        open: library.open,
        version: library.version,
        inspect: inspectTransfer,
        exportFile: createWorkflowExport(library),
        async skillState({ language = processLanguage(), ...input }) {
          return skills.status({ ...input, language })
        }
      }
    }
  })
