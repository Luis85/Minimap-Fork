import { workflowMonitor } from './workflow-monitor'
import { workflowLibrary } from './workflow-library'
import { workflowCanvas } from './workflow-canvas'

export const workflows = {
  monitor: workflowMonitor,
  library: workflowLibrary,
  canvas: workflowCanvas,
  title: 'Workflows',
  newWorkflow: 'New workflow',
  name: 'Name',
  create: 'Create draft',
  empty: 'No workflows in this project yet.',
  missing: 'The selected workflow is unavailable in this project.'
}
