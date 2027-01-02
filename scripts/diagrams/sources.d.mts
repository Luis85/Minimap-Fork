import type { OpenDiagram } from '../../src/shared/diagrams/diagram-type.ts'

export type Changes = { state: 'known'; paths: ReadonlySet<string> } | { state: 'no_git' | 'unknown_revision' }

export function changedSince(root: string, revision: string): Promise<Changes>

interface Place {
  diagram: string
  id: string
  source: string
}

export function checkSources(
  document: { revision: string; diagrams: ReadonlyMap<string, Pick<OpenDiagram, 'sources'>> },
  root: string,
  changesOf?: (root: string, revision: string) => Promise<Changes>
): Promise<{
  changes: { since: string; state: Changes['state'] }
  missingSources: (Place & { problem: string })[]
  staleSources: Place[]
  checkedSources: number
  sources: (Place & { text: string; hint?: string })[]
}>
