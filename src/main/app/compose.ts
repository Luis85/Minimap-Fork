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
import { CODEX_ACCOUNT } from '../../shared/accounts/account'
import { pathPlatformFor } from '../../shared/path-containment'
import type { SystemHost } from '../host'
import { guardPreviewFrames } from '../explorer'
import { assembleGit } from '../ipc/plugins/git-assembly'
import { createReviewBoard } from './wire-reviews'
import type { AppCommands } from '../ports/menu-host'
import { createQuit } from '../quit'
import { composeContributions } from './contribution-parts'
import { settingsParts } from './prompt-parts'
import { createTerminals } from '../terminal'
import { composeMcpEndpoint } from './mcp-endpoint-parts'
import { composeAgentApiWiring } from './agent-api-wiring'
import { messages } from '../../shared/i18n/current'
import * as chats from './native-lifecycle'
import { wireSessions } from './session-wiring'
import { localToolsOf } from './offered'
import { composeAccounts } from './account-parts'
import { composeProviders, automaticTurns, composeStartupStatus, registeredChat } from './provider-registry'
import { callSettings } from './call-settings'
import type { StoredOverrides } from '../../shared/cli-calls/types'
import { laterPrograms } from './call-host-parts'
import { createLeave } from '../windows'
import type { AppShell, AppShellEvents } from '../ports/app-shell'
import { broadcaster } from '../page/publish'
import { ownQuitDrain } from './quit-drain'
import { appQuitFlow } from './quit-parts'
import { appEntry, prepareProcess } from './app-entry'
import { closeBehavior, quitsWhenAllClosed } from './window-lifecycle'
import { startWhenReady } from './ready-parts'
import { logUncaught, createStartReport, processStartClock } from '../diagnostics'
import type { StartFailure } from './start-failure'
import { createRouter } from '../ipc/router'
import { autopilotWiring, incrementsOf } from './autopilot-parts'
import { fromAppWindow, type AppIpcEvent } from '../ipc/sender'
import { messageFailedNotice } from '../page/window-notice'
import type { WindowConnection } from '../ports/connection'
import { studioRuntimes } from './studio-parts'
import { createGuests } from './guest-parts'
import { createConnectionScopes } from '../page/connection-scope'
import { createEvents } from '../page/event-sink'
import { createImageResources } from '../page/image-resources'
import { composeSandboxes } from './sandbox-wiring'
import { schemeParts } from './scheme-parts'
import { hostOf } from './extension-host-parts'
import { environmentEventSources } from './event-sources'
import { anyGuest, guardEveryPage } from '../page/page-guards'
import { startHeadless, type HeadlessRun } from './headless'
import { workContextStorage } from './work-context-parts'
import { routeRequests } from './request-routes'
import { createRemovalProtection } from './pr-removal'
import type { AppParts } from './app-parts'

export const { compose, composeHeadless } = appEntry(build)

function build(parts: AppParts, shell: AppShell<AppIpcEvent>, failure: StartFailure, headless?: HeadlessRun) {
  const { platform, files, watcher, gitFiles, logged, startClock = processStartClock } = parts
  const setup = prepareProcess(parts, shell, failure, headless)
  if (setup.locked) return setup.lifecycle
  const { local, locks, appFiles, log, requests, traces, lifecycle, own } = setup
  /** Die Ereignisse der Hülle, so angemeldet, dass der Abbau sie wieder abmeldet. */
  const on = <E extends keyof AppShellEvents>(event: E, listener: AppShellEvents[E]): void =>
    void own(shell.on(event, listener))
  own(logUncaught(process, log))
  // Angemeldet vor den Bereichen der Fenster: Die Liste endet rückwärts, die Terminals darin enden so vor dem Port.
  // Der Abbau beendet jedes Terminal (und unter Windows den Helfer).
  // Der MCP-Endpunkt (mcp-server/03), ab Werk aus; jede PTY und jeder Agent bekommt MINIMAP_MCP_TOKEN und _PORT (Q9),
  // jede Session dazu ihr Token je Session für die Agenten-API (agenten-zugriff/15), gebunden an ihre offene Umgebung.
  const openEnvironments = () => registry.environmentPages().map(({ environment }) => environment.path)
  const endpointParts = composeMcpEndpoint(parts, { appFiles, log, own, headless: !!headless }, () => ({
    settings,
    broadcast,
    events,
    openEnvironments,
    doorVariables: () => agentApi.doorVariables()
  }))
  const { mcpEndpoint, pty, sessionTokens } = endpointParts
  // Minimaps eigene Werkzeuge für Ollama entstehen weiter unten; erst ein Lauf fragt sie (ollama-integration/10).
  const { localTools, offers } = localToolsOf(() => hosted.inProcess)
  // Die Prompttexte entstehen mit der Sprache weiter unten; erst ein Turn fragt sie (cli-aufrufe/17).
  const promptsLater = () => prompts
  // Die eine Programmsuche je Anbieter (cli-aufrufe/07) entsteht mit dem Profil; erst ein Start fragt sie.
  const located = laterPrograms(() => programs)
  // Die Abweichungen je Weg (cli-aufrufe/08) ebenso; jeder Start fragt sie neu.
  const stored: StoredOverrides = (path) => callOverrides.of(path)
  // Der eine Startdienst für Menü, Terminal, Commit-Vorschlag und Kontingent (cli-aufrufe/45).
  const plainCalls = parts.claudeCalls(stored, located)
  const environment = mcpEndpoint.environment
  const loggedParts = logged(log, environment, appFiles, () => settings, localTools, promptsLater, located, stored)
  const { dialog, shell: systemShell, clipboard } = loggedParts
  failure.report = (reason) =>
    dialog.fatal(messages().dialogs.appStart.failed, messages().dialogs.appStart.detail(reason, appFiles.logFolder()))
  const profile = parts.profile(appFiles.file, log, pathPlatformFor(platform.id))
  const { reviews: reviewProfile, boardConfig } = profile
  const search = parts.agentPrograms(appFiles)
  const { programs, callOverrides } = callSettings(profile.calls, search, { log, stored }, () => settings)
  // Die Beiträge der Erweiterungen zu Beenden, Hintergrund, Sessions, offenen Ordnern und Tray: Der Zusammenbau
  // fragt nur diesen Behälter (erweiterungen/05). Die Haupt-Teile melden sich mit ihren Routen an.
  // Dazu der Tray der App (ADR 0025), dem Erweiterungen Abschnitte zuliefern.
  const { contributions, capabilities, tray, environmentOpened } = composeContributions(
    log,
    parts.appTray,
    { windows: () => windows, quitting: () => quitting, autopilot: () => autopilot, folders: () => hosted },
    (entry, value) => broadcast(entry, value),
    { host: parts.interactionsTool?.(appFiles), sessionFiles: profile.interactions.sessions }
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
      // Den MCP-Server `minimap-interactions` bereitet die Erweiterung Interaktionsseiten vor; ohne sie keiner. Turns
      // ohne `claudeSafeMode` bekommen `minimap`; fehlt er im init trotzdem, steht das im Protokoll.
      {
        environment: mcpEndpoint.environment,
        interactions: { prepare: contributions.interactionLaunch },
        endpoint: {
          ...endpointParts,
          serverMissing: () => log.warn('agent-api.session-server', { reason: 'agent-api-server-missing' })
        },
        claudeCalls: plainCalls,
        programs,
        overrides: callOverrides
      },
      (id, root, owner) => runtimes.turn(id, root, owner)
    )
  // Die Konten (mehrere-konten/02); Sessions und Fenster entstehen weiter unten, erst „Entfernen“ fragt sie.
  const { localId } = agentProvider.sessions
  const live = () => ({ registry, sessions, nativeSessions, terminals, localId, turnsOf: runtimes.turnsOf })
  const accountParts = { ...parts, ...loggedParts, claudeCalls: plainCalls, log, providers, preferences, policy }
  const { accounts, claudeCalls, unattendedAccount } = composeAccounts(accountParts, profile, live)
  const { data: claudeData, attach, directTerminalFor } = session
  // Jeder Start und jedes Fortsetzen von Claude geht über `cli` und fragt dort nach dem Konto im Projekt.
  const cli = { ...session.cli, accountStop: policy.accountStop }
  // Die Bereiche der Verbindungen: Tabelle und Protokoll leben in diesem Objekt (architecture/84, 112);
  // jeder Bereich ist ein Kind der Liste und endet spätestens mit ihr (architecture/99).
  const scopes = createConnectionScopes(log.error, lifecycle)
  const { scopeOf } = scopes
  // Die Ereignisse des Katalogs (erweiterungen/14, ADR 0027): ein Sink je Start, erster Ausgang die Abos der Verbindungen.
  // Das Journal (erweiterungen/15) ist ein weiterer Ausgang des Sinks; es schreibt unter `userData/events`.
  const eventJournal = own(parts.eventJournal(appFiles.file('events'), log.error))
  const { events, ownEvents, liveEvents, localEvents } = createEvents(scopeOf, log.error, eventJournal)
  const runtimes = studioRuntimes(parts, localEvents, providers, own)
  // Die Gäste gehören dem Kern (erweiterungen/30): Die Chat-Vorschau läuft ohne Studio, das Studio meldet sich an.
  const guests = own(createGuests({ parts, watcher, log, tabStore: profile.windows.tabs, scopeOf }))
  // Die Terminals und der Zugang zu den Sessions: ein Zustand für alle Fenster (sessions/48).
  const terminals = createTerminals({
    runtime: runtimes.terminal,
    runtimeEnvironment: (owner) => registry.environmentOf(owner)?.path,
    ownership,
    attachSession: ({ prepared }) => attach(prepared!),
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
  const { previewTickets, userExtensions } = schemeParts(files, appFiles, profile.extensions, parts, {
    capabilities,
    log
  })
  // Die Fenster entstehen erst nach der Sprache; gemeldet wird eine Einstellung nur, wenn es sie gibt. Die Prompttexte
  // (cli-aufrufe/17) in der Sprache der App: ein Dienst für die Routen und die Wege, die sie nehmen.
  const { settings, language, prompts } = settingsParts({ profile, log, shell, parts }, () => broadcast)
  own({ name: 'settings', shutdown: settings.shutdown })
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
  // Die Agenten-API (agenten-zugriff/08): Register der Zugriffe (17), Client-Tokens (15), Tor und Server `minimap` (14).
  // Dahinter die lokale Tür der CLI (16); `agentApi.clientTokens` nimmt die Route der Client-Tokens (15b).
  const clientTokenFile = parts.clientTokenFile(appFiles)
  // Ohne Fenster keine Tür: Der Autopilot teilt das Profil mit der App und überschriebe ihre Datei.
  const door = headless ? undefined : { host: parts.agentDoorHost(appFiles, platform.id), userData: appFiles.file() }
  const agentApi = composeAgentApiWiring(
    { events, settings, files, registry, own, platform: platform.id },
    {
      endpoint: mcpEndpoint,
      sessionTokens,
      clientTokenFile,
      views: windows.views,
      capture: parts.windowCapture,
      log,
      door
    }
  )
  parts.exposeClientTokens?.(agentApi.clientTokens)
  // Die Sandbox-Projekte (ADR 0048) und das Öffnen von Ordnern: Jedes fragt das andere.
  const { sandboxes, opener } = composeSandboxes(
    parts,
    {
      ...{ appFiles, policy, prompts, log, dialog, windows, leave, scopeOf, broadcast, mayCloseShells, own },
      recents: profile.recents.environments,
      restarting: () => hosted.restarting(),
      quitting: () => quitting.isQuitting()
    },
    () => ({
      ...{ terminals, nativeSessions, registry, agentProvider, providers, previousWriter, locks },
      costBook: costs.book,
      claudeChosen: () => programs.chosen('claude') !== undefined,
      stop: actions.stop
    })
  )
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
  const gitService = assembleGit({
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
  const { git } = own(gitService)
  const { usageFolders } = providers
  const costs = own(parts.costs({ costProfile: profile.costs, worktrees: git.worktrees, log, usageFolders }))
  // Ändern sich die Worktrees einer Umgebung, liest ihr Board neu und beobachtet deren Ticket-Ordner.
  own(git.worktrees.onViewsChanged((environmentPath) => board.watch.worktreesChanged(environmentPath)))
  // Sessions und ihre Aktionen; Terminals und Worktrees nehmen beide aus demselben Behälter.
  const { sessions, actions } = wireSessions(
    { platform, cli, data: claudeData, terminals, worktrees: git.worktrees },
    {
      headlessRoot: headless?.root,
      // Codex hat Agenten-Turns, aber keine Liste von Sessions.
      enabled: () => providers.agents().some(({ id }) => id !== CODEX_ACCOUNT.id && preferences.active(id)),
      origins: profile.origins,
      registry,
      events,
      recentEnvironments: opener.recentEnvironments,
      pluginSessions: contributions.ownSessions,
      nativeClaudeIds: () => nativeSessions.claudeIds(agentProvider.sessions.localId),
      onFocus: (listener) => shell.on('browser-window-focus', listener),
      log
    },
    // Vor jedem Wecken neue Tokens: Werkzeugsätze und `minimap-interactions` (Q96, aus `contributions`).
    { files, dialog, scopeOf, sessionTools: capabilities, contributions, directTerminalOf: session.directTerminalOf }
  )
  own(sessions)
  const chat = { ...registeredChat(providers, nativeProvider.id, policy.allows), accountStop: policy.accountStop }
  const nativeSessions = own(
    chats.nativeRegistry(chat, profile.history, git.nativeFolders, parts, ownership, sessions, prompts)
  )
  // Der Start ohne Klick (always-on-agents/03) und die Wächter des Autopilots, einer je offenem Ordner (04).
  const mode = { locks, headless, local }
  const { autopilot, ticketClaims } = own(
    autopilotWiring(
      {
        automation: gitService.automation,
        github: parts.github,
        increments: incrementsOf({ files, git, workContexts, ports: parts.pluginPorts }, profile),
        platform,
        cli,
        ...automaticTurns(providers, policy, ownership, own),
        accountOf: unattendedAccount.of,
        accountsChanged: accounts.onChanged,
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
        questionAsks: contributions,
        nativeFolders: git.nativeFolders,
        gitCli: parts.gitCli,
        ...{ callOverrides, prompts, workflows: profile.workflows },
        ...mode,
        changed: tray.refresh
      },
      { board, sessions, nativeSessions, actions, worktrees: git.worktrees },
      parts.exposeUnattendedStart
    )
  )

  // Anbieter werden im Hintergrund geprüft; kein Fenster wartet darauf (app-rahmen/32, gemini-integration/02).
  const startupStatus = composeStartupStatus({
    platform,
    cli,
    log,
    providers,
    ...{ broadcast, own, events: localEvents, sessions: agentProvider.sessions },
    locate: programs.locate,
    checked: runtimes.checked
  })
  const { claudeReady, claudeStatus, providersStatus } = startupStatus

  if (headless && local) {
    const context = { shell, language, claudeStatus, boardConfig, files, log, scopeOf }
    startHeadless(headless, local, context, { sessions, worktrees: gitService.headless, board, autopilot })
    return lifecycle
  }
  const historyGuard = chats.nativeHistoryGuard(nativeSessions, registry, dialog)
  const preview = own(chats.nativePreview(parts, profile.windows.tabs, scopeOf, log, pty, git.nativeFolders, guests))

  /** Alle Anfragen der Oberfläche laufen über den Vertrag (`shared/contract`). */
  const router = createRouter(shell.ipc, fromAppWindow(windows), log.error, messageFailedNotice(dialog), requests.run)

  // Der Erweiterungs-Host-Prozess (erweiterungen/12): Kern und Host mit demselben Build; er startet nach den Routen.
  const needs = { router, scopes, userExtensions, settings, liveEvents, events, localEvents, log, appFiles }
  const hostOptions = {
    diagnostics: { open: traces.extensions.open },
    runtime: runtimes.host,
    capabilities,
    platform,
    language,
    registry,
    mcpEndpoint,
    broadcast
  }
  const hosted = own(hostOf(parts, () => quitting, { ...needs, ...hostOptions }))

  /** Das Menü der App; es entsteht erst nach den Routen, darum fragt `app.runCommand` es erst beim Aufruf. */
  let appMenu: AppCommands | undefined

  function handleRequests(): void {
    const calls = { claudeCalls, callOverrides, programs, cli, directTerminalFor }
    const direct = { ...calls, platform, claudeStatus, providersStatus, pty, unattendedAccount }
    const held = { terminals, nativeSessions, preview, providers, preferences, policy, ownership, gitFiles, git }
    const core = { files, watcher, board, leave, quit, registry, scopes, liveEvents, eventJournal, ownEvents, images }
    const app = {
      localEvents,
      userExtensions,
      agentProvider,
      system,
      appFiles,
      opener,
      costs,
      sandboxes: sandboxes.routes,
      language,
      prompts,
      claudeReady,
      settings
    }
    const running = {
      mcpEndpoint,
      agentAccess: agentApi.agentAccess,
      clientTokens: agentApi.clientTokens,
      agentDoor: agentApi.agentDoor,
      startReport,
      tray,
      autopilot,
      ticketClaims,
      contributions,
      guests,
      trackActivity: runtimes.trackActivity,
      studioInventory: runtimes.read,
      list: sessions
    }
    const wiring = { parts, profile, own, log, events, scopeOf, broadcast, sessions, actions, windows, hosted }
    const late = { previewTickets, workContexts, offers, capabilities, router, appMenu: () => appMenu }
    routeRequests(
      { ...direct, ...held, ...core, ...app, ...running, data: claudeData, accounts, ollama: loggedParts.ollama },
      { ...wiring, ...late, traces: traces.ports, gitMain: gitService.main }
    )
  }

  shell.useDarkTheme()

  // Was eine Seite belegt, endet mit ihr: siehe `page/connection-scope.ts`.
  own(scopes.track(shell))
  // Kein Weg weg von der App, kein neues Fenster, kein `webview`: für jede Seite an einer Stelle (security/07).
  // Gäste des Studios und der Erweiterungen (Interaktionsseiten) sind ausgenommen: Ihre Policy setzt ihr Host (S9).
  own(guardEveryPage(shell, anyGuest(guests.studio, contributions)))
  // Die Rahmen der HTML-Vorschau kommen nur zu einem gültigen Ticket; ein Link wird zur Anfrage (html-vorschau 4.3).
  own(guardPreviewFrames(shell, { tickets: previewTickets, log, isGuest: anyGuest(guests.studio, contributions) }))
  // Beim Beenden: Terminals trennen, währenddessen die Aufzeichnung speichern,
  // dann höchstens `quitWaitMs` auf die Terminals warten und zuletzt die Sandboxes löschen.
  const meanwhile = [{ name: 'diagnostics.stop', shutdown: diagnostics.finishDiagnostics }]
  ownQuitDrain(own, { pty, terminals, platform: platform.id }, meanwhile, sandboxes.atQuit)
  // Ein Ablauf für das Beenden: Rückfrage, Schritte aus der Liste, genau ein app.quit() (reliability/08).
  const quitParts = { quit, historyGuard, stop: actions.stop, sessions, terminals, nativeSessions, contributions }
  const quitting = appQuitFlow(
    { on, quit: shell.quit.bind(shell) },
    { ...quitParts, sandboxes: sandboxes.atQuit, dialog, registry, log, steps: lifecycle.quitSteps }
  )

  // Ein zweiter Start holt das vorhandene Fenster nach vorn (F-2), nicht während des Beendens.
  on('second-instance', () => {
    if (shell.isReady() && !quitting.isQuitting()) windows.bringAppToFront()
  })

  const schemes = { files, previewTickets, images, userExtensions }
  const workflow = { files, board, boardConfig, appFiles, log }
  const menuParts = {
    menus: parts.menus,
    platform,
    claudeCalls,
    appFiles,
    settings,
    opener,
    broadcast,
    diagnostics,
    host: system
  }
  const menuWindows = { windows, registry, language, claudeReady, events: localEvents, log }
  const readyParts = { lifecycle, own, failure, on, startReport, schemes, language, pty, workflow, menu: parts.menu }
  const afterReady = {
    ...{ hosted, tray, windows, registry, startupStatus, quitting, routeRequests: handleRequests },
    orphans: sandboxes.orphans
  }
  startWhenReady(shell, { ...readyParts, ...afterReady, menuParts: { ...menuParts, ...menuWindows } }, (menu) => {
    appMenu = menu
  })

  // Mit bestätigter Hintergrundzustellung bleibt die App im Statusbereich, auf macOS sonst im Dock.
  // Verbirgt Schließen, hält der Tray die App: Alle Fenster zu ist dann nur nach einem Absturz.
  on('window-all-closed', () => {
    const quitNow = !contributions.keepsAlive() && quitsWhenAllClosed(platform.id, windows.hidesOnClose())
    historyGuard.lastWindowClosed(quitNow ? quitting.request : undefined)
  })
  return lifecycle
}
