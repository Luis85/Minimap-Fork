/**
 * Was ein Fenster zur Prüfung eines Tickets liest (workflow-board/79): je Eintrag die Operation aus `read-the-review.ts`
 * am Tor, in der Antwortform, die die Oberfläche kennt.
 */
import type * as v from 'valibot'
import {
  boardAssignment,
  boardExtraChoices,
  boardIndependentReview,
  boardPointAsset,
  boardPointEvidence,
  boardRecheckFiles,
  boardReturnHistory,
  boardReviewDesign,
  boardReviewNotes,
  boardRunbook
} from '../../../shared/agent-api/operations/read-the-review'
import type { AgentCall } from '../../../shared/agent-api/define-operation'
import type { ExtraScope } from '../../../shared/workflow/extra-changes'
import type { WindowConnection } from '../../ports/connection'
import type { AgentOperationParts } from './agent-operations'
import { askOperation } from './gate-answers'

/** Eine Operation, die nur das Ticket nimmt; das Fenster schickt seinen Pfad allein. */
function askTicket<Op extends AgentCall>(
  operations: AgentOperationParts,
  operation: Op & { readonly input: v.GenericSchema<unknown, { ticket: string }> }
) {
  const ask = askOperation<Op>(operations, operation)
  return (ticket: string, sender: WindowConnection) => ask({ ticket } as v.InferOutput<Op['input']>, sender)
}

export function reviewLookUpRoutes(operations: AgentOperationParts) {
  const askAsset = askOperation(operations, boardPointAsset)
  const askChoices = askOperation(operations, boardExtraChoices)
  const askChanged = askOperation(operations, boardRecheckFiles)
  const askDesign = askTicket(operations, boardReviewDesign)
  return {
    pointEvidence: askTicket(operations, boardPointEvidence),
    pointAsset: async ({ path, id }: { path: string; id: string }, sender: WindowConnection) => {
      const asset = await askAsset({ ticket: path, id }, sender)
      return 'reason' in asset ? asset : { data: new Uint8Array(Buffer.from(asset.data, 'base64')) }
    },
    extraChoices: async (scope: ExtraScope, sender: WindowConnection) => {
      const answer = await askChoices(scope, sender)
      return 'reason' in answer ? answer : answer.choices
    },
    returnHistory: askTicket(operations, boardReturnHistory),
    recheckFiles: async ({ path, id, head }: { path: string; id: string; head: string }, sender: WindowConnection) =>
      (await askChanged({ ticket: path, id, head }, sender)).files,
    independentReview: askTicket(operations, boardIndependentReview),
    runbook: askTicket(operations, boardRunbook),
    reviewNotes: askTicket(operations, boardReviewNotes),
    reviewDesign: async (path: string, sender: WindowConnection) => (await askDesign(path, sender)).design,
    assignment: askTicket(operations, boardAssignment)
  }
}
