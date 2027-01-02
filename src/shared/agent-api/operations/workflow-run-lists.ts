/** Läufe und Auslöser in Kurzform als Antwort (checks/10), zusammen für den Katalog des Kerns. Rein. */
import { workflowsListRuns, workflowsListTriggers, workflowsShowRun } from './read-the-workflow-runs'

export const WORKFLOW_RUN_LISTS = [workflowsListRuns, workflowsShowRun, workflowsListTriggers] as const
