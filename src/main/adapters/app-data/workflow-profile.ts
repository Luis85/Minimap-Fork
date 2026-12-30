import { APP_FILES, type AppData } from '../../ports/app-data'
import {
  journal,
  policies,
  activations,
  workspaceSlots,
  proposals,
  grantRequests,
  type WorkflowProfile
} from '../../ports/workflow-profile'
import type { RunArchive } from '../../ports/run-archive'
import { jsonStore } from './atomic-store'

export function jsonWorkflows(data: Pick<AppData, 'read' | 'update'>, archive?: RunArchive): WorkflowProfile {
  return {
    runs: jsonStore(data, APP_FILES.workflowRuns, journal),
    archive,
    policy: jsonStore(data, APP_FILES.workflowPolicy, policies),
    triggers: jsonStore(data, APP_FILES.workflowTriggers, activations),
    workspaces: jsonStore(data, APP_FILES.workflowWorkspaces, workspaceSlots),
    proposals: jsonStore(data, APP_FILES.workflowProposals, proposals),
    requests: jsonStore(data, APP_FILES.workflowGrantRequests, grantRequests)
  }
}
