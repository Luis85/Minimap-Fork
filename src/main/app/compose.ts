import { profileRoutes } from './route-resources'
/**
 * Zusammenbau der App: Aus den Bausteinen von außen (Plattform, Dateien, Wächter,
 * CLI, PTY, App-Daten, Fenster, Menüs, Aufzeichnung) und der Hülle (`ports/app-shell.ts`) entsteht
 * der Hauptprozess. `compose` importiert keinen Adapter (architecture/92): Die echten
 * Bausteine baut `app/host-parts.ts`; `main/index.ts` nimmt sie, der E2E-Einstieg
 * ersetzt einzelne davon, der Unit-Test alle. Kein anderes Modul holt sich ein
 * fertiges Plattform-Objekt.
 *
 * Was der Zusammenbau anmeldet, gibt er beim Abbau wieder frei (architecture/64):
 * Routen, Ereignisse der Hülle, Rechte und die eigenen Zuhörer, dazu die
 * Zuhörer des Menüs, die Zeitgeber der Sessions und den PTY-Helfer (architecture/81).
 * Alles steht in einer Liste (`lifecycle.ts`, architecture/89); das Beenden der App
 * leitet seine Schritte daraus ab und endet mit dem Abbau.
 */
import { pathPlatformFor } from '../../shared/path-containment'
import type { SystemHost } from '../host'
import { guardPreviewFrames } from '../explorer'
import { explorerParts } from './explorer-parts'
import { createGit } from '../ipc/plugins/git/service'
import { createReviewBoard, wireReviews } from './wire-reviews'
import { createLanguage } from '../i18n'
import type { AppCommands } from '../ports/menu-host'
import { createQuit, runningShells } from '../quit'
import { composeContributions } from './contribution-parts'
import { createSettings } from '../settings'
import { createTerminals } from '../terminal'
import { composeMcpEndpoint } from './mcp-endpoint-parts'
import { messages } from '../../shared/i18n/current'
import * as chats from './native-lifecycle'
import { wireSessions } from './session-wiring'
import { composeProviders, automaticTurns, composeStartupStatus, registeredChat } from './provider-registry'
import { createLeave } from '../windows'
import type { AppShell, AppShellEvents } from '../ports/app-shell'
import { createEnvironmentOpener } from '../environment'
import { broadcaster } from '../page/publish'
import { ownQuitDrain } from './quit-drain'
import { nothingToAsk, quitFlow, quitTimeouts } from './quit-flow'
import { appEntry, prepareProcess } from './app-entry'
import { closeBehavior, quitsWhenAllClosed, showOnActivate } from './window-lifecycle'
import { logUncaught, createStartReport, processStartClock } from '../diagnostics'
import { failStart, type StartFailure } from './start-failure'
import { createRouter } from '../ipc/router'
import { withWorkflowActors } from './workflow-actors'
import { routeAll, type RouteDependencies } from '../ipc/routes/all'
import { autopilotWiring, incrementsOf } from './autopilot-parts'
import { fromAppWindow, type AppIpcEvent } from '../ipc/sender'
import { messageFailedNotice } from '../page/window-notice'
import type { SessionId } from '../../shared/brands'
import type { WindowConnection } from '../ports/connection'
import { createAppStudio } from './studio-parts'
import { createConnectionScopes } from '../page/connection-scope'
import { createEvents } from '../page/event-sink'
import { createImageResources } from '../page/image-resources'
import { handleSchemes, schemeParts } from './scheme-parts'
import { extensionHostParts } from './extension-host-parts'
import { environmentEventSources } from './event-sources'
import { guardEveryPage } from '../page/page-guards'
import { startHeadless, type HeadlessRun } from './headless'
import { followWorkflow } from '../workflow'
import { workContextParts, workContextStorage } from './work-context-parts'
import { createRemovalProtection } from './pr-removal'
import type { AppParts } from './app-parts'

export const { compose, composeHeadless } = appEntry(build)

function build(parts: AppParts, shell: AppShell<AppIpcEvent>, failure: StartFailure, headless?: HeadlessRun) {
  const { platform, files, watcher, gitFiles, setupShell, logged, startClock = processStartClock } = parts
  const setup = prepareProcess(parts, shell, failure, headless)
  if (setup.locked) return setup.lifecycle
  const { local, locks, appFiles, log, requests, lifecycle, own } = setup
  /** Die Ereignisse der Hülle, so angemeldet, dass der Abbau sie wieder abmeldet. */
  const on = <E extends keyof AppShellEvents>(event: E, listener: AppShellEvents[E]): void =>
    void own(shell.on(event, listener))
  own(logUncaught(process, log))
  // Angemeldet vor den Bereichen der Fenster: Die Liste endet rückwärts, die Terminals darin enden so vor dem Port.
  // Der Abbau beendet jedes Terminal (und unter Windows den Helfer).
  // Der MCP-Endpunkt (mcp-server/03), ab Werk aus; jede PTY und jeder Agent bekommt MINIMAP_MCP_TOKEN und _PORT (Q9).
  const { mcpEndpoint, pty } = composeMcpEndpoint(parts, { appFiles, log, own, headless: !!headless }, () => ({
    settings,
    broadcast,
    events
  }))
  // Minimaps eigene Werkzeuge für Ollama entstehen weiter unten; erst ein Lauf fragt sie (ollama-integration/10).
  const localTools = () => ({ extensions: hostProcess.inProcess, studio: studioTool.inProcess })
  const loggedParts = logged(log, mcpEndpoint.environment, appFiles, () => settings, localTools)
  const { dialog, shell: systemShell, clipboard } = loggedParts
  failure.report = (reason) =>
    dialog.fatal(messages().dialogs.appStart.failed, messages().dialogs.appStart.detail(reason, appFiles.logFolder()))
  const profile = parts.profile(appFiles.file, log, pathPlatformFor(platform.id))
  const { reviews: reviewProfile, boardConfig } = profile
  // Übergang: Die Speicher der Interaktionsseiten lesen die App-Daten noch direkt, bis sie eigene Profil-Ports haben.
  const appData = parts.appData(appFiles.file, log)
  // Die Beiträge der Erweiterungen zu Beenden, Hintergrund, Sessions, offenen Ordnern und Tray: Der Zusammenbau
  // fragt nur diesen Behälter (erweiterungen/05). Die Haupt-Teile melden sich mit ihren Routen an.
  // Dazu der Tray der App (ADR 0025), dem Erweiterungen Abschnitte zuliefern.
  const { contributions, tray, environmentOpened } = composeContributions(
    log,
    parts.appTray,
    { windows: () => windows, quitting: () => quitting, autopilot: () => autopilot, folders: () => hostProcess },
    (entry, value) => broadcast(entry, value),
    { host: parts.pluginPorts.interactionsTool?.(appFiles), appData }
  )
  const { preferences, providers, agentProvider, nativeProvider, previousWriter, ownership, session, policy } =
    composeProviders(
      parts,
      loggedParts,
      profile.providers,
      profile.bindings,
      appFiles,
      own,
      () => settings,
      () => claudeStatus.status(),
      // Den MCP-Server `minimap-interactions` bereitet die Erweiterung Interaktionsseiten vor; ohne sie keiner.
      { environment: mcpEndpoint.environment, interactions: { prepare: contributions.interactionLaunch } }
    )
  const { cli, data: claudeData, attach } = session
  // Die Bereiche der Verbindungen: Tabelle und Protokoll leben in diesem Objekt (architecture/84, 112);
  // jeder Bereich ist ein Kind der Liste und endet spätestens mit ihr (architecture/99).
  const scopes = createConnectionScopes(log.error, lifecycle)
  const { scopeOf } = scopes
  // Die Ereignisse des Katalogs (erweiterungen/14, ADR 0027): ein Sink je Start, erster Ausgang die Abos der Verbindungen.
  // Das Journal (erweiterungen/15) ist ein weiterer Ausgang des Sinks; es schreibt unter `userData/events`.
  const eventJournal = own(parts.eventJournal(appFiles.file('events'), log.error))
  const { events, ownEvents, liveEvents, localEvents } = createEvents(scopeOf, log.error, eventJournal)
  // Sessions und Fenster entstehen weiter unten; die Quellen fragen sie erst beim Öffnen (design-studio/11).
  const later = () => ({ sessions, registry })
  const studioParts = { own, parts, appFiles, files, watcher, log, scopeOf, platform, cli }
  const storage = { studioProfile: profile.studio, tabStore: profile.windows.tabs }
  const studio = createAppStudio({ ...studioParts, ...storage }, later)
  const { browser, studioTool, guests } = studio
  const wakeTools = (id: SessionId) => studioTool.wake(id).then(() => contributions.interactionSessions.wake(id))
  const isGuest = (page: Pick<WindowConnection, 'pageId'>) => browser.isGuest(page) || contributions.isGuest(page)
  // Die Terminals und der Zugang zu den Sessions: ein Zustand für alle Fenster (sessions/48).
  const terminals = createTerminals({
    ownership,
    attachSession: attach,
    pty,
    log,
    scopeOf,
    // Erst bei einem Start oder Anhängen gefragt; die Worktrees entstehen weiter unten.
    worktreeRootsOf: (environmentPath) => git.worktrees.rootsOf(environmentPath),
    events
  })
  const startReport = createStartReport(log, startClock)
  // Was die Rückfragen und das Board sich merken, gehört zu dieser einen Instanz (architecture/94).
  const leave = createLeave((root, { path, revision }) => {
    profile.editor.writeDraft(root, { path, expected: revision, draft: null })
  })
  const quit = createQuit(leave)
  // Der Port `Git` mit den aktiven Worktrees entsteht weiter unten. Das Board fragt ihn erst beim Lesen ab.
  const board = createReviewBoard(parts, { reviewProfile, boardConfig, scopeOf, log }, () => git)
  // Dateien, Tickets und Sessions je offener Umgebung melden ihre Ereignisse aus dem Kern (erweiterungen/20).
  const sources = own(environmentEventSources({ watcher, files, boardConfig, events, board, log }, () => sessions))

  // Was der Hauptprozess hält, entsteht hier und wird weitergereicht (architecture/65).
  const system: SystemHost = { dialog, shell: systemShell, clipboard }
  // Die Tickets der HTML-Vorschau: Die Vorschau stellt sie aus, das Schema löst sie ein, der Wächter prüft sie.
  // Der Lader der Nutzer-Erweiterungen (erweiterungen/10): Die Route liest die Orte, das Schema liefert ihre Bündel.
  const { previewTickets, userExtensions } = schemeParts(files, appFiles, profile.extensions, parts)
  // Die Fenster entstehen erst nach der Sprache; gemeldet wird eine Einstellung nur, wenn es sie gibt.
  const settings = createSettings({
    store: profile.settings,
    broadcast: (entry, value) => broadcast(entry, value),
    log
  })
  own({ name: 'settings', shutdown: settings.shutdown })
  const language = createLanguage(settings, () => shell.preferredLanguages(), parts.fixedLanguage)
  // Erst beim Schließen oder Wechseln gelesen; `registry` steht dann längst (terminal/44).
  const mayCloseShells = (page: WindowConnection, closing = false) =>
    chats.closeNativeWindow(page, registry, nativeSessions, terminals, quit, dialog, scopeOf, (root) =>
      historyGuard.closing(page, root, closing)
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
      onEnvironmentOpen: (root) => sources.opened(root, environmentOpened(root)),
      events,
      log,
      workAreas: () => shell.workAreas(),
      // Erst beim Schließen eines Fensters gefragt; der Ablauf steht weiter unten.
      quitting: () => quitting.isQuitting(),
      // Mit Tray verbirgt Schließen das Fenster (ADR 0025, app-rahmen/79), ohne schließt es (Ticket 81).
      ...closeBehavior(tray, settings)
    },
    !!headless
  )
  const registry = windows.registry
  const images = createImageResources({ files, registry, scopeOf, rootsOf: (path) => git.worktrees.rootsOf(path) })
  const broadcast = broadcaster(() => registry.pages())
  const opener = createEnvironmentOpener({
    recents: profile.recents.environments,
    dialog,
    registry,
    windows: { show: windows.showEnvironmentWindow, showRecent: windows.updateStartWindow },
    mayCloseShells
  })
  const diagnostics = parts.diagnostics(appFiles, log)
  // Vor `ready`; die Berichte bleiben auf dem Rechner (reliability/11).
  if (!headless) diagnostics.startCrashReports()

  // Der eine Weg zu Git (architecture/134): Die feste Erweiterung Git baut den Port aus den rohen Ports. Darin die
  // Worktrees der Umgebungen (worktree-management/08), deren Ordner zur Zuordnung der Sessions gehören, die Zustimmung
  // zu Befehlen aus dem Repo und die Vorbereitung neuer Worktrees.
  const workContexts = workContextStorage({ own, parts, appFiles, gitFiles, files })
  const protectRemoval = createRemovalProtection(
    { files, prProfile: profile.pullRequests, workflows: profile.workflows, workContexts, ports: parts.pluginPorts },
    () => git
  )
  const gitService = createGit({
    protectRemoval,
    boardConfig,
    worktreeProfile: profile.worktrees,
    ...parts,
    reviewProfile,
    log,
    previousWriter,
    rootsChanged: () => {
      images.rootsChanged()
      sessions.schedulePush()
    },
    // Erst bei einer Anfrage gefragt; die Sessions entstehen gleich darunter.
    occupied: chats.nativeOccupancy(platform, () => sessions, terminals)
  })
  const { git, internals: gitInternals } = own(gitService)
  // Ändern sich die Worktrees einer Umgebung, liest ihr Board neu und beobachtet deren Ticket-Ordner.
  own(git.worktrees.onViewsChanged((environmentPath) => board.watch.worktreesChanged(environmentPath)))
  // Sessions und ihre Aktionen; Terminals und Worktrees nehmen beide aus demselben Behälter.
  const { sessions, actions } = wireSessions(
    { platform, cli, data: claudeData, terminals, worktrees: git.worktrees },
    {
      headlessRoot: headless?.root,
      enabled: () => providers.agents().some(({ id }) => preferences.active(id)),
      origins: profile.origins,
      registry,
      events,
      recentEnvironments: opener.recentEnvironments,
      pluginSessions: contributions.ownSessions,
      nativeClaudeIds: () => nativeSessions.claudeIds(),
      onFocus: (listener) => shell.on('browser-window-focus', listener),
      log
    },
    // Vor jedem Wecken neue Tokens: Studio-Werkzeug und `minimap-interactions` (Q96).
    { files, dialog, scopeOf, wake: wakeTools, directTerminalOf: session.directTerminalOf }
  )
  own(sessions)
  const chat = registeredChat(providers, nativeProvider.id, policy.allows)
  const nativeSessions = own(chats.nativeRegistry(chat, profile.history, git.nativeFolders, parts, ownership, sessions))
  // Der Start ohne Klick (always-on-agents/03) und die Wächter des Autopilots, einer je offenem Ordner (04).
  const mode = { locks, headless, local }
  const { autopilot } = own(
    autopilotWiring(
      {
        automation: gitService.automation,
        github: parts.github,
        increments: incrementsOf({ files, git, workContexts, ports: parts.pluginPorts }, profile),
        platform,
        cli,
        ...automaticTurns(providers, policy, ownership, own),
        data: claudeData,
        files,
        terminals,
        boardConfig,
        pilotProfile: profile.autopilot,
        appFiles,
        registry,
        scopeOf,
        log,
        terminalAllowed: policy.automation,
        // Ticketläufe bekommen `minimap-interactions` wie jeder Terminal-Start (Q96).
        interactionsTool: contributions.interactionSessions,
        nativeFolders: git.nativeFolders,
        ...mode,
        changed: tray.refresh
      },
      { board, sessions, nativeSessions, worktrees: git.worktrees },
      parts.exposeUnattendedStart
    )
  )

  // Anbieter werden im Hintergrund geprüft; kein Fenster wartet darauf (app-rahmen/32, gemini-integration/02).
  const startupStatus = composeStartupStatus({ platform, cli, log, providers, broadcast })
  const { claudeReady, claudeStatus, providersStatus } = startupStatus

  if (headless && local) {
    const context = { shell, language, claudeStatus, boardConfig, files, log, scopeOf }
    startHeadless(headless, local, context, { sessions, worktrees: gitInternals.worktrees, board, autopilot })
    return lifecycle
  }
  const historyGuard = chats.nativeHistoryGuard(nativeSessions, registry, dialog)
  const preview = own(chats.nativePreview(parts, profile.windows.tabs, scopeOf, log, pty, git.nativeFolders, guests))

  /** Alle Anfragen der Oberfläche laufen über den Vertrag (`shared/contract`). */
  const router = createRouter(shell.ipc, fromAppWindow(windows), log.error, messageFailedNotice(dialog), requests.run)

  // Der Erweiterungs-Host-Prozess (erweiterungen/12): Kern und Host mit demselben Build; er startet nach den Routen.
  const needs = { router, scopes, userExtensions, settings, liveEvents, events, localEvents, broadcast }
  const hostFiles = { log, appFiles, extensionProfile: profile.extensions }
  const hostOptions = { platform, language, parts: parts.extensionHost, quit: () => quitting, mcpEndpoint, registry }
  const hostProcess = own(extensionHostParts({ ...needs, ...hostFiles, ...hostOptions }))

  /** Das Menü der App; es entsteht erst nach den Routen, darum fragt `app.runCommand` es erst beim Aufruf. */
  let appMenu: AppCommands | undefined

  function handleRequests(): void {
    const contextFiles = { appFiles, gitFiles, files, own, parts, platform, cli }
    const dependencies: RouteDependencies = {
      appData,
      interactionsTool: contributions.interactionSessions,
      automaticReview: own(
        wireReviews({ board, boardConfig, reviewProfile, nativeSessions, files, registry, events, log, git })
      ),
      imageNetwork: parts.imageNetwork,
      costs: own(parts.costs({ costProfile: profile.costs, worktrees: git.worktrees, log })),
      platform,
      cli,
      directTerminalFor: session.directTerminalFor,
      claudeStatus,
      providersStatus,
      data: claudeData,
      sessionIdOf: sessions.sessionIdOfAttachId,
      pty,
      terminals,
      sessions: actions,
      nativeSessions,
      preview,
      extensions: parts.native.extensions,
      providers,
      preferences,
      policy,
      ownership,
      ollama: loggedParts.ollama,
      windows: {
        showStartPage: windows.showStartWindow,
        showMenu: (page, point) => parts.menus.popupAppMenu(page, point)
      },
      commands: { run: (page, id) => appMenu?.run(page, id), recording: () => appMenu?.recording() ?? false },
      gitFiles,
      git,
      gitInternals,
      worktrees: git.worktrees,
      files,
      watcher,
      board,
      leave,
      quit,
      registry,
      scopes,
      liveEvents,
      eventJournal,
      ownEvents,
      events,
      localEvents,
      userExtensions,
      ...hostProcess.routes,
      images,
      // Dateien, Vorschau, Suche und Checkout je Fenster.
      ...explorerParts({ files, watcher, scopeOf, log, images, previewTickets, textSearch: parts.textSearch }),
      agentProvider,
      assistantProvider: agentProvider.turns
        ? { ...agentProvider, turns: policy.turns(agentProvider.turns) }
        : agentProvider,
      ...parts.workflowPorts,
      system,
      menus: parts.menus,
      appFiles,
      list: sessions,
      opener,
      language,
      claudeReady,
      settings,
      mcpEndpoint,
      ...profileRoutes(profile, log),
      log,
      startReport,
      tray,
      autopilot,
      // Arbeitsstände und ihr optionaler MCP-Zugang (M15, Tickets 49 und 69).
      ...workContextParts({ ...contextFiles, workContexts, sessions, nativeSessions, broadcast }),
      ports: parts.pluginPorts,
      contributions,
      ...studio
    }
    own(routeAll(router, withWorkflowActors(dependencies, setupShell, gitFiles, parts.workflowHttp)))
    hostProcess.start()
  }

  shell.useDarkTheme()

  // Was eine Seite belegt, endet mit ihr: siehe `page/connection-scope.ts`.
  own(scopes.track(shell))
  // Kein Weg weg von der App, kein neues Fenster, kein `webview`: für jede Seite an einer Stelle (security/07).
  // Gäste des Studios und der Erweiterungen (Interaktionsseiten) sind ausgenommen: Ihre Policy setzt ihr Host (S9).
  own(guardEveryPage(shell, isGuest))
  // Die Rahmen der HTML-Vorschau kommen nur zu einem gültigen Ticket; ein Link wird zur Anfrage (html-vorschau 4.3).
  own(guardPreviewFrames(shell, { tickets: previewTickets, log, isGuest }))
  // Beim Beenden: Terminals trennen, währenddessen die Aufzeichnung speichern,
  // dann höchstens `quitWaitMs` auf die Terminals warten.
  const meanwhile = [{ name: 'diagnostics.stop', shutdown: diagnostics.finishDiagnostics }]
  ownQuitDrain(own, { pty, terminals, platform: platform.id }, meanwhile)
  // Ein Ablauf für das Beenden: Rückfrage, Schritte aus der Liste, genau ein app.quit() (reliability/08).
  const quitting = quitFlow(
    { on, quit: shell.quit.bind(shell) },
    {
      ask: () =>
        historyGuard.ask(
          quit.mayQuit({
            ...actions.stop,
            openSessions: sessions.openWindowSessions,
            runningShells: () => runningShells(terminals),
            runningNative: nativeSessions.runningCount,
            runningWork: contributions.runningWork,
            dialog,
            windows: registry,
            log
          })
        ),
      quiet: nothingToAsk({ registry, terminals, contributions, nativeSessions }),
      steps: lifecycle.quitSteps,
      log,
      ...quitTimeouts
    }
  )

  // Ein zweiter Start holt das vorhandene Fenster nach vorn (F-2), nicht während des Beendens.
  on('second-instance', () => {
    if (shell.isReady() && !quitting.isQuitting()) windows.bringAppToFront()
  })

  shell
    .whenReady()
    .then(() => {
      // Abgebaut, bevor die Hülle bereit war: nichts mehr anmelden.
      if (!lifecycle.alive) return
      startReport.ready()
      // Die Seite bekommt kein Recht, sie zeigt nur eigene Seiten. Auch Zwischenablage
      // und Links laufen über den Vertrag, nicht über `navigator.clipboard`.
      own(shell.restrictPermissions(() => false))
      // Vor dem ersten Fenster: Getrennte Schemata für HTML-Rahmen, Bilder und Bündel der Nutzer-Erweiterungen.
      handleSchemes(own, shell, { files, previewTickets, images, userExtensions })
      language.useChosenLanguage()
      // Unter Windows steht der Helfer für alle Terminals bereit, bevor das erste anhängt.
      pty.warmUp()
      handleRequests()
      // Änderungen an workflow.json und Vorlagen gehen an alle Fenster (reliability/10).
      own(followWorkflow({ files, board, boardConfig, appFiles, log }))
      appMenu = own(
        parts.menu({
          menus: parts.menus,
          shell,
          platform,
          appFiles,
          settings,
          opener,
          broadcast,
          diagnostics,
          host: system,
          windows,
          registry,
          language,
          claudeReady,
          events: localEvents,
          log,
          restartWithoutExtensions: () => hostProcess.host.restart(true)
        })
      )
      // Der eine Tray der App (ADR 0025), solange sie läuft.
      own(tray.start())
      windows.showStartWindow()
      startReport.window(registry.startPage()?.pageId)
      // Nach dem ersten Fenster: Es lädt seine Projekte, während die Anbieter antworten.
      startupStatus.start()
      // Erst nach „bereit“: Wer die App über das Dock aktiviert (macOS), bekommt die Startseite
      // oder, sind alle Fenster verborgen, das zuletzt benutzte (app-rahmen/79).
      on('activate', () => {
        if (!quitting.isQuitting()) showOnActivate(windows, registry.pages().length)
      })
    })
    .catch((error: unknown) => failStart(error, failure, shell))

  // Mit bestätigter Hintergrundzustellung bleibt die App im Statusbereich, auf macOS sonst im Dock.
  // Verbirgt Schließen, hält der Tray die App: Alle Fenster zu ist dann nur nach einem Absturz.
  on('window-all-closed', () => {
    const quitNow = !contributions.keepsAlive() && quitsWhenAllClosed(platform.id, windows.hidesOnClose())
    historyGuard.lastWindowClosed(quitNow ? quitting.request : undefined)
  })
  return lifecycle
}
