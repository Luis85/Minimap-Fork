import { jsonReviews } from '@src/main/adapters/app-data/review-profile'
import { jsonWorkflows } from '@src/main/adapters/app-data/workflow-profile'
import { jsonBoardConfig } from '@src/main/adapters/app-data/board-config'
import { jsonBoardSessions } from '@src/main/adapters/app-data/board-sessions'
import { jsonCosts } from '@src/main/adapters/app-data/cost-profile'
import type { AppData } from '@src/main/ports/app-data'
import { memoryAppData } from './app-data'

/** Alle Zugänge eines Workflow-Fensters sehen denselben Profilstand. */
export function workflowStores(data: AppData = memoryAppData().appData) {
  return {
    reviewProfile: jsonReviews(data),
    workflows: jsonWorkflows(data),
    boardConfig: jsonBoardConfig(data),
    boardSessions: jsonBoardSessions(data, 'posix'),
    costProfile: jsonCosts(data, 'posix')
  }
}
