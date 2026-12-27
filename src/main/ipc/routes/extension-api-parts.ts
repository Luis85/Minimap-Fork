/**
 * Baut aus dem Zusammenbau, was die Routen der API v1 brauchen (erweiterungen/09): Tickets lesen und schreiben über
 * denselben Dienst wie die Fenster (`createBoardTickets`, workflow-board/67); Vorlagen aus Repository und lokalem Ordner
 * zusammengeführt; Git lesen mit `checkout.state` des Ports `Git` (architecture/132, 134).
 */
import { pathPlatformFor } from '../../../shared/path-containment'
import { mergeTemplates } from '../../../shared/workflow/templates'
import { createBoardTickets, localTemplates, readTemplateLists, type Board } from '../../workflow'
import type { RouteDependencies } from './all'
import type { ExtensionApiParts } from './extension-api'
import { extensionInstances } from './extension-api-settings'

type Parts = Pick<
  RouteDependencies,
  | 'registry'
  | 'files'
  | 'platform'
  | 'list'
  | 'board'
  | 'commands'
  | 'boardConfig'
  | 'extensionProfile'
  | 'appFiles'
  | 'log'
  | 'contributions'
  | 'userExtensions'
  | 'extensionHost'
> & { git: Pick<RouteDependencies['git'], 'checkout'> } & {
  nativeSessions?: Pick<RouteDependencies['nativeSessions'], 'overview' | 'list'>
} & { settings: Pick<RouteDependencies['settings'], 'extensions'> } & {
  board: Pick<Board, 'read' | 'state' | 'watch'>
}

export function extensionApiParts(parts: Parts): ExtensionApiParts {
  const { files, extensionProfile, registry } = parts
  const tickets = createBoardTickets({ ...parts, pathPlatform: pathPlatformFor(parts.platform.id) })
  return {
    registry,
    files,
    sessions: {
      environmentList: (environment) => parts.list.environmentList(environment),
      native: parts.nativeSessions,
      ownSessions: async () => (await parts.contributions?.ownSessions()) ?? new Set()
    },
    tickets: {
      read: async (environment) => (await tickets.read(environment)).snapshot.tickets,
      write: tickets.update
    },
    templates: async (environment) => {
      const lists = await readTemplateLists(files, environment, localTemplates(parts))
      return mergeTemplates(lists.repo, lists.local)
    },
    git: { state: (environment, checkout) => parts.git.checkout.state(environment, checkout) },
    commands: parts.commands,
    extensionProfile,
    settings: { instanceOf: extensionInstances(parts), extensionSettings: parts.settings.extensions },
    log: parts.log
  }
}
