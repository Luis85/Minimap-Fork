/**
 * Für die Routentests der Prüfung (workflow-board/79): dieselben Teile mit dem Tor, an dem das Fenster liest, und der
 * Warteschlange des Boards. Was ein Test den Teilen später gibt, etwa die Gespräche, sieht auch der Dienst.
 */
import type { WorkflowParts } from '@src/main/ipc/routes/workflow'
import { createReviewReadings } from '@src/main/workflow'
import { createSerially } from '@src/shared/util/serially'
import { servicesOf } from '../fakes/agent-board'
import { memoryFiles } from '../fakes/memory-files'
import { windowOperations } from './window-operations'

export function withReviewReading(given: object): WorkflowParts {
  const parts = given as WorkflowParts
  const board = { ...parts.board, state: { ...parts.board?.state, serially: createSerially() } }
  const whole = Object.assign(parts, { board, files: parts.files ?? memoryFiles({}) })
  const reading = createReviewReadings({ ...whole, reviewSources: () => whole })
  const services = servicesOf({ reviewReading: { create: reading } })
  return Object.assign(whole, { operations: windowOperations(services, parts.registry) })
}
