/**
 * Der Dienst hinter dem Port „Die Workflows eines Projekts schreiben“ (`ports/workflow-writing.ts`, workflow-board/85), je
 * Umgebung. Er hält nichts: Geschrieben wird mit den Dateien des Aufrufers, in der Warteschlange des Projekts, die der
 * Zusammenbau auch Skills und Einrichtung gibt.
 */
import type { AbsolutePath } from '../../shared/brands'
import { processLanguage } from '../../shared/i18n/current'
import type { Serially } from '../../shared/util/serially'
import { agentView } from '../ports/data-folder'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { SharedService } from '../ports/environment-services'
import type { SkillCommand, WorkflowWriting } from '../ports/workflow-writing'
import { createWorkflowLibrary } from './library'
import { createWorkflowImport } from './packages'
import { createProjectSkills } from './skills'

export interface WorkflowWritingParts {
  files: EnvironmentFiles
  /** Eine Warteschlange je Projekt, unter dem Pfad seiner Umgebung. */
  projectWrites: Serially
  /** Gibt es dieses Agentenprofil im Projekt? */
  hasAgent(files: EnvironmentFiles, environment: AbsolutePath, id: string): Promise<boolean>
}

/** Ohne Angabe schreibt es in der Sprache der App (S10). */
const inLanguage = ({ language = processLanguage(), ...command }: SkillCommand) => ({ ...command, language })

export const createWorkflowWritings =
  ({ files, projectWrites, hasAgent }: WorkflowWritingParts) =>
  (environment: AbsolutePath): SharedService<WorkflowWriting> => ({
    for(caller) {
      const seen = agentView(files, caller)
      const library = createWorkflowLibrary(seen, environment)
      const importDraft = createWorkflowImport(seen, environment, (id) => hasAgent(seen, environment, id))
      const skills = createProjectSkills(seen, environment)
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
        ),
        skillWrite: inTurn((input) => skills.write(inLanguage(input))),
        skillRename: inTurn((input) => skills.rename(inLanguage(input))),
        skillRemove: inTurn(skills.remove)
      }
    }
  })
