import { defineStore } from 'pinia'
import { shallowReactive } from 'vue'
import type { WorkflowDefinition } from '../../../shared/workflows/model'

/** Ungespeicherte Entwürfe bleiben beim Seitenwechsel in ihrer Umgebung. */
export const useWorkflowDraftsStore = defineStore('workflow-drafts', () => {
  const projects = shallowReactive(new Map<string, WorkflowDefinition[]>())
  function list(path: string): readonly WorkflowDefinition[] {
    return projects.get(path) ?? []
  }
  function create(path: string, name: string): string {
    const id = `workflow-${crypto.randomUUID()}`
    const draft: WorkflowDefinition = { id, name, nodes: [], flows: [], lanes: [] }
    projects.set(path, [draft, ...list(path)])
    return id
  }
  return { list, create }
})
