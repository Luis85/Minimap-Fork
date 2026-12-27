/**
 * Anwendungsfall „Den Assistenten der Workflows fragen“ (workflow-board/83): Vorschläge für einen Workflow von einem
 * Modell. Die Operation öffnet keinen Dialog und schreibt keinen Workflow; das Fenster fragt den Nutzer selbst, bevor es
 * sie ruft (E123). Rein.
 */
import * as v from 'valibot'
import { CALL_REFUSALS } from '../../cli-calls/types'
import { ASSISTANT_REASONS, assistantAnswer, assistantRequest } from '../../contract/workflow-assistant'
import { defineOperation, type OwnReasonClass } from '../define-operation'

/** Länger rechnet der Anbieter nicht (`readOnlyReply`). */
const LONGEST_REPLY_MS = 120_000

const reasons = Object.fromEntries(ASSISTANT_REASONS.map((reason) => [reason, 'other'])) as Readonly<
  Record<(typeof ASSISTANT_REASONS)[number], OwnReasonClass>
>

export const workflowsAskAssistant = defineOperation({
  id: 'workflows.ask-assistant',
  useCase: 'ask-the-workflow-assistant',
  access: 'control',
  effect: 'write',
  // Jede Frage ist ein eigener Lauf.
  idempotent: false,
  needsApp: true,
  longestWaitMs: LONGEST_REPLY_MS,
  input: assistantRequest,
  output: v.union(assistantAnswer.options.map((one) => v.strictObject(one.entries))),
  reasons,
  description:
    'Asks a model for suggestions on a workflow. It sends "instructions" and the structure of "definition" to the ' +
    'provider of the human, reads files of the environment only, and costs one run of it; ask only if the human wants ' +
    'that. "mode" draft makes the first steps of an empty workflow, edit suggests changes to steps that exist ("selection" ' +
    'limits it to one step), analysis gives notes only. Nothing is saved: "changes" are suggestions to apply yourself, ' +
    'each with "unresolved", the agents and skills it names that this environment does not have. denied: the model asked ' +
    'for a permission. auth: the provider is not signed in. unavailable: there is no provider for it. invalid: the ' +
    'definition or the reply is not usable. sensitive: the text or the reply holds what looks like a secret. cancelled: ' +
    `the call ended before the reply. failed: the run failed. ${CALL_REFUSALS.join(', ')}: the run did not start.`,
  example: {
    mode: 'analysis',
    instructions: 'Which step is missing?',
    definition: { id: 'review', name: 'Review', nodes: [], lanes: [], flows: [] }
  }
})
