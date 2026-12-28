/**
 * Die Rückfrage beim Beenden der App, der erste Schritt im Ablauf
 * `app/quit-flow.ts`. Die Wahl „weiterlaufen lassen“ gilt nur für Sessions im
 * Hintergrund. Direkte PTYs enden mit dem Kern und zählen auch ohne Fenster
 * zu den Terminals, die beim Beenden geschlossen werden (sessions/78).
 */
import type { SessionId } from '../../shared/brands'
import type { QuitSandbox, QuitSandboxAnswer } from '../../shared/sandbox/quitting'
import { failureOf, type Failure } from '../../shared/failure'
import { runsInBackground, type Session } from '../../shared/session'
import { sessionTitle } from '../../shared/session-title'
import type { Leave } from '../windows'
import type { WindowConnection } from '../ports/connection'
import type { QuitQuestionHost, QuitQuestions, QuitReply } from './quit-question'
import { messages } from '../../shared/i18n/current'
import { runningOf, stopRunning, type StopDependencies } from './stop'
import type { Logger } from '../ports/logger'
import type { WindowRegistry } from '../ports/window-registry'

/** Die Sandbox-Projekte beim Beenden (sandbox-projekt/09, `sandbox/at-quit.ts`). Gelöscht wird erst in den Schritten. */
interface QuitSandboxes {
  /** Sieht nach; zu den laufenden Sessions dann die Zeilen und die Sessions, über die keine Zeile entscheidet. */
  look(): Promise<(running: readonly Session[]) => { rows: QuitSandbox[]; outside: Session[] }>
  /**
   * Merkt sich die Antwort und fragt für jede behaltene nach dem Ort. `false`: abgebrochen oder der Ort geht nicht;
   * geändert ist nichts. Ohne `answers` stimmte der Nutzer nichts zu.
   */
  choosePlaces(answers: readonly QuitSandboxAnswer[] | undefined, page: WindowConnection | null): Promise<boolean>
  /** Schließt die Fenster der behaltenen und verschiebt sie. `false`: Eine blieb, der Nutzer kennt den Grund. */
  moveKept(transition: symbol): Promise<boolean>
}

export type QuitDependencies = StopDependencies &
  QuitQuestionHost & {
    /** Die Rückfragen, mit ihrem Zustand aus dem Zusammenbau. */
    leave: Pick<Leave, 'askToLeave' | 'stillAllowed'>
    quitQuestion: Pick<QuitQuestions, 'askQuit'>
    sandboxes?: QuitSandboxes
    /** Der Nutzer hat geantwortet und will beenden; ab hier fragt ein weiteres Beenden nicht noch einmal. */
    decided?(): void
    /** Momentaufnahme der vom Kern gehaltenen direkten PTYs, auch vor dem ersten Transkript. */
    terminals: StopDependencies['terminals'] & { directSessionIds?(): readonly SessionId[] }
    /** Die Sessions aller offenen Umgebungs-Fenster. */
    openSessions(): Promise<Session[]>
    /** Wie viele Shells aller Fenster gerade ein Programm laufen lassen (terminal/44); sie enden mit der App. */
    runningShells(): Promise<number>
    runningNative?(): number
    /** Je Erweiterung mit laufender Arbeit ihr Satz, was mit der App endet (erweiterungen/08). */
    runningWork?(): readonly string[]
    windows: QuitQuestionHost['windows'] & Pick<WindowRegistry, 'environmentPages' | 'setProgress'>
    log: Pick<Logger, 'error'>
  }

/** Nur was im Raster steht und im Hintergrund läuft, oder als direktes App-Terminal offen ist. */
function countsForQuit(
  { id, archived, status, location }: Session,
  isDirect: (sessionId: SessionId) => boolean
): boolean {
  if (archived) return false
  if (isDirect(id) && location === 'app') return status !== 'ended'
  return status === 'running' && runsInBackground(location)
}

/** Woraus sich die laufenden Sessions ergeben. */
export interface CountedSessions {
  openSessions: QuitDependencies['openSessions']
  terminals: Pick<QuitDependencies['terminals'], 'isDirectTerminal'>
}

/** Die laufenden unter `sessions`, je ID eine, auch wenn zwei Fenster dieselbe Session zeigen. */
export function runningAmong(sessions: readonly Session[], terminals: CountedSessions['terminals']): Session[] {
  const isDirect = (sessionId: SessionId): boolean => terminals.isDirectTerminal?.(sessionId) ?? false
  const counted = sessions.filter((session) => countsForQuit(session, isDirect))
  return [...new Map(counted.map((session) => [session.id, session])).values()]
}

const runningSessions = async ({ openSessions, terminals }: CountedSessions): Promise<Session[]> =>
  runningAmong(await openSessions(), terminals)

/**
 * Fortschritt, solange Sessions enden: in der Taskleiste (unter macOS im Dock)
 * und im Titel jedes Fensters. Gibt zurück, was ihn wieder entfernt.
 */
function showProgress(windows: QuitDependencies['windows'], text: string): () => void {
  const pages = windows.pages()
  for (const page of pages) windows.setProgress(page.pageId, text)
  return () => {
    // Mit dem Titel von jetzt: Die Zahl „braucht dich“ kann inzwischen gewechselt haben.
    for (const page of pages) windows.setProgress(page.pageId, undefined)
  }
}

/**
 * Beendet alle zugleich. Scheitert eines, kommen die anderen trotzdem dran.
 * `false`: Mindestens eines ging nicht, und die Meldung dazu ist bestätigt.
 */
async function stopAll(deps: QuitDependencies, sessions: Session[]): Promise<boolean> {
  const failures: string[] = []
  const done = showProgress(deps.windows, messages().dialogs.quit.stopping(sessions.length))
  await Promise.all(
    sessions.map(async (session) => {
      const failed = (failure: Failure): void => {
        const title = sessionTitle(session, messages().environment.common.untitled)
        failures.push(messages().dialogs.quit.stopFailedItem(title, failure.message))
      }
      try {
        if (deps.terminals.isDirectTerminal?.(session.id)) return
        const running = await runningOf(deps, session.id)
        const result = running && (await stopRunning(deps, running.id))
        if (result && !result.ok) failed(result.failure)
      } catch (error) {
        // Was nicht vorkommen darf, etwa eine gescheiterte Abfrage der Liste.
        failed(failureOf(error))
      }
    })
  ).finally(done)
  if (!failures.length) return true
  await deps.dialog.message(deps.windows.focusedPage(), {
    kind: 'error',
    message: messages().dialogs.quit.stopFailed(failures.length),
    detail: `${messages().dialogs.quit.staysOpen}\n\n${failures.join('\n\n')}`
  })
  return false
}

/**
 * Jedes Fenster mit ungespeicherten Änderungen fragt selbst nach, eines nach
 * dem anderen. Bricht der Nutzer in einem ab, bleibt die App offen.
 */
async function noUnsavedChanges(
  { dialog, windows, scopeOf, leave }: QuitDependencies,
  transition: symbol
): Promise<boolean> {
  for (const { page } of windows.environmentPages()) {
    if (!(await leave.askToLeave(page, dialog, scopeOf, transition))) return false
  }
  return true
}

/** `true`: Die App darf sich beenden. `false`: Sie bleibt offen. */
export async function mayQuit(deps: QuitDependencies): Promise<boolean> {
  // Zuerst die Dateien: Ein „Abbrechen“ dort lässt auch die Sessions in Ruhe.
  const transition = Symbol()
  if (!(await noUnsavedChanges(deps, transition))) return false
  const valid = () => deps.windows.environmentPages().every(({ page }) => deps.leave.stillAllowed(page, transition))
  return (await finishQuit(deps, valid, transition)) && valid()
}

/** Was beim Beenden läuft oder ansteht. */
interface Pending {
  running: Session[]
  /** Die Sessions, über die keine Zeile einer Sandbox entscheidet. */
  outside: Session[]
  rows: QuitSandbox[]
  shells: number
  direct: number
  work: readonly string[]
  native: number
}

/** Eine Rückfrage für alles; `undefined`: Es gibt nichts zu fragen. */
async function askOnce(deps: QuitDependencies, pending: Pending): Promise<QuitReply | undefined> {
  const { running, outside, rows, shells, work, native } = pending
  const something = running.length || shells || work.length || native || rows.some(({ stays }) => !stays)
  if (!something) return undefined
  const counted = {
    running: running.length,
    outside: outside.length,
    shells,
    ...(pending.direct && { direct: pending.direct }),
    work,
    native,
    sandboxes: rows
  }
  return deps.quitQuestion.askQuit(counted, deps)
}

async function pendingOf(deps: QuitDependencies): Promise<Pending> {
  const [listed, shells, rowsFor] = await Promise.all([
    runningSessions(deps).catch((error: unknown) => {
      deps.log.error('Laufende Sessions vor dem Beenden lesen', error)
      return []
    }),
    // Ohne Stand der Shells nennt die Rückfrage keine; sie selbst begrenzt das Warten.
    deps.runningShells().catch((error: unknown) => {
      deps.log.error('Laufende Programme in Terminals vor dem Beenden lesen', error)
      return 0
    }),
    deps.sandboxes?.look()
  ])
  // Erst nach den Abfragen zählen. Die PTY kann ohne Transkript und trotz fehlgeschlagener Liste laufen.
  const direct = new Set(
    deps.terminals.directSessionIds?.() ??
      listed.filter(({ id }) => deps.terminals.isDirectTerminal?.(id)).map(({ id }) => id)
  )
  const running = listed.filter(({ id }) => !direct.has(id) && !deps.terminals.isDirectTerminal?.(id))
  const { rows, outside } = rowsFor?.(running) ?? { rows: [], outside: running }
  return {
    running,
    outside,
    rows,
    shells: shells + direct.size,
    direct: direct.size,
    work: deps.runningWork?.() ?? [],
    native: deps.runningNative?.() ?? 0
  }
}

async function finishQuit(deps: QuitDependencies, valid: () => boolean, transition: symbol): Promise<boolean> {
  // Sonst endete die App vielleicht vor einem schon verlangten `claude stop`.
  // Scheitert es, bleibt sie offen; die Meldung kommt vom Fenster.
  if (!(await deps.terminals.stopsSucceeded())) return false
  const pending = await pendingOf(deps)
  const reply = await askOnce(deps, pending)
  if (!reply) return true
  if (reply.choice === 'cancel') return false
  deps.decided?.()
  // Zuerst alle Orte: „Abbrechen“ im Ordnerdialog lässt Sessions und Sandboxes, wie sie sind.
  const { sandboxes } = deps
  if (sandboxes && !(await sandboxes.choosePlaces(reply.sandboxes, deps.windows.focusedPage()))) return false
  if (!valid()) return false
  // Das System nannte alle Sessions, das Fenster nur die ohne Zeile.
  if (reply.choice === 'stop' && !(await stopAll(deps, reply.sandboxes ? pending.outside : pending.running)))
    return false
  return !sandboxes || (valid() && (await sandboxes.moveKept(transition)))
}
