import { workflowLibrary } from './workflow-library'
import { workflowCanvas } from './workflow-canvas'

import { workflowService } from './workflow-service'

export const workflows = {
  service: workflowService,
  library: workflowLibrary,
  canvas: workflowCanvas,
  title: 'Workflows',
  newWorkflow: 'Neuer Workflow',
  name: 'Name',
  create: 'Entwurf anlegen',
  empty: 'Noch keine Workflows in diesem Projekt.',
  missing: 'Der gewählte Workflow ist in diesem Projekt nicht verfügbar.'
}
