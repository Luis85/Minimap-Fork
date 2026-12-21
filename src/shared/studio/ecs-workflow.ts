import type { WorkflowDefinition } from '../workflows/model'

// Das Modell bleibt Eigentümer der IDs. Der Pfad ist Teil des Orts, nie der Anzeigename.
export function workflowObjects(doc: WorkflowDefinition, revision: string) {
  const nodes = new Map(doc.nodes.map((node) => [node.id, node]))
  function location(id: string, parent?: string) {
    const path: string[] = []
    const seen = new Set<string>()
    while (parent && !seen.has(parent)) {
      seen.add(parent)
      path.unshift(parent)
      parent = nodes.get(parent)?.parentId
    }
    const key = JSON.stringify([doc.id, doc.version ?? null, revision, path, id])
    return { key, path, id }
  }
  return [
    ...doc.nodes.map((node) => ({ ...location(node.id, node.parentId), kind: node.kind, name: node.name })),
    ...doc.lanes.map((lane) => ({ ...location(lane.id, lane.parentId), kind: 'lane' as const, name: lane.name })),
    ...doc.flows.map((flow) => ({
      ...location(flow.id, nodes.get(flow.sourceId)?.parentId),
      kind: 'flow' as const,
      name: flow.name ?? [flow.sourceId, flow.targetId].join(' → ')
    }))
  ]
}

// Die zehn Bereiche sind ein Wegweiser zur Implementierung. Nur die beiden
// Zustände hier betreffen den Studio-Zugang, keine Freigabe zur Ausführung.
export const workflowAreas = [
  { id: 'library', source: 'main/workflows/library.ts' },
  { id: 'editor', source: 'shared/workflows/edit.ts' },
  { id: 'assistant', source: 'shared/workflows/assistant.ts' },
  { id: 'publication', source: 'shared/workflows/validation.ts' },
  { id: 'skills', source: 'shared/workflows/skill/check.ts' },
  { id: 'events', source: 'shared/workflows/triggers.ts' },
  { id: 'actors', source: 'shared/workflows/effects.ts' },
  { id: 'routing', source: 'shared/workflows/engine/routing.ts' },
  { id: 'journal', source: 'shared/workflows/journal.ts' },
  { id: 'exchange', source: 'shared/workflows/portable.ts' }
] as const
