/**
 * Anwendungsfall „Um eine Freigabe bitten“ (checks/11): `workflows.request-grant` legt dem Menschen eine Bitte vor,
 * `workflows.list-grant-requests` sagt dem Agenten, was daraus wurde, `workflows.withdraw-grant-request` zieht sie zurück.
 * Entscheiden kann nur der Mensch: am Fenster mit `workflows.decide-grant-request`, am gekoppelten Gerät mit
 * `remote.decide-grant` und dem Recht, Freigaben zu erteilen. Beide erteilen über denselben Dienst wie `workflows.grant`. Rein.
 */
import * as v from 'valibot'
import { runKey, versionFields } from '../../contract/workflow-runs'
import { remoteStart } from '../../remote'
import {
  decidedRequest,
  grantRequestSchema,
  MOST_REQUESTS,
  REASON_LENGTH,
  REQUEST_STATES
} from '../../workflows/grant-requests'
import { COMMON_REASONS, defineOperation } from '../define-operation'
import { planReasons } from '../workflow-run-reasons'

const useCase = 'ask-for-a-grant'
const ask = { useCase, access: 'control', effect: 'write', needsApp: true } as const
const key = v.strictObject({ request: runKey })
const missing = { 'not-found': COMMON_REASONS['not-found'], unavailable: planReasons.unavailable } as const
const requests = v.strictObject({ requests: v.array(grantRequestSchema) })

export const workflowsRequestGrant = defineOperation({
  ...ask,
  id: 'workflows.request-grant',
  input: v.strictObject({
    ...versionFields,
    reason: v.pipe(v.string(), v.trim(), v.nonEmpty(), v.maxLength(REASON_LENGTH))
  }),
  output: key,
  reasons: {
    ...planReasons,
    granted: 'other',
    declined: 'other',
    'too-many-requests': 'other'
  },
  description:
    'Asks the human to allow exactly this published version of a workflow ("id", "version", "file" from ' +
    'workflows.list; for a check the "workflow" of checks.inspect), with every workflow it calls, after a start was ' +
    'refused with denied. "reason" is shown to the human: say in one or two sentences what you need the run for. It ' +
    'grants nothing. The human sees the rights and what changed since the last approval, on the computer or a paired ' +
    'phone. Asking again for the same version answers with the same request. When the version changes, the request ' +
    'expires. Read the outcome with workflows.list-grant-requests. granted: it may run already, start it. declined: the ' +
    `human said no to this version; do not ask again. too-many-requests: ${MOST_REQUESTS} of yours are open. sensitive: ` +
    'the reason or the workflow contains a password, token or key. Other reasons: as in workflows.effect-plan.',
  example: { id: 'checks:lint', version: '1', file: 'checks:lint@1.published.bpmn', reason: 'To check my fix.' }
})

export const workflowsListGrantRequests = defineOperation({
  useCase,
  access: 'see',
  effect: 'read',
  needsApp: true,
  id: 'workflows.list-grant-requests',
  input: v.strictObject({}),
  output: v.strictObject({
    requests: v.array(
      v.strictObject({
        request: v.string(),
        ...{ id: v.string(), version: v.string(), file: v.string() },
        state: v.picklist(REQUEST_STATES)
      })
    )
  }),
  reasons: { unavailable: planReasons.unavailable },
  description:
    'Your requests for an approval (workflows.request-grant) and what became of them: open, granted (start it now), ' +
    'declined, or expired (the version changed; ask for the new one). Decided requests stay for 7 days. unavailable: ' +
    'they cannot be read right now.'
})

export const workflowsWithdrawGrantRequest = defineOperation({
  ...ask,
  id: 'workflows.withdraw-grant-request',
  input: key,
  output: key,
  reasons: missing,
  description:
    'Takes back an open request of yours ("request" from workflows.list-grant-requests). not-found: you have no open ' +
    'request with this id. unavailable: nothing changed, try again.'
})

const decideReasons = { ...planReasons, ...missing } as const
const SEEN =
  '"seen" comes with the request and stands for the rights and contents that were shown. changed: they are different ' +
  'now, look again. not-found: the request is no longer open. '

export const workflowsPendingGrantRequests = defineOperation({
  useCase,
  access: 'see',
  effect: 'read',
  needsApp: true,
  callers: 'human',
  id: 'workflows.pending-grant-requests',
  input: v.strictObject({}),
  output: requests,
  reasons: { unavailable: planReasons.unavailable },
  description:
    'For the human only, in the Minimap window: the open requests of agents, each with its rights and with what changed ' +
    'since the last approval. unavailable: they cannot be read right now.'
})

export const workflowsDecideGrantRequest = defineOperation({
  ...ask,
  callers: 'human',
  id: 'workflows.decide-grant-request',
  input: v.strictObject(decidedRequest),
  output: v.strictObject({}),
  reasons: decideReasons,
  description:
    `For the human only, in the Minimap window: allows or declines the version a request names. ${SEEN}Other reasons: as ` +
    'in workflows.effect-plan.'
})

const project = remoteStart.entries.project

export const remoteGrants = defineOperation({
  useCase,
  access: 'see',
  effect: 'read',
  needsApp: true,
  callers: 'device',
  id: 'remote.grants',
  input: v.strictObject({ project }),
  output: requests,
  reasons: { unavailable: planReasons.unavailable },
  description: 'The open requests for an approval in one open project, for a paired device that may approve.'
})

export const remoteDecideGrant = defineOperation({
  ...ask,
  callers: 'device',
  id: 'remote.decide-grant',
  /** `confirmed`: Der Mensch hat am Gerät ein zweites Mal bestätigt; eine Ablehnung erteilt nichts und fragt nicht nach. */
  input: v.strictObject({ ...decidedRequest, project, confirmed: v.literal(true) }),
  output: v.strictObject({}),
  reasons: { ...decideReasons, incomplete: 'other' },
  description:
    `Allows or declines a request from a paired device that may approve. ${SEEN}incomplete: some content could not be ` +
    'shown on the device, so only the computer can allow it.'
})

export const GRANT_REQUEST_OPERATIONS = [
  workflowsRequestGrant,
  workflowsListGrantRequests,
  workflowsWithdrawGrantRequest,
  workflowsPendingGrantRequests,
  workflowsDecideGrantRequest,
  remoteGrants,
  remoteDecideGrant
] as const
