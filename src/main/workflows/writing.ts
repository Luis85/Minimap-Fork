/**
 * Der Dienst hinter dem Port „Die Workflows eines Projekts schreiben“ (`ports/workflow-writing.ts`, workflow-board/85), je
 * Umgebung. Er hält nichts: Geschrieben wird mit den Dateien des Aufrufers, in der Warteschlange des Projekts, die der
 * Zusammenbau auch Skills und Einrichtung gibt.
 */
import type { AbsolutePath } from '../../shared/brands'
import type { Serially } from '../../shared/util/serially'
import { agentView } from '../ports/data-folder'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { SharedService } from '../ports/environment-services'
import type { WorkflowWriting } from '../ports/workflow-writing'
import { createWorkflowLibrary } from './library'
import { createWorkflowImport } from './packages'

export interface WorkflowWritingParts {
  files: EnvironmentFiles
  /** Eine Warteschlange je Projekt, unter dem Pfad seiner Umgebung. */
  projectWrites: Serially
  /** Gibt es dieses Agentenprofil im Projekt? */
  hasAgent(files: EnvironmentFiles, environment: AbsolutePath, id: string): Promise<boolean>
}

export const createWorkflowWritings =
  ({ files, projectWrites, hasAgent }: WorkflowWritingParts) =>
  (environment: AbsolutePath): SharedService<WorkflowWriting> => ({
    for(caller) {
      const seen = agentView(files, caller)
      const library = createWorkflowLibrary(seen, environment)
      const importDraft = createWorkflowImport(seen, environment, (id) => hasAgent(seen, environment, id))
      const inTurn =
        <Input, Answer>(change: (input: Input) => Promise<Answer>) =>
        (input: Input): Promise<Answer> =>
          projectWrites(environment, () => change(input))
      return {
        // Nicht unmittelbar: `create` nimmt daneben Angaben aus einem Import, die kein Aufrufer nennt.
        create: inTurn((input) => library.create(input)),
        save: inTurn(library.save),
        copy: inTurn((input) => library.copy(input)),
        rename: inTurn(library.rename),
        archive: inTurn(library.archive),
        remove: inTurn(library.remove),
        publish: inTurn(library.publish),
        restore: inTurn(library.restore),
        importDraft: inTurn(({ personal, ...input }) =>
          importDraft({ ...input, activateFor: personal ? environment : '' })
        )
      }
    }
  })
