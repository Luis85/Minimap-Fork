import { computed } from 'vue'
import { asObject } from '../../../shared/util/as-object'
import type { WorkflowDefinition, WorkflowNode } from '../../../shared/workflows/model'
import { useMessages } from './use-i18n'

export interface ServiceFieldProps {
  node: WorkflowNode
  doc: WorkflowDefinition
}

/** Beide Inspektoren zeigen dieselben Dienste als mögliche Ziele der Rücknahme an. */
export function useWorkflowServiceFields(props: ServiceFieldProps) {
  const t = useMessages()
  const labels = computed(() => t.value.workflows.service)
  const raw = computed(() => asObject(props.node.settings?.['action']))
  const previous = computed(() =>
    props.doc.nodes
      .filter((n) => n.kind === 'service' && n.id !== props.node.id)
      .map((n) => ({ id: n.id, title: n.name || n.id }))
  )
  return { t, labels, raw, previous }
}
