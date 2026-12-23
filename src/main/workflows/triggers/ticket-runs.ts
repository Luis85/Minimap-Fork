import type { AbsolutePath } from '../../../shared/brands'
import { folderKey, sameFolder, type PathPlatform } from '../../../shared/path-containment'
import type { WorkflowRun } from '../../../shared/workflows/journal'
import { triggerOf } from '../../../shared/workflows/triggers'
import type { WorkflowProfile } from '../../ports/workflow-profile'

const ENDED = ['completed', 'stopped', 'cancelled', 'failed', 'rejected']

/** Ein wartender, angehaltener oder nach einem Neustart unklarer Lauf lebt noch; ein Dienst-Test ist keiner. */
function alive(run: WorkflowRun) {
  const last = run.checkpoints.at(-1)
  return !run.testNodeId && !!last && !ENDED.includes(last.state.status)
}

/**
 * Hält laut Laufjournal ein Lauf dieses Ticket, dessen Workflow auf das Ticket auslöst (workflows/28)? Das Journal
 * überdauert den Neustart; ein unlesbares sperrt wie ein laufender Lauf (wie `runningInJournal`).
 */
export function ticketInJournal(
  data: WorkflowProfile,
  environment: AbsolutePath,
  ticket: string,
  platform: PathPlatform
): boolean {
  const journal = data.runs.read()
  if ('reason' in journal) return true
  const key = folderKey(ticket, platform)
  return (journal.value?.runs ?? []).some((entry) => {
    if (!sameFolder(entry.environment, environment, platform) || !alive(entry.run)) return false
    const trigger = triggerOf(entry.run.definition)
    return trigger?.kind === 'ticket' && folderKey(trigger.path, platform) === key
  })
}
