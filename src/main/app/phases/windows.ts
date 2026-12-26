/**
 * Phase 3 des Zusammenbaus: die Fenster mit ihrem Verzeichnis, die Agenten-API dahinter und das Öffnen von Ordnern
 * mit den Sandbox-Projekten. Ohne Fenster (`headless`) steht hier das leere Verzeichnis des Autopilots.
 */
import { historyInEnvironment, lookupSession } from '../../sessions'
import { createImageResources } from '../../page/image-resources'
import { pathPlatformFor } from '../../../shared/path-containment'
import { disposeAll } from '../../lifecycle'
import { worksInFolder } from '../../quit'
import { workflowConfigOf } from '../../workflow'
import type { WindowConnection } from '../../ports/connection'
import { composeAgentApiWiring } from '../agent-api-wiring'
import { composeEnvironmentServices } from '../environment-service-parts'
import { closeNativeWindow } from '../native-lifecycle'
import { composeSandboxes } from '../sandbox-wiring'
import { closeBehavior } from '../window-lifecycle'
import type { Base, Start } from './base'
import type { ProviderPhase } from './providers'

export function composeWindowPhase({ parts, shell, headless, serve, late }: Start, base: Base, core: ProviderPhase) {
  const { platform, files } = parts
  const { appFiles, log, own, broadcast, profile, settings, language, prompts, programs, dialog } = base
  const { leave, quit, scopeOf, events, terminals, agentProvider, providers } = core
  const mayCloseShells = (page: WindowConnection, closing = false) =>
    closeNativeWindow(
      page,
      late.get('windows').registry,
      late.get('nativeSessions'),
      terminals,
      quit,
      dialog,
      scopeOf,
      (root) => late.get('historyGuard').closing(page, root, closing)
    )
  // Die Dienste je Umgebung (agenten-zugriff/54); sie enden mit ihr, spätestens mit der App.
  const services = own(
    composeEnvironmentServices(
      {
        board: {
          ...{ board: core.board, boardConfig: core.boardConfig, files },
          registry: { environmentPages: () => late.get('windows').registry.environmentPages() },
          pathPlatform: pathPlatformFor(platform.id)
        },
        requirementsImport: {
          ...{ board: core.board, boardConfig: core.boardConfig, files, appFiles, log },
          markdownSource: parts.workflowPorts.markdownSource,
          importPlanner: parts.workflowPorts.importPlanner,
          registry: { environmentPages: () => late.get('windows').registry.environmentPages() },
          pathPlatform: pathPlatformFor(platform.id)
        }
      },
      {
        openEnvironments: () => late.get('opener').openEnvironments(),
        // Eine Erweiterung ruft erst mit agenten-zugriff/48; bis dahin gilt keine als an.
        extensionOn: () => false,
        pathPlatform: pathPlatformFor(platform.id),
        log
      }
    )
  )
  const windows = parts.windows(
    {
      // Der Rahmen der Fenster hängt vom System ab (app-rahmen/28).
      host: platform.id,
      appFiles,
      bounds: profile.windows.bounds,
      language,
      dialog,
      scopeOf,
      leave,
      mayCloseShells: (page) => mayCloseShells(page, true),
      onEnvironmentOpen: (root) => {
        const opened = core.sources.opened(root, core.environmentOpened(root))
        // Beim Schließen steht das Fenster schon nicht mehr in der Liste der offenen Umgebungen.
        return disposeAll([opened, { dispose: () => services.environmentClosed() }], log)
      },
      events,
      log,
      workAreas: () => shell.workAreas(),
      quitting: () => late.get('quitting').isQuitting(),
      // Mit Tray verbirgt Schließen das Fenster (ADR 0025, app-rahmen/79), ohne schließt es (Ticket 81).
      ...closeBehavior(core.tray, settings)
    },
    !!headless
  )
  late.bind({ windows })
  const { registry } = windows
  const images = createImageResources({
    ...{ files, registry, scopeOf },
    rootsOf: (path) => late.get('git').worktrees.rootsOf(path)
  })
  // Die Agenten-API (agenten-zugriff/08): Register der Zugriffe (17), Client-Tokens (15), Tor und Server `minimap` (14).
  // Dahinter die lokale Tür der CLI (16); `agentApi.clientTokens` nimmt die Route der Client-Tokens (15b).
  const clientTokenFile = parts.clientTokenFile(appFiles)
  // Ohne Fenster keine Tür: Der Autopilot teilt das Profil mit der App und überschriebe ihre Datei.
  const door = headless
    ? undefined
    : { host: parts.agentDoorHost(appFiles, platform.id, !shell.canShowWindows()), userData: appFiles.file() }
  const agentApi = composeAgentApiWiring(
    { events, settings, files, registry, own, platform: platform.id, operations: core.contributions.operations },
    {
      endpoint: base.mcpEndpoint,
      sessionReaders: {
        list: (root) => late.get('sessions').environmentList(root),
        onList: (root, notify) => late.get('sessions').onList(root, notify),
        overviews: () => late.get('sessions').sessionOverviews(),
        native: () => late.get('nativeSessions'),
        files,
        commands: {
          start: (...args) => late.get('sessionCommands').start(...args),
          edit: (...args) => late.get('sessionCommands').edit(...args)
        },
        register: core.sessionRegister,
        lookup: (root, id) =>
          lookupSession(core.sessionRegister, late.get('nativeSessions').overview, late.get('sessions'), root, id),
        hidden: () => late.get('sessions').hiddenSessionIds(),
        async refresh(root) {
          late.get('nativeSessions').overview.list(root)
          await late.get('sessions').environmentSessions(root)
        },
        async history(root, id, kind) {
          const list = late.get('sessions')
          const native = late.get('nativeSessions')
          if (kind === 'native' && 'reason' in native.find(root, id)) return []
          const result = await historyInEnvironment(
            {
              native: kind === 'native' ? native : undefined,
              cwdInEnvironment: list.cwdInEnvironment,
              historyOf: list.sessionHistory
            },
            root,
            id
          )
          return 'value' in result ? result.value : []
        }
      },
      sessionTokens: base.sessionTokens,
      clientTokenFile,
      // Der Autopilot teilt das Profil mit der App; das Journal der Erteilungen schreibt und prüft nur sie.
      grantJournalFile: headless ? undefined : parts.grantJournalFile(appFiles),
      canonicalPath: (path) => parts.canonicalPath(path),
      views: windows.views,
      steering: windows.steering,
      shownFiles: windows.shownFiles,
      core: {
        appVersion: () => appFiles.info().version,
        windowOpen: () => windows.hasOpenWindow(),
        openEnvironments: () => late.get('opener').openEnvironments()
      },
      capture: parts.windowCapture,
      ecsModel: core.contributions.ecsModel,
      services,
      boardRoot: async (environment) =>
        (await workflowConfigOf({ boardConfig: core.boardConfig, files }, environment)).root,
      log,
      door,
      ...(serve && {
        doorChanged: (state) => serve.doorChanged(state),
        stop: (gone) => serve.stopAsked(gone),
        openWithoutWindow: (path, stillWanted) => late.get('opener').openWithoutWindow(path, stillWanted)
      })
    }
  )
  late.bind({ agentApi })
  parts.exposeClientTokens?.(agentApi.clientTokens)
  // Die Sandbox-Projekte (ADR 0048) und das Öffnen von Ordnern: Jedes fragt das andere.
  const { sandboxes, opener } = composeSandboxes(
    parts,
    {
      ...{ appFiles, policy: core.policy, prompts, log, dialog, windows, leave, scopeOf, broadcast },
      ...{ mayCloseShells, own },
      recents: profile.recents.environments,
      unseen: {
        // Ihre Sessions zählen für den Kern: Er fragt ihren Status ab jetzt, nicht erst beim Beenden.
        openedWithoutWindow: () => late.get('sessions').watchStatus(),
        closedWithoutWindow: () => services.environmentClosed(),
        worksIn: (folder) =>
          worksInFolder(
            {
              ...{ terminals, log, contributions: core.contributions, claudeOn: core.preferences.active },
              ...{ sessions: late.get('sessions'), nativeSessions: late.get('nativeSessions') },
              pathPlatform: pathPlatformFor(platform.id)
            },
            folder
          )
      },
      restarting: () => late.get('hosted').restarting(),
      quitting: () => late.get('quitting').isQuitting()
    },
    () => ({
      ...{ terminals, registry, agentProvider, providers, previousWriter: core.previousWriter, locks: base.locks },
      nativeSessions: late.get('nativeSessions'),
      costBook: late.get('costs').book,
      claudeChosen: () => programs.chosen('claude') !== undefined,
      stop: late.get('actions').stop
    })
  )
  late.bind({ opener })
  const diagnostics = parts.diagnostics(appFiles, log)
  // Vor `ready`; die Berichte bleiben auf dem Rechner (reliability/11).
  if (!headless) diagnostics.startCrashReports()
  return { windows, registry, services, images, agentApi, sandboxes, opener, diagnostics }
}

export type WindowPhase = ReturnType<typeof composeWindowPhase>
