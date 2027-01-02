/**
 * Ob die App still enden darf, etwa für ein Update (remote-control/121): Es läuft nichts, und niemand verlöre etwas. Anders
 * als die Rückfrage (`quit.ts`) fragt hier nichts den Nutzer. Was sich nicht lesen lässt, zählt als laufend.
 */
import { isOpenRun, type AutopilotRun } from '../../shared/autopilot/runs'
import type { AbsolutePath } from '../../shared/brands'
import type { WindowConnection } from '../ports/connection'
import type { WindowRegistry } from '../ports/window-registry'
import type { WorkflowProfile } from '../ports/workflow-profile'
import type { Terminals } from '../terminal'
import type { QuitDependencies } from './quit'
import { runningSessions } from './quit'
import { runningShells } from './running-shells'

/** Warum die App offen bleibt; steht im Protokoll. */
export type Busy =
  | 'stopping'
  | 'sandbox'
  | 'chat'
  | 'message'
  | 'history'
  | 'extension'
  | 'autopilot'
  | 'workflow'
  | 'unsaved'
  | 'session'
  | 'terminal'
  | 'unreadable'

interface CalmParts {
  windows: Pick<WindowRegistry, 'environmentPages'>
  terminals: Pick<Terminals, 'anyStopping' | 'shellPrograms'> & QuitDependencies['terminals']
  openSessions: QuitDependencies['openSessions']
  /** Ein laufender nativer Chat; auch einer, der auf eine Freigabe oder Antwort wartet, läuft. */
  native: { runningCount(): number; outstanding(): boolean }
  /** Nachrichten vom Handy, die auf das Ende eines Laufs warten. Die am Rechner meldet das Fenster (`unsaved`). */
  messageWaits(): boolean
  /** Arbeit der Erweiterungen, etwa eine Zustellung der Inbox. */
  extensions: { running(): number }
  sandboxes: { mayAsk(): boolean }
  autopilot: {
    runs(root: AbsolutePath): readonly AutopilotRun[]
    /** Tickets, die der Autopilot gerade startet. */
    starting(root: AbsolutePath): number
  }
  workflows: Pick<WorkflowProfile['runs'], 'read'>
  /** Geschützte Eingaben in allen Fenstern, einschließlich der Startseite. */
  hasProtectedPage(): boolean
  /** Ob in dem Fenster etwas steht, das mit ihm verloren ginge; auch, wenn es nicht antwortet. */
  unsaved(page: WindowConnection): Promise<boolean>
}

const WORKING: readonly string[] = ['running', 'waiting']

function workflowRuns({ workflows, windows }: CalmParts): boolean {
  const open = new Set<string>(windows.environmentPages().map(({ environment }) => environment.path))
  const read = workflows.read()
  if ('reason' in read) return true
  return (read.value?.runs ?? []).some(
    ({ environment, run }) => open.has(environment) && WORKING.includes(run.checkpoints.at(-1)?.state.status ?? '')
  )
}

/** Was ohne Warten feststeht; gilt darum auch noch im Augenblick des Beendens. */
function busyNow(parts: CalmParts): Busy | undefined {
  const { terminals, sandboxes, native, extensions, autopilot, windows } = parts
  const pilots = ({ environment: { path } }: ReturnType<typeof windows.environmentPages>[number]) =>
    autopilot.starting(path) > 0 || autopilot.runs(path).some(isOpenRun)
  const checks: [Busy, () => boolean][] = [
    ['unsaved', () => parts.hasProtectedPage()],
    ['stopping', () => terminals.anyStopping()],
    ['sandbox', () => sandboxes.mayAsk()],
    ['chat', () => native.runningCount() > 0],
    ['message', () => parts.messageWaits()],
    ['history', () => native.outstanding()],
    ['extension', () => extensions.running() > 0],
    ['autopilot', () => windows.environmentPages().some(pilots)],
    ['workflow', () => workflowRuns(parts)]
  ]
  return checks.find(([, busy]) => busy())?.[0]
}

async function busyAsked(parts: CalmParts): Promise<Busy | undefined> {
  for (const { page } of parts.windows.environmentPages()) if (await parts.unsaved(page)) return 'unsaved'
  if ((await runningSessions(parts)).length) return 'session'
  return (await runningShells(parts.terminals)) ? 'terminal' : undefined
}

/** Der erste Grund, der gegen ein stilles Ende spricht; `undefined`: Es ist Ruhe. */
export async function busyWith(parts: CalmParts): Promise<Busy | undefined> {
  try {
    return busyNow(parts) ?? (await busyAsked(parts)) ?? busyNow(parts)
  } catch {
    return 'unreadable'
  }
}
