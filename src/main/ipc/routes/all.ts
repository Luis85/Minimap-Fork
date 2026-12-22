/**
 * Alle Routen der App an einer Stelle. Je Bereich prüft `router.area` beim Übersetzen, dass jeder Eintrag einen
 * Handler hat; dass jeder Bereich hier aufgerufen wird, prüft der Test `coverage.test.ts`. Was der Zusammenbau den
 * Routen gibt, steht in `route-dependencies.ts`.
 */
import { pathPlatformFor } from '../../../shared/path-containment'
import type { AppRouter } from '../sender'
import type { Disposable } from '../../ports/disposable'
import type { Terminals } from '../../terminal'
import type { RouteDependencies } from './route-dependencies'
import { routeApp } from './app'
import { routeWorkflowAssistant } from './workflow-assistant'
import { routeInterviews } from './interviews'
import { routeIdeation } from './ideation'
import { routeAutopilot } from './autopilot'
import { routeClipboard } from './clipboard'
import { costRequestsOf } from './cost-requests-parts'
import { routeCosts } from './costs'
import { disposeAll } from '../../lifecycle'
import { mainPlugins } from '../plugins'
import { switchMainPlugins } from '../plugins/switch'
import { createSwitchOff } from '../plugins/switch-off'
import { routeEnvironments } from './environments'
import { routeExplorer } from './explorer'
import { routeGit } from './git'
import { worktreeHoldChecks } from './worktree-holds'
import { routeGitBarAreas } from './git-bar-routes'
import { routeNewSession, type NewSessionRouteDependencies } from './new-session'
import { gitWriterAuthorization } from './git-writer'
import { chatTerminal } from './handoff-terminal'
import { routeNative } from './native'
import { scheduledChecks } from './native-automation'
import { routePreview } from './preview'
import { routeProviderSection } from './provider-routes-parts'
import { routeRecent } from './recent'
import { routeWorkContextAreas } from './work-context-areas'
import { routeSearch } from './search'
import { routeSessions } from './sessions'
import { routeSettings } from './settings'
import { routeMcpEndpoint } from './mcp-endpoint'
import { routeAgentDoor } from './agent-door'
import { routeAgentAccess } from './agent-access'
import { routeClientTokens } from './client-tokens'
import { routeEnvironmentFile } from './environment-file'
import { routeMcpProject } from './mcp-project'
import { routeSetup } from './setup'
import { routeStudioAreas } from './studio-areas'
import { routeShell } from './shell'
import { routePersonas } from './personas'
import { routeResearchPool } from './research-pool'
import { routeTerminal } from './terminal'
import { routeWorkflow } from './workflow'
import { routeWorkflowRuns } from './workflow-runs'
import { routeWorkflows } from './workflows'
import { routeWorkflowImport } from './workflow-import'
import { setupPolicy } from './setup-policy'
import { routeEvents } from './events'
import { extensionEventsOf, routeExtensionEvents } from './extension-events'
import { routeExtensionApi } from './extension-api'
import { routeExtensionDevelopment } from './extension-development'
import { routePrompts } from './prompts'
import { routeCliCalls } from './cli-calls'
import { routeTemplateVariables } from './template-variables'
import type { PromptTextOf } from '../../../shared/prompts/text-of'
import { extensionApiParts } from './extension-api-parts'
import { routeUserExtensions } from './user-extensions'
import { routeExtensionHost } from './extension-host'

export type { RouteDependencies } from './route-dependencies'

/** Meldet alle Routen an. Der Abbau meldet sie wieder ab (architecture/64). */
export function routeAll(router: AppRouter, parts: RouteDependencies): Disposable {
  const { platform, claudeStatus, data, pty, terminals, sessions } = parts
  const { gitFiles, gitCli, files, watcher, registry, system, appData, appFiles, list, log, scopes } = parts
  const { scopeOf } = scopes
  const setupAllowed = setupPolicy(parts)
  const checkout = { nativeSessions: parts.nativeSessions }
  const newSessionParts: NewSessionRouteDependencies = {
    ...parts,
    holdBackground: list?.holdBackground,
    chatAllowed: setupAllowed,
    terminalAllowed: parts.policy?.terminal
  }
  const shellParts = {
    platform,
    terminals,
    registry,
    files,
    scopeOf,
    worktrees: parts.worktrees,
    direct: { ...parts, ...checkout },
    pathPlatform: pathPlatformFor(platform.id)
  }
  const jobs = scheduledChecks(parts)
  // Was Worktrees hält, mit einer laufenden Vorbereitung: für Git und die Erweiterung Worktrees (erweiterungen/08).
  const holds = worktreeHoldChecks({
    worktrees: parts.worktrees,
    files: gitFiles,
    platform: pathPlatformFor(platform.id),
    sessions: list,
    terminals,
    stop: sessions.stop
  })
  // Was die Kern-Erweiterungen aus dem Zusammenbau bekommen; fehlt eine, bleibt der Rest unberührt.
  const pluginParts = { ...parts, worktreeHeld: holds.held }
  // Der Katalog eigener Ereignisse der Erweiterungen: Senden und Nachlesen (erweiterungen/16).
  const extensionEvents = extensionEventsOf(parts, registry)
  // Vor dem Abschalten einer Kern-Erweiterung: Felder aller Fenster, dann ihre laufende Arbeit (erweiterungen/08).
  const switchOff = createSwitchOff({ ...parts, dialog: system.dialog })
  // Die Routen der Kern-Erweiterungen, je eine in ihrem Bereich (erweiterungen/03), mit dem Schalter der Liste (07).
  const plugins = switchMainPlugins(mainPlugins, router, pluginParts, log, {
    contributions: parts.contributions,
    settings: parts.settings
  })
  const lease: Terminals['withBackgroundLease'] = (id, work) => terminals.withBackgroundLease(id, work)
  // Die Wege bekommen nur die Texte aus dem einen Dienst der Prompttexte (cli-aufrufe/22).
  const promptText: PromptTextOf = (id) => parts.prompts.filled(id)
  const assistants = {
    provider: parts.assistantProvider,
    registry,
    files,
    dialog: system.dialog,
    scopeOf,
    lease,
    promptText
  }
  const runRoutes = routeWorkflowRuns(router, parts)
  return disposeAll(
    [
      plugins,
      routeApp(router, { ...parts, claude: claudeStatus, shell: system.shell, switchOff, plugins }),
      routeClipboard(router, system.clipboard, registry, log),
      routeCosts(router, costRequestsOf(parts), parts.registry),
      routeEnvironments(router, parts.opener, log),
      routeEvents(router, parts.liveEvents, parts.eventJournal, extensionEvents),
      routeExtensionEvents(router, extensionEvents),
      // Die API v1 der Erweiterungen, für Fenster und Erweiterungs-Host (erweiterungen/09).
      routeExtensionApi(router, extensionApiParts(parts)),
      routeUserExtensions(router, parts.userExtensions, registry, parts.extensionHost),
      routeExtensionDevelopment(router, parts.userExtensions, registry, system.dialog),
      // Die Prompttexte (cli-aufrufe/15); der Dienst entsteht im Zusammenbau, die Wege nehmen ihn von dort (17).
      routePrompts(router, parts.prompts, registry),
      routeCliCalls(router, parts.callOverrides, registry, {
        lookup: parts.programs,
        dialog: system.dialog,
        scopeOf
      }),
      // Die Beispielwerte im Katalog der Vorlagenvariablen (cli-aufrufe/38).
      routeTemplateVariables(router, gitCli, registry, pathPlatformFor(platform.id)),
      routeExtensionHost(router, parts.extensionHost),
      jobs,
      routeNative(
        router,
        parts.nativeSessions,
        registry,
        scopeOf,
        chatTerminal(newSessionParts, shellParts),
        jobs,
        parts.preview,
        parts.extensions,
        parts.agentAccess?.glance,
        promptText,
        // Erst beim Versand: Die Route meldet sich auch ohne Bestand der Arbeitsstände an.
        { prepare: (item, draft) => parts.workContexts.gate.prepare(item, draft) },
        { prepare: (item, draft) => parts.workContexts.sourceGate.prepare(item, draft) }
      ),
      ...routeProviderSection(router, parts, registry, scopeOf, system.dialog, list?.invalidateSessionMetadata),
      routeNewSession(router, { ...newSessionParts, checkout }),
      routeExplorer(router, {
        host: platform.id,
        files,
        watcher,
        registry,
        system,
        menus: parts.menus,
        claudeReady: parts.claudeReady.ready,
        scopeOf,
        explorers: parts.explorers,
        log
      }),
      routeGit(router, gitFiles, gitCli, registry, scopeOf, parts.branches, parts.checkouts, {
        appData,
        worktrees: parts.worktrees,
        platform: pathPlatformFor(platform.id),
        shell: system.shell,
        sessions: list,
        terminals,
        stop: sessions.stop,
        holds,
        approvals: parts.setupApprovals,
        setupAllowed,
        previews: parts.previews
      }),
      ...routeGitBarAreas(router, {
        authorize: gitWriterAuthorization(parts.nativeSessions, system.dialog, gitCli),
        gitCli,
        gitFiles,
        pty,
        platform,
        claudeCalls: parts.claudeCalls,
        pathPlatform: pathPlatformFor(platform.id),
        registry,
        scopeOf,
        checkouts: parts.checkouts,
        sessions: list,
        promptText
      }),
      routePreview(router, {
        imageNetwork: parts.imageNetwork,
        settings: parts.settings,
        appData,
        host: platform.id,
        files,
        registry,
        system,
        scopeOf,
        previews: parts.previews,
        log
      }),
      routeWorkflowAssistant(router, assistants),
      routeInterviews(router, assistants, appData),
      routeIdeation(router, assistants),
      routePersonas(router, files, registry, appData),
      routeResearchPool(router, appData, registry),
      routeSearch(router, files, registry, scopeOf, log, parts.searches, parts.texts),
      runRoutes,
      routeWorkflows(router, files, registry),
      routeWorkflowImport(router, parts),
      routeWorkflow(router, {
        returnSources: {
          git: gitCli,
          trees: parts.worktrees,
          sessions: (root) => list.environmentSessions(root),
          // Die Inbox ist eine Erweiterung: Ihre Gespräche kommen aus dem Behälter, abgeschaltet keine (erweiterungen/18).
          inbox: { current: (root) => parts.contributions?.reviewInbox()?.current(root) }
        },
        reviewBusy: runRoutes.reviewBusy,
        automaticReview: parts.automaticReview,
        // Bei jeder Frage neu gelesen: Ohne Inbox gilt der Ordner des Fensters, wie ohne Koordinator.
        get inboxCoordinator() {
          return parts.contributions?.reviewInbox()
        },
        files,
        board: parts.board,
        images: parts.images,
        appData,
        appFiles,
        registry,
        shell: system.shell,
        previews: parts.previews,
        scopeOf,
        pathPlatform: pathPlatformFor(platform.id),
        log
      }),
      routeSetup(router, {
        files,
        settings: parts.settings,
        appFiles,
        registry,
        log,
        setupAllowed: parts.policy?.setup,
        prompts: parts.prompts
      }),
      routeSettings(router, parts.settings),
      routeMcpEndpoint(router, parts.mcpEndpoint),
      routeAgentAccess(router, parts.agentAccess, registry),
      routeClientTokens(router, parts.clientTokens, registry, parts.platform.id),
      routeAgentDoor(router, parts.agentDoor),
      routeMcpProject(router, { files, registry, port: () => parts.settings.get('mcpEndpointPort') }),
      routeEnvironmentFile(router, { environmentFile: parts.environmentFile, registry }),
      routeRecent(router, appData, files, registry, log),
      ...routeWorkContextAreas(router, parts),
      routeAutopilot(router, parts.autopilot, registry),
      routeTerminal(router, {
        data,
        sessions: list,
        registry,
        terminals,
        scopes,
        log,
        pty,
        terminalAllowed: parts.policy?.attach
      }),
      routeShell(router, shellParts),
      routeSessions(router, {
        ...sessions,
        checkout,
        resume: { ...sessions?.resume, terminalAllowed: parts.policy?.terminal, holdBackground: list?.holdBackground },
        quit: parts.quit,
        list,
        registry,
        terminals,
        menus: parts.menus,
        scopes,
        log
      }),
      ...routeStudioAreas(router, {
        ...parts,
        sessions: list,
        platform: pathPlatformFor(platform.id),
        scopeOf,
        dialog: system.dialog
      })
    ],
    log
  )
}
