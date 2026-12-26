/**
 * Was Läufe aus der Bibliothek der Workflows nennen, so wie ein Aufrufer sie sieht (workflow-board/88): Der Monitor liest
 * mit den Dateien des Besitzers. Liegt eine Fassung in Minimaps Datenordner, gibt es sie für jeden anderen nicht.
 */
import { isOwner } from '../../../shared/agent-api/caller'
import type { AbsolutePath } from '../../../shared/brands'
import { agentView } from '../../ports/data-folder'
import type { EnvironmentFiles } from '../../ports/environment-files'
import type { ServiceViewer } from '../../ports/environment-services'
import type { WorkflowRuns } from '../../ports/workflow-runs'
import { createWorkflowLibrary } from '../../workflows'
import type { RunMonitor } from './monitor'

export function librarySeenBy(
  files: EnvironmentFiles,
  caller: ServiceViewer,
  environment: AbsolutePath,
  { preview, basis, list }: Pick<RunMonitor, 'preview' | 'basis' | 'list'>
): Pick<WorkflowRuns, 'preview' | 'basis'> {
  if (isOwner(caller)) return { preview, basis }
  const library = createWorkflowLibrary(agentView(files, caller), environment)
  /** Prüft auch die Fassungen, die sie aufruft. */
  const hidden = async (version: { id: string; version: string }) => 'reason' in (await library.version(version))
  return {
    preview: async (version) => ((await hidden(version)) ? { reason: 'changed' } : preview(version)),
    async basis(runId, head) {
      const listed = list()
      const review = 'items' in listed ? listed.items.find(({ run }) => run.runId === runId)?.run.review : undefined
      return !review || (await hidden(review)) ? null : basis(runId, head)
    }
  }
}
