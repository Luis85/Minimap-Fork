/**
 * Das Beenden im Zusammenbau (reliability/08), aus `compose.ts` gezogen, ohne das Verhalten zu ändern: Terminals
 * trennen, währenddessen die Aufzeichnung speichern, dann höchstens `quitWaitMs` auf die Terminals warten
 * (`quit-drain.ts`); ein Ablauf mit Rückfrage, Schritten aus der Liste und genau einem `app.quit()` (`quit-flow.ts`);
 * dazu der zweite Start und das Schließen des letzten Fensters.
 */
import { runningShells, type Quit } from '../quit'
import type { NativeSessions, Sessions } from '../sessions'
import type { Terminals } from '../terminal'
import type { AppWindows } from '../windows'
import type { AppShell, AppShellEvents } from '../ports/app-shell'
import type { Diagnostics } from '../ports/diagnostics'
import type { PlatformId } from '../ports/host-platform'
import type { Logger } from '../ports/logger'
import type { PtyPort } from '../ports/pty'
import type { WindowRegistry } from '../ports/window-registry'
import type { AppIpcEvent } from '../ipc/sender'
import type { createLifecycle, Shutdown } from './lifecycle'
import type { nativeHistoryGuard } from './native-lifecycle'
import { ownTerminalDrain, quitWaitMs, terminalDrain } from './quit-drain'
import { nothingToAsk, quitFlow, quitTimeouts } from './quit-flow'
import { quitsWhenAllClosed } from './window-lifecycle'

type QuitQuestion = Parameters<Quit['mayQuit']>[0]
type OwnQuestion = 'openSessions' | 'runningShells' | 'runningNative' | 'runningWork' | 'dialog' | 'windows' | 'log'

interface QuittingParts {
  own: (resource: Shutdown) => unknown
  on: <E extends keyof AppShellEvents>(event: E, listener: AppShellEvents[E]) => void
  shell: Pick<AppShell<AppIpcEvent>, 'quit' | 'isReady'>
  platform: PlatformId
  pty: PtyPort
  terminals: Terminals
  diagnostics: Pick<Diagnostics, 'finishDiagnostics'>
  steps: ReturnType<typeof createLifecycle>['quitSteps']
  log: Logger
  quit: Pick<Quit, 'mayQuit'>
  /** Die Rückfragen zum Stoppen laufender Sessions (`sessionActions(…).stop`). */
  stop: Omit<QuitQuestion, OwnQuestion>
  sessions: Pick<Sessions, 'openWindowSessions'>
  nativeSessions: Pick<NativeSessions, 'runningCount' | 'outstanding'>
  contributions: { runningWork: NonNullable<QuitQuestion['runningWork']>; running(): number; keepsAlive(): boolean }
  dialog: QuitQuestion['dialog']
  registry: QuitQuestion['windows'] & Pick<WindowRegistry, 'environmentPages'>
  windows: Pick<AppWindows, 'bringAppToFront' | 'hidesOnClose'>
  historyGuard: Pick<ReturnType<typeof nativeHistoryGuard>, 'ask' | 'lastWindowClosed'>
}

export function composeQuitting(parts: QuittingParts) {
  const { own, on, shell, pty, terminals, log, registry, contributions, nativeSessions, historyGuard } = parts
  // Beim Beenden: Terminals trennen, währenddessen die Aufzeichnung speichern,
  // dann höchstens `quitWaitMs` auf die Terminals warten.
  const drain = terminalDrain({
    pty,
    detachAll: terminals.detachAllTerminals,
    pendingExits: terminals.pendingTerminalExits,
    waitMs: quitWaitMs(parts.platform)
  })
  ownTerminalDrain(own, drain, [{ name: 'diagnostics.stop', shutdown: parts.diagnostics.finishDiagnostics }])
  // Ein Ablauf für das Beenden: Rückfrage, Schritte aus der Liste, genau ein app.quit() (reliability/08).
  const quitting = quitFlow(
    { on, quit: shell.quit.bind(shell) },
    {
      ask: () =>
        historyGuard.ask(
          parts.quit.mayQuit({
            ...parts.stop,
            openSessions: parts.sessions.openWindowSessions,
            runningShells: () => runningShells(terminals),
            runningNative: nativeSessions.runningCount,
            runningWork: contributions.runningWork,
            dialog: parts.dialog,
            windows: registry,
            log
          })
        ),
      quiet: nothingToAsk({ registry, terminals, contributions, nativeSessions }),
      steps: parts.steps,
      log,
      ...quitTimeouts
    }
  )

  // Ein zweiter Start holt das vorhandene Fenster nach vorn (F-2), nicht während des Beendens.
  on('second-instance', () => {
    if (shell.isReady() && !quitting.isQuitting()) parts.windows.bringAppToFront()
  })
  // Mit bestätigter Hintergrundzustellung bleibt die App im Statusbereich, auf macOS sonst im Dock.
  // Verbirgt Schließen, hält der Tray die App: Alle Fenster zu ist dann nur nach einem Absturz.
  on('window-all-closed', () => {
    const quitNow = !contributions.keepsAlive() && quitsWhenAllClosed(parts.platform, parts.windows.hidesOnClose())
    historyGuard.lastWindowClosed(quitNow ? quitting.request : undefined)
  })
  return quitting
}
