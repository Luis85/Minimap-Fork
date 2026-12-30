/**
 * Was Läufe von Dateien des Projekts verraten, so wie ein Aufrufer sie sieht (workflow-board/88, 90): Der Monitor liest mit
 * den Dateien des Besitzers. Liegt eine Fassung in Minimaps Datenordner, gibt es sie für jeden anderen nicht, auch nicht in
 * Wirkungsplan und Belegbasis, und ebenso wenig einen Lauf, einen Auslöser oder einen Prüflauf, der sie oder ein Ticket dort
 * nennt; die Prüfung eines solchen Tickets wiederholt er nicht. Starten, Proben und Nachholen brauchen hier nichts: Die
 * Bibliothek, aus der sie starten, lässt den Datenordner für jeden aus (`createWorkflowFiles`).
 */
import { join } from 'node:path'
import { isOwner } from '../../../shared/agent-api/caller'
import type { AbsolutePath } from '../../../shared/brands'
import { listedPath } from '../../../shared/workflow/paths'
import { agentView } from '../../ports/data-folder'
import type { EnvironmentFiles } from '../../ports/environment-files'
import type { ServiceViewer } from '../../ports/environment-services'
import type { WorkflowRuns } from '../../ports/workflow-runs'
import type { MonitoredRun } from '../../../shared/contract/workflow-runs'
import type { RunsView, TriggersView } from '../../../shared/workflows/runs-view'
import { triggerOf } from '../../../shared/workflows/triggers'
import { WORKFLOW_FOLDER } from '../../../shared/contract/workflows'
import { createWorkflowLibrary } from '../../workflows'
import { closedTicketPart } from '../closed-ticket'
import type { RunMonitor } from './monitor'
import { worktreesOf, type RunParts } from './run-parts'

type Seen = Pick<WorkflowRuns, 'preview' | 'basis' | 'repeat'>
type Unseen = Pick<RunMonitor, 'preview' | 'basis' | 'list'> & Pick<WorkflowRuns, 'repeat'>

const changed = { reason: 'changed' } as const

export function librarySeenBy(
  parts: Pick<RunParts, 'files' | 'board' | 'contributions' | 'worktrees'>,
  caller: ServiceViewer,
  environment: AbsolutePath,
  { preview, basis, list, repeat }: Unseen
): Seen {
  const { files, board, contributions } = parts
  if (isOwner(caller)) return { preview, basis, repeat }
  const seen = agentView(files, caller)
  const trees = worktreesOf(parts, environment)
  const library = createWorkflowLibrary(seen, environment, contributions?.workflowDefinitions, trees)
  /** Prüft auch die Fassungen, die sie aufruft. */
  const hidden = async (version: { id: string; version: string }) => 'reason' in (await library.version(version))
  /** Was kein Eintrag der Umgebung ist, steht auf keinem Board; das sagt die Wiederholung selbst. */
  async function ticketClosed(path: string): Promise<boolean> {
    const entry = listedPath(path)
    return !!board && !!entry && (await closedTicketPart(board.state, files, environment, entry)) === 'ticket'
  }
  return {
    preview: async (version) => ((await hidden(version)) ? changed : preview(version)),
    async basis(runId, head) {
      const listed = list()
      const review = 'items' in listed ? listed.items.find(({ run }) => run.runId === runId)?.run.review : undefined
      return !review || (await hidden(review)) ? null : basis(runId, head)
    },
    repeat: async (input) => ((await ticketClosed(input.path)) ? changed : repeat(input))
  }
}

const versionPath = (file = '') => join(WORKFLOW_FOLDER, file)

/** Die Dateien der Umgebung, die ein Lauf nennt: seine Fassung, das geprüfte Ticket und woran sein Auslöser hängt. */
function filesOf({ run }: MonitoredRun): string[] {
  const trigger = triggerOf(run.definition)
  return [
    versionPath(run.approved?.file),
    ...(run.review ? [run.review.path] : []),
    ...(trigger && 'path' in trigger ? [trigger.path] : [])
  ]
}

/** Der Stand der Läufe und Auslöser ohne das, was für `caller` in Minimaps Datenordner liegt; der Besitzer sieht alles. */
export function viewsSeenBy(
  files: Pick<EnvironmentFiles, 'dataFolder'>,
  caller: ServiceViewer,
  environment: AbsolutePath
) {
  const rule = isOwner(caller) ? undefined : files.dataFolder
  /** Nur die Zeilen, von deren Dateien keine verschlossen ist; jede Datei wird je Stand einmal gefragt. */
  async function open<Row>(rows: Row[], named: (row: Row) => string[]): Promise<Row[]> {
    if (!rule) return rows
    const known = new Map<string, Promise<boolean>>()
    const closed = (path: string) => {
      const asked = known.get(path) ?? rule.closed(join(environment, path), caller)
      known.set(path, asked)
      return asked
    }
    const shut = await Promise.all(rows.map(async (row) => (await Promise.all(named(row).map(closed))).includes(true)))
    return rows.filter((_, index) => !shut[index])
  }
  return {
    runs: async (view: RunsView): Promise<RunsView> => ({
      ...view,
      runs: await open(view.runs, filesOf),
      background: await open(view.background, ({ path }) => [path])
    }),
    triggers: async (view: TriggersView): Promise<TriggersView> => ({
      ...view,
      entries: await open(view.entries, ({ file }) => [versionPath(file)])
    })
  }
}
