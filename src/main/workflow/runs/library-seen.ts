/**
 * Was Läufe von Dateien des Projekts verraten, so wie ein Aufrufer sie sieht (workflow-board/88, 90). Liegt eine Fassung in
 * Minimaps Datenordner, gibt es sie für jeden außer dem Besitzer nicht, auch nicht in Wirkungsplan und Belegbasis; dasselbe
 * gilt für das Ticket, dessen Prüfung jemand wiederholt. Starten, Proben und Nachholen brauchen hier nichts: Die
 * Bibliothek, aus der sie starten, lässt den Datenordner für jeden aus (`createWorkflowFiles`).
 */
import { isOwner } from '../../../shared/agent-api/caller'
import type { AbsolutePath } from '../../../shared/brands'
import { listedPath } from '../../../shared/workflow/paths'
import { agentView } from '../../ports/data-folder'
import type { ServiceViewer } from '../../ports/environment-services'
import type { WorkflowRuns } from '../../ports/workflow-runs'
import { createWorkflowLibrary } from '../../workflows'
import { closedTicketPart } from '../closed-ticket'
import type { RunMonitor } from './monitor'
import type { RunParts } from './run-parts'

type Seen = Pick<WorkflowRuns, 'preview' | 'basis' | 'repeat'>
type Unseen = Pick<RunMonitor, 'preview' | 'basis' | 'list'> & Pick<WorkflowRuns, 'repeat'>

const changed = { reason: 'changed' } as const

export function librarySeenBy(
  { files, board }: Pick<RunParts, 'files' | 'board'>,
  caller: ServiceViewer,
  environment: AbsolutePath,
  { preview, basis, list, repeat }: Unseen
): Seen {
  if (isOwner(caller)) return { preview, basis, repeat }
  const library = createWorkflowLibrary(agentView(files, caller), environment)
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
