/** Was die Autopiloten von der Bibliothek der Workflows brauchen: ihre Einträge und den Dateinamen zu einem Titel. */
import type { WorkflowListing } from '../../contract/workflows'
import { isFolderName } from '../../workflow/write-plan'

export type Entry = WorkflowListing['items'][number]

/** Der Dateiname eines Entwurfs; `undefined`, wenn der Titel keinen gültigen ergibt. */
export function workflowFile(title: string): string | undefined {
  const name = title.trim()
  const file = name + '.bpmn'
  return name && isFolderName(file) && !file.toLowerCase().endsWith('.published.bpmn') ? file : undefined
}
