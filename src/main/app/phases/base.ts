/**
 * Phase 1 des Zusammenbaus: was alle brauchen. Profil, Einstellungen, Sprache und Prompttexte, Programmsuche und
 * Startdienst, der MCP-Endpunkt mit dem PTY-Port, Dialoge und Protokoll der Anbieter.
 */
import { feedbackReady, feedbackText } from '../../../shared/feedback-text'
import { messages } from '../../../shared/i18n/current'
import { pathPlatformFor } from '../../../shared/path-containment'
import { createFeedbackService, placesOf } from '../../agent-api'
import { logUncaught } from '../../diagnostics'
import type { AppIpcEvent } from '../../ipc/sender'
import { broadcaster } from '../../page/publish'
import type { AppShell, AppShellEvents } from '../../ports/app-shell'
import type { prepareProcess } from '../app-entry'
import type { AppParts } from '../app-parts'
import { callSettings } from '../call-settings'
import { composeMcpEndpoint } from '../mcp-endpoint-parts'
import { localToolsOf } from '../offered'
import { settingsParts } from '../prompt-parts'
import type { HeadlessRun } from '../headless'
import type { ServeRun } from '../serve-run'
import type { StartFailure } from '../start-failure'
import { uncaughtDialog, unseenDialogs } from '../unseen-dialog'
import type { Late } from './late-parts'
import { createRuntimeSpans } from '../../costs'

type Setup = Extract<ReturnType<typeof prepareProcess>, { locked: false }>

export interface Start {
  parts: AppParts
  shell: AppShell<AppIpcEvent>
  failure: StartFailure
  /** Der Autopilot ohne Fenster (`minimap autopilot`): Phase 5 entfällt. */
  headless: HeadlessRun | undefined
  /** Der Kern ohne Fenster (`minimap serve`): alle Phasen, aber kein Startfenster. */
  serve: ServeRun | undefined
  late: Late
}

export function composeBase({ parts, shell, failure, headless, serve, late }: Start, setup: Setup) {
  const { local, locks, appFiles, log, requests, traces, mainThread, lifecycle, own } = setup
  /** Die Ereignisse der Hülle, so angemeldet, dass der Abbau sie wieder abmeldet. */
  const on = <E extends keyof AppShellEvents>(event: E, listener: AppShellEvents[E]): void =>
    void own(shell.on(event, listener))
  own(logUncaught(process, log))
  const broadcast = broadcaster(() => late.get('windows').registry.pages())

  const paths = pathPlatformFor(parts.platform.id)
  const kept = parts.profile(appFiles.file, log, paths)
  // Alle Chats in einer Datei: Ihr Laden und Sichern hielt den Hauptthread schon einmal auf (remote-control/313).
  const profile = {
    ...kept,
    history: mainThread.named(kept.history, { load: 'chats.load', save: 'chats.save', remove: 'chats.remove' })
  }
  // Der Autopilot-Prozess teilt das Profil mit der App, also schreibt nur der Kern die lokale Messdatei.
  const runtimeSpans = own(
    createRuntimeSpans({
      appVersion: appFiles.info().version,
      retention: profile.costs.callRetentionDays,
      ...(headless ? {} : profile.costs.runtimeSpans)
    })
  )
  // Die Prompttexte (cli-aufrufe/17) in der Sprache der App: ein Dienst für die Routen und die Wege, die sie nehmen.
  const { settings, connectSettings, language, prompts } = settingsParts(
    { profile, log, shell, parts, file: appFiles.file, paths },
    () => broadcast
  )
  late.bind({ settings })
  const feedback = createFeedbackService({
    store: profile.feedbackDrafts,
    github: parts.github.feedback,
    text: (fields) =>
      feedbackReady(fields)
        ? feedbackText(fields, appFiles.info().version, parts.platform.id, messages().feedback)
        : undefined
  })
  // Die eine Programmsuche je Anbieter (cli-aufrufe/07) und die Abweichungen je Weg (08); jeder Start fragt sie neu.
  const { programs, callOverrides, stored } = callSettings(
    profile.calls,
    parts.agentPrograms(appFiles),
    log,
    () => settings
  )
  // Der eine Startdienst für Menü, Terminal, Commit-Vorschlag und Kontingent (cli-aufrufe/45).
  const plainCalls = parts.claudeCalls(stored, programs)

  // Angemeldet vor den Bereichen der Fenster: Die Liste endet rückwärts, die Terminals darin enden so vor dem Port.
  // Der Abbau beendet jedes Terminal (und unter Windows den Helfer).
  // Der MCP-Endpunkt (mcp-server/03), ab Werk aus; jede PTY und jeder Agent bekommt MINIMAP_MCP_TOKEN und _PORT (Q9),
  // jede Session dazu ihr Token je Session für die Agenten-API (agenten-zugriff/15), gebunden an ihre Umgebung.
  const endpointParts = composeMcpEndpoint(parts, { appFiles, log, own, headless: !!headless }, () => ({
    settings,
    broadcast,
    get events() {
      return late.get('events')
    },
    places: () =>
      placesOf({
        opener: late.get('opener'),
        worktrees: late.get('git').worktrees
      }),
    doorVariables: () => late.get('agentApi').doorVariables(),
    operationsIn: (environment) => late.get('agentApi').operationsIn(environment)
  }))
  const { mcpEndpoint, pty, sessionTokens } = endpointParts
  // Minimaps eigene Werkzeuge für Ollama (ollama-integration/10); ohne Fenster läuft kein Erweiterungs-Host.
  const { localTools, offers } = localToolsOf(() => (headless ? undefined : late.get('hosted').inProcess))
  const systemParts = parts.logged(
    log,
    mcpEndpoint.environment,
    appFiles,
    () => settings,
    localTools,
    () => prompts,
    programs,
    stored
  )
  // Der Kern ohne Fenster zeigt keinen Dialog, solange keines offen ist; für alle Teile hier an einer Stelle.
  // Wer in der App „Beenden“ wählt, etwa im Tray, sitzt davor: Die Rückfragen dazu gehen auf, wenn es eine Anzeige gibt.
  const seen = () => late.get('windows').hasOpenWindow() || (shell.canShowWindows() && late.get('quitting').isAsking())
  const dialog = serve ? unseenDialogs(systemParts.dialog, seen, log) : systemParts.dialog
  if (serve) own(uncaughtDialog(process, dialog))
  const loggedParts = serve ? { ...systemParts, dialog } : systemParts
  const { shell: systemShell, clipboard } = loggedParts
  // Ein Dialog ohne Fenster bliebe ungesehen und hielte den Prozess; bei `minimap serve` nennt ihn die CLI.
  if (!serve)
    failure.report = (reason) =>
      dialog.fatal(messages().dialogs.appStart.failed, messages().dialogs.appStart.detail(reason, appFiles.logFolder()))
  return {
    ...{ local, locks, appFiles, log, requests, traces, mainThread, lifecycle, own, on, broadcast },
    ...{ profile, feedback, settings, connectSettings, language, prompts, programs, callOverrides, plainCalls },
    runtimeSpans,
    sessionDialog: systemParts.dialog,
    ...{ endpointParts, mcpEndpoint, pty, sessionTokens, offers, loggedParts, dialog },
    // Was der Hauptprozess hält, entsteht hier und wird weitergereicht (architecture/65).
    system: { dialog, shell: systemShell, clipboard }
  }
}

export type Base = ReturnType<typeof composeBase>
