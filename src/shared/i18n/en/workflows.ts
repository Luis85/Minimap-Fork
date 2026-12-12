import { workflowLibrary } from './workflow-library'
import { workflowDecision } from './workflow-decision'
import { workflowCanvas } from './workflow-canvas'

export const workflows = {
  library: workflowLibrary,
  canvas: workflowCanvas,
  decision: workflowDecision,
  title: 'Workflows',
  newWorkflow: 'New workflow',
  name: 'Name',
  create: 'Create draft',
  empty: 'No workflows in this project yet.',
  missing: 'The selected workflow is unavailable in this project.'
}
