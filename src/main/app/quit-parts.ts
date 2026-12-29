/**
 * Das Beenden im Zusammenbau: die Rückfrage aus dem Stand der App (Sessions, Shells, native Läufe, laufende Arbeit
 * der Erweiterungen) und ein Ablauf mit genau einem `app.quit()` (reliability/08). Die Schritte nach der Rückfrage
 * kommen aus der einen Liste (`lifecycle.ts`).
 */
import type { SessionOutcome } from '../ports/quit-effects'
import { runningShells, type Quit } from '../quit'
import type { SandboxesAtQuit } from '../sandbox'
import type { nativeHistoryGuard } from './native-lifecycle'
import { nothingToAsk, quitFlow, quitTimeouts, type QuitStep } from './quit-flow'

type Ask = Parameters<Quit['mayQuit']>[0]
type Quiet = Parameters<typeof nothingToAsk>[0]
type Counted =
  | 'openSessions'
  | 'runningShells'
  | 'runningNative'
  | 'runningWork'
  | 'dialog'
  | 'windows'
  | 'log'
  | 'sandboxes'
  | 'decided'
  | 'isCurrent'
  | 'watchApproval'

interface AppQuitParts {
  quit: Quit
  /** Die Rückfrage wartet, bis der Verlauf der nativen Sessions gesichert ist. */
  historyGuard: Pick<ReturnType<typeof nativeHistoryGuard>, 'ask'>
  /** Das Stoppen der Sessions aus ihren Aktionen. */
  stop: Omit<Ask, Counted>
  sessions: { openWindowSessions: Ask['openSessions'] }
  terminals: Parameters<typeof runningShells>[0] & Quiet['terminals']
  nativeSessions: Quiet['nativeSessions']
  contributions: Quiet['contributions'] & { runningWork: NonNullable<Ask['runningWork']> }
  /** Sandbox-Projekte in der Rückfrage (sandbox-projekt/09); gelöscht wird in ihrem Schritt. */
  sandboxes: Pick<
    SandboxesAtQuit,
    'mayAsk' | 'look' | 'choosePlaces' | 'moveKept' | 'confirm' | 'withdraw' | 'sessionEnds'
  >
  dialog: Ask['dialog']
  registry: Ask['windows']
  openEnvironments: Quiet['openEnvironments']
  log: Ask['log'] & Parameters<typeof quitFlow>[1]['log']
  /** Die Schritte nach der Rückfrage, erst beim Beenden gelesen (`Lifecycle.quitSteps`). */
  steps(): readonly QuitStep[]
  onAllowed(): void
  systemEnding?(ending: boolean): void
  /** Nur bei `minimap serve` (`ServeRun.quitAsked`). */
  withoutWindow?(): boolean
  systemQuiet?(): boolean | undefined
  takes?: Parameters<typeof quitFlow>[1]['takes']
}

/** Der Ablauf des Beendens: Rückfrage, Schritte aus der Liste, genau ein `app.quit()`. */
export function appQuitFlow(app: Parameters<typeof quitFlow>[0], parts: AppQuitParts) {
  const { quit, terminals, nativeSessions, contributions, sandboxes, dialog, registry, log } = parts
  return quitFlow(app, {
    async ask(decided, isCurrent) {
      let approved = () => true
      let session: SessionOutcome | undefined
      let notify: (() => void) | undefined
      const valid = () => isCurrent() && approved()
      const allowed = await parts.historyGuard.ask(
        quit.mayQuit({
          ...parts.stop,
          openSessions: parts.sessions.openWindowSessions,
          runningShells: () => runningShells(terminals),
          runningNative: nativeSessions.runningCount,
          runningWork: contributions.runningWork,
          sandboxes,
          decided,
          isCurrent,
          watchApproval(check, report, record) {
            session = record
            notify = report
            approved = check
          },
          dialog,
          windows: registry,
          log
        }),
        valid,
        (id, state) => session?.(id, state)
      )
      // Erst jetzt gilt „Löschen“: Auch der Verlauf konnte das Beenden noch abbrechen.
      if (!valid() || !allowed) {
        notify?.()
        return false
      }
      sandboxes.confirm()
      return true
    },
    onAllowed: parts.onAllowed,
    cancelled: sandboxes.withdraw,
    sessionEnds: sandboxes.sessionEnds,
    quiet: nothingToAsk({
      openEnvironments: parts.openEnvironments,
      hasProtectedPage: quit.hasProtectedPage,
      terminals,
      contributions,
      nativeSessions,
      sandboxes
    }),
    steps: parts.steps,
    ...(parts.systemEnding && { systemEnding: parts.systemEnding }),
    // Hinter einer stillen Prüfung auf dem Mac kann schon der nächste Tastendruck liegen.
    systemQuiet: () => (quit.hasProtectedPage() ? false : parts.systemQuiet?.()),
    ...(parts.withoutWindow && { withoutWindow: parts.withoutWindow }),
    ...(parts.takes && { takes: parts.takes }),
    log,
    ...quitTimeouts
  })
}
