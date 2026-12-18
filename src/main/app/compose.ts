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
import { createAppFiles, type SystemHost } from '../host'
import {
  createCanvasWatch,
  createExplorerWatch,
  createFileSearch,
  createTextSearch,
  createPreviewTickets,
  createPreviewWatch,
  writeMarkdownDraft,
  guardPreviewFrames,
  handlePreviewScheme
} from '../explorer'
import { createBranchWatch, createCheckoutWatch } from '../git'
import { worktreeParts } from './worktree-parts'
import { createLanguage } from '../i18n'
import type { AppCommands } from '../ports/menu-host'
import { createQuit, runningShells } from '../quit'
import { createSessions, sessionActions } from '../sessions'
import { composeInbox } from './inbox-lifecycle'
import { createSettings } from '../settings'
import { createTerminals } from '../terminal'
import { messages } from '../../shared/i18n/current'
import * as chats from './native-lifecycle'
import { composeProviders, automaticTurns, composeStartupStatus, registeredChat } from './provider-registry'
import { pathPlatformFor } from '../../shared/path-containment'
import { createLayoutStore, createLeave, createWorkspaceLibrary } from '../windows'
import type { AppShell, AppShellEvents } from '../ports/app-shell'
import { createEnvironmentOpener } from '../environment'
import { broadcaster } from '../page/publish'
import { ownTerminalDrain, quitWaitMs, terminalDrain } from './quit-drain'
import { quitFlow, quitTimeouts } from './quit-flow'
import { createLifecycle } from './lifecycle'
import { quitsWhenAllClosed, showsStartOnActivate } from './window-lifecycle'
import { folderLog, logUncaught, createStartReport, processStartClock } from '../diagnostics'
import { failStart, type StartFailure } from './start-failure'
import { createRouter } from '../ipc/router'
import { withWorkflowActors } from './workflow-actors'
import { routeAll, type RouteDependencies } from '../ipc/routes/all'
import { autopilotWiring } from './autopilot-parts'
import { fromAppWindow, type AppIpcEvent } from '../ipc/sender'
import { detailOf, showNotice } from '../page/window-notice'
import type { Disposable } from '../ports/disposable'
import type { Page } from '../ports/page'
import { createAppStudio } from './studio-parts'
import { createWindowScopes } from '../page/window-scope'
import { createImageResources, IMAGE_SCHEME } from '../page/image-resources'
import { guardEveryPage } from '../page/page-guards'
import { createBoard, followWorkflow } from '../workflow'
import type { AppParts } from './app-parts'
import { composeInteractions } from './interactions-parts'
export type { AppParts } from './app-parts'

/** Wie `appId` in electron-builder.yml: Taskleiste und Blinken gehören so zum Programm Minimap. */
const APP_USER_MODEL_ID = 'io.github.michaelkayos.minimap'

/**
 * Baut den Hauptprozess und startet ihn, sobald die Hülle bereit ist. Einmal je
 * Prozess; der Abbau gibt frei, was der Zusammenbau angemeldet hat.
 */
export function compose(parts: AppParts, shell: AppShell<AppIpcEvent>): Disposable {
  // Vor jedem Fenster und vor allem Weiteren, wie vorher in index.ts.
  if (parts.platform.id === 'win32') shell.setAppUserModelId(APP_USER_MODEL_ID)
  // Nur eine Instanz je Profil: Zwei schrieben dieselben Dateien und öffneten
  // dieselben Sessions doppelt. Der zweite Start endet sofort.
  if (!shell.requestSingleInstance()) {
    shell.exit(0)
    return { dispose() {} }
  }
  const failure: StartFailure = {}
  try {
    return build(parts, shell, failure)
  } catch (error) {
    failStart(error, failure, shell)
    return failure.lifecycle ?? { dispose() {} }
  }
}

/** Der Zusammenbau nach der Instanz; ein Fehler darin endet in `failStart`. */
function build(parts: AppParts, shell: AppShell<AppIpcEvent>, failure: StartFailure): Disposable {
  const { platform, files, watcher, gitFiles, gitCli, setupShell, logged, startClock = processStartClock } = parts
  // So früh wie möglich: Auch Fehler beim Start landen in der Datei.
  // Vor dem Protokoll: Die Ordner der App kennt sonst nur die Hülle.
  const appFiles = createAppFiles(shell.info())
  // Das eine Protokoll des Prozesses; jeder Teil bekommt es von hier (architecture/80).
  const log = folderLog(appFiles.logFolder())
  failure.log = log
  // Die eine Liste der Ressourcen: Abbau und Beenden entstehen daraus (architecture/89).
  const lifecycle = createLifecycle(log)
  failure.lifecycle = lifecycle
  const { own } = lifecycle
  /** Die Ereignisse der Hülle, so angemeldet, dass der Abbau sie wieder abmeldet. */
  const on = <E extends keyof AppShellEvents>(event: E, listener: AppShellEvents[E]): void =>
    void own(shell.on(event, listener))
  own(logUncaught(process, log))
  const loggedParts = logged(log)
  const { dialog, shell: systemShell, clipboard } = loggedParts
  failure.report = (reason) =>
    dialog.fatal(messages().dialogs.appStart.failed, messages().dialogs.appStart.detail(reason, appFiles.logFolder()))
  const appData = parts.appData(appFiles.file, log)
  // Die Umgebungen eines Laufs: offene Fenster und die Liste der letzten, dazu ihre Worktrees (beide entstehen weiter unten).
  const interactionCore = composeInteractions(parts, {
    appData,
    appFiles,
    log,
    own,
    places: () => ({
      environments: [
        ...registry.environmentPages().map(({ environment }) => environment.path),
        ...opener.recentEnvironments().map(({ path }) => path)
      ],
      rootsOf: (environmentPath) => worktrees.rootsOf(environmentPath)
    })
  })
  const { preferences, providers, agentProvider, nativeProvider, previousWriter, ownership, session, policy } =
    composeProviders(
      parts,
      loggedParts,
      appData,
      appFiles,
      own,
      () => settings,
      () => claudeStatus.status(),
      interactionCore.launch
    )
  const { cli, data: claudeData, attach } = session
  // Angemeldet vor den Bereichen der Fenster: Die Liste endet rückwärts, die
  // Terminals darin enden so vor dem Port. Der Abbau beendet jedes Terminal (und
  // unter Windows den Helfer).
  const pty = parts.pty(log, appFiles)
  own({ dispose: () => pty.shutdown() })
  // Die Bereiche der Fenster: Tabelle und Protokoll leben in diesem Objekt (architecture/84);
  // jeder Bereich ist ein Kind der Liste und endet spätestens mit ihr (architecture/99).
  const scopes = createWindowScopes(log.error, lifecycle)
  const { scopeOf } = scopes
  // Sessions und Fenster entstehen weiter unten; die Quellen fragen sie erst beim Öffnen (design-studio/11).
  const later = () => ({ sessions, registry })
  const studio = createAppStudio({ own, parts, appFiles, files, watcher, log, appData, scopeOf, platform, cli }, later)
  const { browser, studioTool, guests } = studio
  const interactionFrame = interactionCore.frame({ scopeOf, broadcast: (entry, value) => broadcast(entry, value) })
  // Gäste beider Browser-Hosts setzen ihre Policy selbst; den Schutz der App-Seiten bekommen sie nicht.
  const isGuest = (page: { id: number }) => browser.isGuest(page) || interactionFrame.isGuest(page)
  // Die Terminals und der Zugang zu den Sessions: ein Zustand für alle Fenster (sessions/48).
  const terminals = createTerminals({
    ownership,
    attachSession: attach,
    pty,
    log,
    scopeOf,
    // Erst bei einem Start oder Anhängen gefragt; die Worktrees entstehen weiter unten.
    worktreeRootsOf: (environmentPath) => worktrees.rootsOf(environmentPath)
  })
  const inboxParts = { files, watcher, log, gitFiles, appFiles, agentProvider, providers, terminals, gitCli }
  const { routes, onEnvironmentOpen } = composeInbox(
    parts,
    { ...inboxParts, platform: platform.id, data: appData, policy, wake: (id) => studioTool.wake(id) },
    {
      own,
      sessions: () => sessions,
      windows: () => windows,
      quitting: () => quitting
    }
  )
  const { inboxBackground, inboxDelivery } = routes
  const startReport = createStartReport(log, startClock)
  // Was die Rückfragen und das Board sich merken, gehört zu dieser einen Instanz (architecture/94).
  const leave = createLeave((root, { path, revision }) => {
    writeMarkdownDraft(appData, root, { path, expected: revision, draft: null })
  })
  const quit = createQuit(leave)
  const board = createBoard({
    files,
    watcher,
    scopeOf,
    log,
    // Das Board liest auch die aktiven Worktrees (worktree-management/12); sie entstehen weiter unten.
    worktreesOf: (environmentPath) => worktrees.viewsOf(environmentPath)
  })

  // Was der Hauptprozess hält, entsteht hier und wird weitergereicht (architecture/65).
  const system: SystemHost = { dialog, shell: systemShell, clipboard }
  // Die Tickets der HTML-Vorschau: Die Vorschau stellt sie aus, das Schema löst sie ein, der Wächter prüft sie.
  const previewTickets = createPreviewTickets()
  // Die Fenster entstehen erst nach der Sprache; gemeldet wird eine Einstellung nur, wenn es sie gibt.
  const settings = createSettings({ appData, broadcast: (entry, value) => broadcast(entry, value), log })
  const language = createLanguage(settings, () => shell.preferredLanguages())
  // Erst beim Schließen oder Wechseln gelesen; `registry` steht dann längst (terminal/44).
  const mayCloseShells = (page: Page, closing = false) =>
    chats.closeNativeWindow(page, registry, nativeSessions, terminals, quit, dialog, scopeOf, (root) =>
      historyGuard.closing(page, root, closing)
    )
  const windows = parts.windows({
    // Der Rahmen der Fenster hängt vom System ab (app-rahmen/28).
    host: platform.id,
    appFiles,
    appData,
    language,
    dialog,
    scopeOf,
    leave,
    mayCloseShells: (page) => mayCloseShells(page, true),
    onEnvironmentOpen,
    log,
    workAreas: () => shell.workAreas(),
    // Erst beim Schließen eines Fensters gefragt; der Ablauf steht weiter unten.
    quitting: () => quitting.isQuitting()
  })
  const registry = windows.registry
  const images = createImageResources({ files, registry, scopeOf, rootsOf: (path) => worktrees.rootsOf(path) })
  const broadcast = broadcaster(() => registry.pages())
  const opener = createEnvironmentOpener({
    appData,
    dialog,
    registry,
    windows: { show: windows.showEnvironmentWindow, showRecent: windows.updateStartWindow },
    mayCloseShells
  })
  const diagnostics = parts.diagnostics(appFiles, log)
  // Vor `ready`; die Berichte bleiben auf dem Rechner (reliability/11).
  diagnostics.startCrashReports()

  // Die Worktrees der Umgebungen (worktree-management/08): Ihre Ordner gehören zur Zuordnung der Sessions.
  // Dazu die Zustimmung zu Befehlen aus dem Repo und die Vorbereitung neuer Worktrees (`worktree-parts.ts`).
  const { worktrees, setupApprovals, preparation } = worktreeParts(
    { platform, files, watcher, gitCli, gitFiles, setupShell, appData, log, previousWriter },
    () => {
      images.rootsChanged()
      sessions.schedulePush()
    }
  )
  own(preparation)
  // Ändern sich die Worktrees einer Umgebung, liest ihr Board neu und beobachtet deren Ticket-Ordner.
  own(worktrees.onViewsChanged((environmentPath) => board.watch.worktreesChanged(environmentPath)))
  const sessions = createSessions({
    enabled: () => providers.agents().some(({ id }) => preferences.active(id)),
    platform,
    cli,
    data: claudeData,
    appData,
    registry,
    isAttached: terminals.isAttached,
    onAttachmentsChanged: terminals.onAttachmentsChanged,
    sessionCleared: terminals.clearedTerminal,
    isStopping: terminals.isStopping,
    recentEnvironments: opener.recentEnvironments,
    knownInboxSessions: inboxDelivery.knownSessionIds,
    nativeClaudeIds: () => nativeSessions.claudeIds(),
    worktreeRootsOf: worktrees.rootsOf,
    removedWorktreesOf: worktrees.removedOf,
    sessionCwdsChanged: worktrees.sessionsChanged,
    onFocus: (listener) => shell.on('browser-window-focus', listener),
    log
  })
  own(sessions)
  // Die Bündel für Fortsetzen, Beenden, Umbenennen und Archivieren baut das Modul Sessions.
  const actions = sessionActions(sessions, {
    platform,
    cli,
    data: claudeData,
    files,
    dialog,
    scopeOf,
    terminals,
    worktrees,
    wake: studioTool.wake,
    directTerminalOf: session.directTerminalOf
  })
  const nativeFolders = chats.nativeFoldersFor(pathPlatformFor(platform.id), worktrees, gitFiles, sessions, terminals)
  const chat = registeredChat(providers, nativeProvider.id, policy.allows)
  const nativeSessions = own(chats.nativeRegistry(chat, appData, nativeFolders, files, ownership, parts.native))
  // Der Start ohne Klick (always-on-agents/03) und die Wächter des Autopilots, einer je offenem Ordner (04).
  const { autopilot } = own(
    autopilotWiring(
      {
        platform,
        cli,
        ...automaticTurns(providers, policy, ownership, own),
        data: claudeData,
        files,
        terminals,
        appData,
        appFiles,
        registry,
        scopeOf,
        log,
        terminalAllowed: policy.automation,
        nativeFolders
      },
      { board, sessions, nativeSessions, worktrees: { ...worktrees, prepare: preparation.prepare } },
      parts.exposeUnattendedStart
    )
  )

  const historyGuard = chats.nativeHistoryGuard(nativeSessions, registry, dialog)
  const preview = own(chats.nativePreview(parts, appData, scopeOf, log, pty, nativeFolders, guests))

  // Anbieter werden im Hintergrund geprüft; kein Fenster wartet darauf (app-rahmen/32, gemini-integration/02).
  const startupStatus = composeStartupStatus({ platform, cli, log, providers, broadcast })
  const { claudeReady, claudeStatus, providersStatus } = startupStatus

  /** Alle Anfragen der Oberfläche laufen über den Vertrag (`shared/contract`). */
  const router = createRouter(shell.ipc, fromAppWindow(windows), log.error, (sender, error) =>
    showNotice(dialog, sender, { message: messages().failures.router.messageFailed, detail: detailOf(error) })
  )

  /** Das Menü der App; es entsteht erst nach den Routen, darum fragt `app.runCommand` es erst beim Aufruf. */
  let appMenu: AppCommands | undefined

  function handleRequests(): void {
    const checkouts = createCheckoutWatch()
    const dependencies: RouteDependencies = {
      imageNetwork: parts.imageNetwork,
      interactionFrame,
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
      windows: {
        showStartPage: windows.showStartWindow,
        showMenu: (page, point) => parts.menus.popupAppMenu(page, point)
      },
      commands: { run: (page, id) => appMenu?.run(page, id), recording: () => appMenu?.recording() ?? false },
      gitFiles,
      gitCli,
      worktrees: { ...worktrees, prepare: preparation.prepare, expectsSetup: preparation.expectsSetup },
      setupApprovals,
      files,
      watcher,
      board,
      ...routes,
      leave,
      quit,
      registry,
      scopes,
      explorers: createExplorerWatch({ files, watcher, scopeOf, log }),
      images,
      previews: createPreviewWatch({ files, images, scopeOf, log, tickets: previewTickets }),
      canvases: createCanvasWatch({ files, images, scopeOf, log }),
      searches: createFileSearch(),
      assistantProvider: agentProvider.turns
        ? { ...agentProvider, turns: policy.turns(agentProvider.turns) }
        : agentProvider,
      workflowCipher: parts.workflowCipher,
      texts: createTextSearch(parts.textSearch),
      branches: createBranchWatch(checkouts),
      checkouts,
      system,
      menus: parts.menus,
      appData,
      appFiles,
      list: sessions,
      opener,
      language,
      claudeReady,
      settings,
      layouts: createLayoutStore(appData, log),
      workspaceLibrary: createWorkspaceLibrary(appData, log),
      log,
      startReport,
      autopilot,
      ...studio
    }
    own(routeAll(router, withWorkflowActors(dependencies, setupShell, gitFiles, parts.workflowHttp)))
  }

  shell.useDarkTheme()

  // Was eine Seite belegt, endet mit ihr: siehe `page/window-scope.ts`.
  own(scopes.track(shell))
  // Kein Weg weg von der App, kein neues Fenster, kein `webview`: für jede Seite an einer Stelle (security/07).
  // Gäste des Studios sind ausgenommen: Ihre Quellpolicy setzt der Browser-Host (S9).
  own(guardEveryPage(shell, isGuest))
  // Die Rahmen der HTML-Vorschau kommen nur zu einem gültigen Ticket; ein Link wird zur Anfrage (html-vorschau 4.3).
  own(guardPreviewFrames(shell, { tickets: previewTickets, log, isGuest }))
  // Beim Beenden: Terminals trennen, währenddessen die Aufzeichnung speichern,
  // dann höchstens `quitWaitMs` auf die Terminals warten.
  const drain = terminalDrain({
    pty,
    detachAll: terminals.detachAllTerminals,
    pendingExits: terminals.pendingTerminalExits,
    waitMs: quitWaitMs(platform.id)
  })
  ownTerminalDrain(own, drain, [{ name: 'diagnostics.stop', shutdown: diagnostics.finishDiagnostics }])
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
            runningInboxTurns: inboxDelivery.runningCount,
            dialog,
            windows: registry,
            log
          })
        ),
      // Ohne Umgebung und ohne Stoppen gibt es nichts zu fragen; dann hält nichts das Beenden an.
      quiet: () =>
        registry.environmentPages().length === 0 &&
        !terminals.anyStopping() &&
        !inboxDelivery.runningCount() &&
        !nativeSessions.outstanding() &&
        !nativeSessions.runningCount(),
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
      // Vor dem ersten Fenster: Getrennte Schemata für HTML-Rahmen und Bilder.
      own(handlePreviewScheme(shell, files, previewTickets))
      own(shell.handleScheme(IMAGE_SCHEME, images.respond))
      language.useChosenLanguage()
      // Unter Windows steht der Helfer für alle Terminals bereit, bevor das erste anhängt.
      pty.warmUp()
      handleRequests()
      // Änderungen an workflow.json und Vorlagen gehen an alle Fenster (reliability/10).
      own(followWorkflow({ files, board, appData, appFiles, log }))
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
          log
        })
      )
      windows.showStartWindow()
      startReport.window(registry.startPage()?.id)
      // Nach dem ersten Fenster: Es lädt seine Projekte, während die Anbieter antworten.
      startupStatus.start()
      // Erst nach „bereit“: Wer die App ohne Fenster aktiviert (macOS), bekommt die Startseite.
      on('activate', () => {
        if (!quitting.isQuitting() && showsStartOnActivate(registry.pages().length)) windows.showStartWindow()
      })
    })
    .catch((error: unknown) => failStart(error, failure, shell))

  // Mit bestätigter Hintergrundzustellung bleibt die App im Statusbereich, auf macOS sonst im Dock.
  on('window-all-closed', () => {
    const quitNow = !inboxBackground.active() && quitsWhenAllClosed(platform.id)
    historyGuard.lastWindowClosed(quitNow ? quitting.request : undefined)
  })
  return lifecycle
}
