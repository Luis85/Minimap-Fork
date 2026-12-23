/** Was die Autopiloten von der Bibliothek der Workflows brauchen: ihre Einträge und den Dateinamen zu einem Titel. */
import type { WorkflowListing } from '../../contract/workflows'
import { isFolderName } from '../../workflow/write-plan'
import { newestPublished } from '../newest-version'

export type Entry = WorkflowListing['items'][number]

/** Der Dateiname eines Entwurfs; `undefined`, wenn der Titel keinen gültigen ergibt. */
export function workflowFile(title: string): string | undefined {
  const name = title.trim()
  const file = name + '.bpmn'
  return name && isFolderName(file) && !file.toLowerCase().endsWith('.published.bpmn') ? file : undefined
}

/** Die Workflows, aus denen ein Autopilot entstehen kann: je Workflow die neueste Fassung, ohne archivierte. */
export function usableWorkflows(items: readonly Entry[]): Entry[] {
  const hidden = new Set(items.filter((item) => item.archived && !item.version).map(({ id }) => id))
  const ids = new Set(items.filter((item) => item.version && !hidden.has(item.id)).map(({ id }) => id))
  return [...ids].flatMap((id) => newestPublished(items, id) ?? [])
}
