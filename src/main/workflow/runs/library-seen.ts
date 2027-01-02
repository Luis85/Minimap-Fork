/**
 * Was Läufe von Dateien des Projekts verraten, so wie ein Aufrufer sie sieht (workflow-board/88, 90): Der Monitor liest mit
 * den Dateien des Besitzers. Liegt eine Fassung in Minimaps Datenordner, gibt es sie für jeden anderen nicht, auch nicht in
 * Wirkungsplan und Belegbasis, und ebenso wenig einen Lauf, einen Auslöser oder einen Prüflauf, der sie oder ein Ticket dort
 * nennt; die Prüfung eines solchen Tickets wiederholt er nicht. Starten, Proben und Nachholen brauchen hier nichts: Die
 * Bibliothek, aus der sie starten, lässt den Datenordner für jeden aus (`createWorkflowFiles`).
 */
import { join } from 'node:path'
import { isOwner } from '../../../shared/agent-api/caller'
import { childEntry, ROOT_ENTRY, type AbsolutePath } from '../../../shared/brands'
import { listedPath } from '../../../shared/workflow/paths'
import { agentView } from '../../ports/data-folder'
import type { EnvironmentFiles } from '../../ports/environment-files'
import type { ServiceViewer } from '../../ports/environment-services'
import type { WorkflowRuns } from '../../ports/workflow-runs'
import type { MonitoredRun } from '../../../shared/contract/workflow-runs'
import type { RunsView, TriggersView } from '../../../shared/workflows/runs-view'
import { triggerOf } from '../../../shared/workflows/triggers'
import { WORKFLOW_FOLDER } from '../../../shared/contract/workflows'
import { contributedFile } from '../../../shared/workflows/contributed'
import { createWorkflowLibrary } from '../../workflows'
import { closedTicketPart } from '../closed-ticket'
import type { RunMonitor } from './monitor'
import { worktreesOf, type RunParts } from './run-parts'

type Seen = Pick<WorkflowRuns, 'preview' | 'basis' | 'repeat'>
type Unseen = Pick<RunMonitor, 'preview' | 'basis' | 'list'> & Pick<WorkflowRuns, 'repeat'>

const changed = { reason: 'changed' } as const
const workflowFolder = childEntry(ROOT_ENTRY, '.minimap', 'workflows')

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

/** Eine Fassung, wie ein Lauf oder ein Auslöser sie nennt. */
interface NamedVersion {
  id: string
  version?: string | undefined
  file?: string | undefined
}

/**
 * Wo die Fassung liegt. `unfiled` kennt die Namen, unter denen keine Datei liegt: Die Fassung einer Erweiterung
 * (ADR 0068) heißt nur so, etwa `checks:lint@…`. Unter Windows gilt ein solcher Name sonst als unklar und damit als
 * gesperrt (checks/26). Für sie zählt der Ordner, in dem sie läge.
 */
function versionPath({ id, version, file = '' }: NamedVersion, unfiled: (file: string) => boolean): string {
  const contributed = version !== undefined && file === contributedFile({ id, version })
  return contributed && unfiled(file) ? WORKFLOW_FOLDER : join(WORKFLOW_FOLDER, file)
}

/** Die Dateien der Umgebung, die ein Lauf nennt: seine Fassung, das geprüfte Ticket und woran sein Auslöser hängt. */
function filesOf({ run }: MonitoredRun, unfiled: (file: string) => boolean): string[] {
  const trigger = triggerOf(run.definition)
  const { id, version } = run.definition
  return [
    versionPath({ id, version, file: run.approved?.file }, unfiled),
    ...(run.review ? [run.review.path] : []),
    ...(trigger && 'path' in trigger ? [trigger.path] : [])
  ]
}

/** Der Stand der Läufe und Auslöser ohne das, was für `caller` in Minimaps Datenordner liegt; der Besitzer sieht alles. */
export function viewsSeenBy(
  files: Pick<EnvironmentFiles, 'dataFolder' | 'list'>,
  caller: ServiceViewer,
  environment: AbsolutePath
) {
  const rule = isOwner(caller) ? undefined : files.dataFolder
  /** Unter welchen Namen im Ordner der Workflows nichts liegt. Lässt er sich nicht lesen, steht das für keinen fest. */
  async function unfiledNames(): Promise<(file: string) => boolean> {
    const listed = await files.list(environment, workflowFolder)
    if ('reason' in listed) return () => listed.reason === 'missing'
    const names = new Set(listed.map(({ name }) => name.toLowerCase()))
    return (file) => !names.has(file.toLowerCase())
  }
  /** Nur die Zeilen, von deren Dateien keine verschlossen ist; jede Datei wird je Stand einmal gefragt. */
  async function open<Row>(
    rows: Row[],
    named: (row: Row, unfiled: (file: string) => boolean) => string[]
  ): Promise<Row[]> {
    if (!rule || !rows.length) return rows
    const unfiled = await unfiledNames()
    const known = new Map<string, Promise<boolean>>()
    const closed = (path: string) => {
      const asked = known.get(path) ?? rule.closed(join(environment, path), caller)
      known.set(path, asked)
      return asked
    }
    const shut = await Promise.all(
      rows.map(async (row) => (await Promise.all(named(row, unfiled).map(closed))).includes(true))
    )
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
      entries: await open(view.entries, (entry, unfiled) => [versionPath(entry, unfiled)])
    })
  }
}
