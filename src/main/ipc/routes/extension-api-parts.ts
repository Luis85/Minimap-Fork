/**
 * Baut aus dem Zusammenbau, was die Routen der API v1 brauchen (erweiterungen/09): Tickets lesen wie die Karten
 * (`board.read`), schreiben über `writeTicket` (`updateTicket`, mit dem Worktree der geltenden Fassung), danach den
 * Stand den Fenstern der Umgebung melden; Vorlagen aus Repository und lokalem Ordner zusammengeführt; Git lesen mit
 * `readCheckoutState` (architecture/132).
 */
import type { AbsolutePath } from '../../../shared/brands'
import { processLanguage } from '../../../shared/i18n/current'
import { mergeTemplates } from '../../../shared/workflow/templates'
import { readCheckoutState } from '../../git'
import { localTemplates, readTemplateLists, updateTicket, workflowConfigOf, type Board } from '../../workflow'
import type { RouteDependencies } from './all'
import type { ExtensionApiParts } from './extension-api'

type Parts = Pick<
  RouteDependencies,
  | 'registry'
  | 'files'
  | 'list'
  | 'board'
  | 'commands'
  | 'appData'
  | 'appFiles'
  | 'log'
  | 'contributions'
  | 'gitCli'
  | 'gitFiles'
> & { nativeSessions?: Pick<RouteDependencies['nativeSessions'], 'overview' | 'list'> } & {
  board: Pick<Board, 'read' | 'state' | 'watch'>
}

export function extensionApiParts(parts: Parts): ExtensionApiParts {
  const { board, files, appData, registry } = parts
  const config = (environment: AbsolutePath) => workflowConfigOf({ appData, files }, environment)
  return {
    registry,
    files,
    sessions: {
      environmentList: (environment) => parts.list.environmentList(environment),
      native: parts.nativeSessions,
      ownSessions: async () => (await parts.contributions?.ownSessions()) ?? new Set()
    },
    tickets: {
      read: async (environment) => (await board.read(environment, (await config(environment)).root)).tickets,
      async write(environment, path, hash, change) {
        const write = {
          state: board.state,
          files,
          environmentPath: environment,
          config: await config(environment),
          language: processLanguage()
        }
        const result = await updateTicket(write, path, hash, change)
        for (const open of registry.environmentPages())
          if (open.environment.path === environment) board.watch.refreshWorkflow(open.page)
        return result
      }
    },
    templates: async (environment) => {
      const lists = await readTemplateLists(files, environment, localTemplates(parts))
      return mergeTemplates(lists.repo, lists.local)
    },
    git: {
      state: (environment, checkout) =>
        readCheckoutState(environment, checkout, { cli: parts.gitCli, files: parts.gitFiles })
    },
    commands: parts.commands,
    appData,
    log: parts.log
  }
}
