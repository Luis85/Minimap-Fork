/**
 * Der Dienst hinter dem Port „Das Board einrichten“ (`ports/board-settings.ts`, workflow-board/81), je Umgebung. Er hält
 * nichts; geschrieben wird über die Dateien, wie der Aufrufer sie sieht, in der Warteschlange des Boards. Danach erfährt
 * es jeder, der Konfiguration oder Vorlagen folgt.
 */
import { isOwner } from '../../shared/agent-api/caller'
import type { AbsolutePath } from '../../shared/brands'
import { processLanguage } from '../../shared/i18n/current'
import { normalizeConfig } from '../../shared/workflow/config'
import type { RootProblem, WorkflowConfig } from '../../shared/workflow/model'
import { LOCAL_TEMPLATES_FOLDER, REPO_TEMPLATES_PATH, type TemplateFileOrigin } from '../../shared/workflow/templates'
import type { BoardSettings } from '../ports/board-settings'
import { agentView } from '../ports/data-folder'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { ServiceViewer, SharedService } from '../ports/environment-services'
import { queueKey, type Board } from './board'
import { seedSet, templateStore } from './board-lookup'
import { knownFolder, type BoardTicketsParts } from './board-tickets'
import { workflowDefaults } from './config-store'
import { checkReference } from './entries'
import { folderSeenBy, localTemplatesFolder, workflowConfigOf, type ConfigParts, type RevisedConfig } from './follow'
import { resolveRoot } from './read'
import { saveConfigState, storeConfigState } from './save-config'
import { deleteTemplate, seedBuiltinTemplates, writeTemplate } from './templates'

export type BoardSettingsParts = ConfigParts &
  Pick<BoardTicketsParts, 'registry' | 'pathPlatform'> &
  Parameters<typeof localTemplatesFolder>[0] & {
    board: {
      state: Pick<Board['state'], 'serially' | 'reviewHistory'>
      watch: Pick<Board['watch'], 'configChanged' | 'templatesChanged'>
    }
  }

/**
 * Was am Ordner der Tickets nicht geht, wenn man ihn speichern will. Ein unbrauchbarer Pfad fällt beim
 * Prüfen auf die Vorgabe zurück; das hier meldet ihn. Ein Ordner, den es noch nicht gibt, ist erlaubt:
 * „Neues Feature“ legt ihn an. Nur nicht hinter einem Verweis nach draußen.
 */
async function rootProblem(
  files: EnvironmentFiles,
  environment: AbsolutePath,
  root: string
): Promise<RootProblem | undefined> {
  const resolved = await resolveRoot(files, environment, root)
  if (!('problem' in resolved)) return undefined
  if (resolved.problem !== 'missing') return resolved.problem
  return (await checkReference(files, environment, root)) === undefined ? 'outside' : undefined
}

/** Ergibt den Dienst je Umgebung. */
export const createBoardSettings =
  (parts: BoardSettingsParts) =>
  (named: AbsolutePath): SharedService<BoardSettings> => ({
    for(viewer: ServiceViewer) {
      const { board } = parts
      const files = agentView(parts.files, viewer)
      const seen = { ...parts, files, templateFiles: parts.files }
      const environment = () => knownFolder(parts, named)
      const saved = ({ source, revision }: RevisedConfig) => ({ kind: 'saved' as const, source, revision })
      /** Sieht dieser Aufrufer den eingestellten Ordner? Nicht, wenn der Besitzer ihn in Minimaps Datenordner gelegt hat. */
      const sees = async (environment: AbsolutePath, folder: string) =>
        (await folderSeenBy(parts.files, viewer, environment, folder)) === folder
      /** Wer einen eingestellten Ordner nicht sieht, las `''` und schickt es zurück: Der Ordner bleibt dann, wie er ist. */
      async function kept(environment: AbsolutePath, input: WorkflowConfig): Promise<Partial<WorkflowConfig>> {
        if (isOwner(viewer) || (input.root !== '' && input.worktreeLocation !== '')) return {}
        const { root, worktreeLocation } = await workflowConfigOf(seen, environment)
        const hidden = async (given: string, stored: string) => given === '' && !(await sees(environment, stored))
        return {
          ...((await hidden(input.root, root)) && { root }),
          ...((await hidden(input.worktreeLocation, worktreeLocation)) && { worktreeLocation })
        }
      }
      /** Schreibt eine Vorlage nach der anderen und meldet, was `changed` als geschrieben erkennt. */
      function writing<Result>(
        origin: TemplateFileOrigin,
        run: (store: ReturnType<typeof templateStore>, folder: AbsolutePath) => Promise<Result>,
        changed: (result: Result) => boolean
      ): Promise<Result> {
        const folder = environment()
        const key =
          origin === 'repo'
            ? queueKey(folder, REPO_TEMPLATES_PATH)
            : queueKey(parts.appFiles.file(), LOCAL_TEMPLATES_FOLDER)
        return board.state.serially(key, async () => {
          const result = await run(templateStore(parts, origin, folder), folder)
          if (changed(result)) board.watch.templatesChanged(origin, folder)
          return result
        })
      }

      return {
        setReviewHistory: (enabled) =>
          board.state.reviewHistory?.set(environment(), enabled) ?? { reason: 'unavailable' },
        async saveConfig(input, revision) {
          const folder = environment()
          const unseen = await kept(folder, input)
          const problem = 'root' in unseen ? undefined : await rootProblem(files, folder, input.root)
          if (problem) return { kind: 'invalid', problem }
          const wanted = normalizeConfig({ ...input, ...unseen }, workflowDefaults(processLanguage()))
          const result = await saveConfigState(seen, folder, wanted, revision)
          if (result.kind === 'saved') return saved(result.state)
          return result.kind === 'changed' ? { kind: 'changed' } : result
        },
        async storeConfigInRepo() {
          const folder = environment()
          const result = await storeConfigState(seen, folder, (named) => sees(folder, named))
          return result.kind === 'saved' ? saved(result.state) : result
        },
        saveTemplate: (origin, id, template, revision) =>
          writing(
            origin,
            (store) => writeTemplate(files, store, id, template, revision),
            ({ kind }) => kind === 'saved'
          ),
        deleteTemplate: (origin, id, revision) =>
          writing(
            origin,
            (store) => deleteTemplate(files, store, id, revision),
            ({ kind }) => kind === 'deleted'
          ),
        seedTemplates: (origin) =>
          writing(
            origin,
            async (store, folder) => seedBuiltinTemplates(files, store, await seedSet(seen, folder)),
            (entries) => entries.some(({ action }) => action === 'create')
          )
      }
    }
  })
