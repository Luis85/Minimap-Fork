import { workflowLibrary } from './workflow-library'
import { workflowCanvas } from './workflow-canvas'

import { workflowService } from './workflow-service'

export const workflows = {
  service: workflowService,
  library: workflowLibrary,
  canvas: workflowCanvas,
  title: 'Workflows',
  newWorkflow: 'New workflow',
  name: 'Name',
  create: 'Create draft',
  empty: 'No workflows in this project yet.',
  missing: 'The selected workflow is unavailable in this project.'
}
