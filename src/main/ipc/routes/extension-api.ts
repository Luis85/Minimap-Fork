/**
 * Die Routen der API v1 für Erweiterungen (erweiterungen/09, Q21, Vertrag `src/shared/contract/extension-api.ts`):
 * für Fenster (Renderer-Teile) und den Erweiterungs-Host (Haupt-Teile) dieselben Handler. Jede Anfrage nennt ihre
 * Umgebung; eine, die kein Fenster zeigt, ist `not-open`. Die Gurte (Q6) prüft `updateRefusal` vor dem Port am Text
 * des Eintrags und `blockedTarget` am Ziel nach Links; sie sind kein Sicherheitsrand. Was Tickets und Vorlagen lesen und
 * schreiben und wie Git gelesen wird, baut `extensionApiParts` (`./extension-api-parts.ts`), damit diese Datei nur Ports
 * und Funktionen kennt.
 */
import { join, relative, sep } from 'node:path'
import type { AbsolutePath, EntryPath } from '../../../shared/brands'
import { extensionApi } from '../../../shared/contract/extension-api'
import { allowedCommand, blockedWrite, updateRefusal } from '../../../shared/extension-api/guards'
import type { BoardTicketChange, Ticket, TicketWriteResult } from '../../../shared/workflow/model'
import type { SessionTemplate } from '../../../shared/workflow/templates'
import { publish } from '../../page/publish'
import { agentView, type PathCaller } from '../../ports/data-folder'
import type { ExtensionProfile } from '../../ports/extension-profile'
import type { Connection, WindowConnection } from '../../ports/connection'
import type { Disposable } from '../../ports/disposable'
import type { EnvironmentFiles } from '../../ports/environment-files'
import type { Logger } from '../../ports/logger'
import type { AppCommands } from '../../ports/menu-host'
import type { WindowRegistry } from '../../ports/window-registry'
import type { GitCheckout } from '../../ports/git'
import type { AppRouter } from '../sender'
import { extensionSessions, type ExtensionSessionSources } from './extension-api-sessions'
import { extensionStore } from './extension-api-store'

/** Was die Routen der API brauchen; `extensionApiParts` baut Tickets und Vorlagen aus dem Board. */
export interface ExtensionApiParts {
  registry: Pick<WindowRegistry, 'environmentOf' | 'focusedPage' | 'environmentPages'>
  files: EnvironmentFiles
  /** CLI- und native Sessions der Umgebung, ohne die der Erweiterungen (`./extension-api-sessions.ts`). */
  sessions: ExtensionSessionSources
  tickets: {
    /** Die Tickets des Boards, wie die Karten sie zeigen. */
    read(environment: AbsolutePath): Promise<readonly Ticket[]>
    /** Ändert ein Ticket über `writeTicket` (`updateTicket` im Board). */
    write(
      environment: AbsolutePath,
      path: EntryPath,
      hash: string,
      change: BoardTicketChange
    ): Promise<TicketWriteResult>
  }
  /** Die Session-Vorlagen der Umgebung, Repository und lokal zusammengeführt. */
  templates(environment: AbsolutePath): Promise<readonly SessionTemplate[]>
  /**
   * Git nur lesen (architecture/132): der Stand einer Arbeitskopie, ohne `checkout` der Umgebung selbst; die Gruppe
   * `checkout` des Ports `Git` (architecture/134).
   */
  git: Pick<GitCheckout, 'state'>
  commands: Pick<AppCommands, 'run'>
  extensionProfile: ExtensionProfile
  log: Logger
}

const notOpen = { reason: 'not-open' } as const

/**
 * Wer fragt (agenten-zugriff/65): das Fenster mit dem Fenster-Teil einer vertrauten Erweiterung und Minimaps eigene
 * Kern-Erweiterungen sind der Besitzer, der Haupt-Teil einer Nutzer-Erweiterung nicht (E86).
 */
const isTrusted = (sender: Connection): boolean => sender.kind === 'window' || sender.core === true
const MAIN_PART: PathCaller = { kind: 'extension' }

/**
 * Zeigt `entry` nach dem Auflösen der Links auf etwas, das die Gurte sperren (Q6)? Etwa `docs/cfg/settings.json`,
 * wenn `docs/cfg` ein Link auf `.claude/` ist. Geprüft wird das Ziel, in das der Port schreiben würde, relativ
 * zur Umgebung: bei einer vorhandenen Datei ihr aufgelöstes Ziel, bei einer neuen der aufgelöste Ordner mit ihrem
 * Namen. Was der Port ohnehin abweist (draußen, Ordner fehlt, Link ins Leere), zählt hier nicht. Zwischen Prüfen
 * und Schreiben kann ein Link entstehen; die Gurte sind kein Sicherheitsrand.
 */
async function blockedTarget(files: EnvironmentFiles, environment: AbsolutePath, entry: EntryPath) {
  const found = await files.resolve(environment, entry)
  const target = found.kind === 'entry' ? found.target : found.kind === 'absent' ? found.path : undefined
  return target !== undefined && blockedWrite(relative(environment, target).split(sep).join('/'))
}

export function routeExtensionApi(router: AppRouter, parts: ExtensionApiParts): Disposable {
  const { registry, files, log } = parts
  /** Die Dateien, wie der Absender sie sieht. */
  const filesFor = (sender: Connection) => (isTrusted(sender) ? files : agentView(files, MAIN_PART))
  const storeFor = (sender: Connection) => extensionStore({ ...parts, files: filesFor(sender) })
  /** Liegt der Eintrag für den Absender in Minimaps Datenordner? Ohne Eintrag die Umgebung selbst. */
  const isClosed = async (sender: Connection, environment: AbsolutePath, entry = '') =>
    !isTrusted(sender) && (await files.dataFolder?.closed(join(environment, entry), MAIN_PART)) === true
  /** Das Fenster der Umgebung, wenn eines sie zeigt. */
  const pageOf = (environment: AbsolutePath): WindowConnection | undefined =>
    registry.environmentPages().find((open) => open.environment.path === environment)?.page
  /** Das Fenster des Absenders oder, für den Host, das mit dem Fokus. */
  const windowFor = (sender: Connection): WindowConnection | null =>
    sender.kind === 'window' ? (sender as WindowConnection) : registry.focusedPage()

  return router.area(extensionApi, {
    active: (_input, sender) => {
      const window = windowFor(sender)
      const environment = window && registry.environmentOf(window)
      return environment ? { environment: environment.path } : { reason: 'none' }
    },
    readFile: async ({ environment, entry }, sender) =>
      pageOf(environment) ? filesFor(sender).readText(environment, entry) : notOpen,
    updateFile: async ({ environment, entry, text, expect }, sender) => {
      const refused = updateRefusal(entry, expect)
      if (refused) return { reason: refused }
      if (!pageOf(environment)) return notOpen
      const seen = filesFor(sender)
      if (await blockedTarget(seen, environment, entry)) return { reason: 'blocked' }
      const options = expect === 'absent' ? { expect, create: true } : { expect }
      const result = await seen.update(environment, entry, () => text, options)
      return 'reason' in result ? result : { version: result.version }
    },
    sessions: async ({ environment }) =>
      pageOf(environment) ? { sessions: await extensionSessions(parts.sessions, environment) } : notOpen,
    startSession: async ({ environment, template: id }) => {
      const page = pageOf(environment)
      if (!page) return notOpen
      const template = (await parts.templates(environment)).find((candidate) => candidate.id === id)
      if (!template) return { reason: 'unknown-template' }
      publish(page, extensionApi.startAsked, { template })
      return { asked: true }
    },
    tickets: async ({ environment }, sender) => {
      if (!pageOf(environment)) return notOpen
      const tickets = await parts.tickets.read(environment)
      const hidden = await Promise.all(tickets.map(({ path }) => isClosed(sender, environment, path)))
      return { tickets: tickets.filter((_ticket, index) => !hidden[index]) }
    },
    writeTicket: async ({ environment, path, hash, change }, sender) => {
      if (!pageOf(environment)) return notOpen
      if (await isClosed(sender, environment, path)) return { kind: 'refused', reason: 'outside' }
      return parts.tickets.write(environment, path, hash, change)
    },
    gitState: async ({ environment, checkout }, sender) => {
      if (!pageOf(environment) || (await isClosed(sender, environment))) return { reason: 'unknown-environment' }
      const read = await parts.git.state(environment, checkout)
      return 'reason' in read ? read : read.value
    },
    runCommand: ({ id }, sender) => {
      if (!allowedCommand(id)) return { reason: 'not-allowed' }
      const window = windowFor(sender)
      if (!window) return { reason: 'no-window' }
      parts.commands.run(window, id)
      return { ran: true }
    },
    settings: ({ extension, environment }, sender) =>
      storeFor(sender).settings(extension, environment && pageOf(environment) && environment),
    setSetting: async (input, sender) => {
      const store = storeFor(sender)
      if (input.scope === 'app') return store.setAppSetting(input.extension, input.key, input.value)
      if (!pageOf(input.environment)) return notOpen
      return store.setFolderSetting(input.environment, input.extension, input.key, input.value)
    },
    loadData: ({ extension }, sender) => storeFor(sender).loadData(extension),
    saveData: ({ extension, data }, sender) => storeFor(sender).saveData(extension, data),
    log: ({ extension, level, text }) => {
      const operation = `Erweiterung ${extension}`
      if (level === 'error') log.error(operation, text)
      else log[level](operation, { text })
    }
  })
}
