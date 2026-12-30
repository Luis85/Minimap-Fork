/**
 * Anwendungsfall „Checks am Handy bedienen“ (checks/14): Ein gekoppeltes Gerät sieht die Checks eines Projekts, und mit dem
 * Recht, Freigaben zu erteilen, gibt der Mensch dort frei, schaltet die Automatik, startet und entscheidet, ob ein Agent
 * Zugriff bekommt. Was er am Fenster nur selbst darf, darf auch hier kein Agent (`callers: 'device'`). Rein.
 */
import * as v from 'valibot'
import { checkDocumentSchema, type GroupRefusal } from '../../pr-checks'
import { CHECK_REFUSALS, remoteAccessRequest, remoteCheckOverview } from '../../remote/checks'
import { grantRequestSchema } from '../../workflows/grant-requests'
import { deviceInputs } from '../device-inputs'
import { defineOperation, type OwnReasonClass } from '../define-operation'

const common = { useCase: 'use-checks-on-a-phone', callers: 'device', needsApp: true } as const
const read = { ...common, access: 'see', effect: 'read' } as const
const write = { ...common, access: 'control', effect: 'write' } as const
const absent = 'absent'
const refusals = {
  gone: absent,
  changed: 'conflict',
  denied: 'other',
  incomplete: 'other',
  failed: 'other'
} as const satisfies Record<Exclude<(typeof CHECK_REFUSALS)[number], 'right'>, OwnReasonClass>

export const remoteChecks = defineOperation({
  ...read,
  id: 'remote.checks',
  input: deviceInputs['remote.checks'],
  output: remoteCheckOverview,
  reasons: { gone: absent, failed: refusals.failed },
  description:
    'The checks of one open project for a paired device: approval, automatic start, typical duration and the last runs. ' +
    'With "pull" only the checks that belong to that pull request. gone: no folder here has its branch. ' +
    'failed: they cannot be read right now.'
})

export const remoteCheckContentOperation = defineOperation({
  ...read,
  id: 'remote.check-content',
  input: deviceInputs['remote.check-content'],
  output: grantRequestSchema,
  reasons: { gone: absent, granted: 'other', failed: refusals.failed },
  description:
    'The rights and files behind one check as the human sees them before approving it on a paired device. gone: there is ' +
    'no such check. granted: it is approved already. failed: it cannot be read right now.'
})

export const remoteCheckDocumentOperation = defineOperation({
  ...read,
  id: 'remote.check-document',
  input: deviceInputs['remote.check-document'],
  output: checkDocumentSchema,
  reasons: { gone: absent, missing: absent, large: 'other', failed: refusals.failed },
  description:
    'The Markdown document of one check as it is in one commit, for a paired device whose human accepts or declines it ' +
    'there; "decided" is the last decision for exactly this commit. With "pull" a check that belongs to that pull request ' +
    'only. gone: there is no such check. missing: that commit has no such document, or Git does not know the commit here. ' +
    'large: it is too long to be shown whole. failed: it cannot be read right now.'
})

export const remoteOrderCheck = defineOperation({
  ...write,
  id: 'remote.order-check',
  idempotent: false,
  input: deviceInputs['remote.order-check'],
  output: v.strictObject({}),
  reasons: refusals,
  description:
    'Run a check, switch its automatic start on for the given pull request events or off, narrow those events, approve the content that was shown ("seen"), take the approval ' +
    'back or say whether a check that a human decides has passed ("verdict") or whether they accept its document as it is in one commit ("decide" with "decision"), from a paired device that may approve. gone: there is no such check. changed: it has another content by now, or narrow would add an event. ' +
    'denied: its content is not approved. incomplete: some content could not be shown on the device, so only the computer ' +
    'can approve it. failed: nothing changed.'
})

export const remoteSaveCheckGroup = defineOperation({
  ...write,
  id: 'remote.save-check-group',
  idempotent: false,
  input: deviceInputs['remote.save-check-group'],
  output: v.strictObject({}),
  reasons: { gone: absent, changed: 'conflict', exists: 'conflict', failed: refusals.failed } as const satisfies Record<
    GroupRefusal,
    OwnReasonClass
  >,
  description:
    'Create an open check group of the project, which every pull request fills with checks of its own, or change its title ' +
    'and whether it is required, from a paired device that may approve. gone: there is no such group. changed: its file has ' +
    'another content by now. exists: a check already has this title. failed: nothing changed.'
})

export const remoteAccessRequests = defineOperation({
  ...read,
  id: 'remote.access-requests',
  input: deviceInputs['remote.access-requests'],
  output: v.strictObject({ requests: v.array(remoteAccessRequest) }),
  reasons: { failed: refusals.failed },
  description: 'The open requests of agents for access to one open project, for a paired device that may approve.'
})

export const remoteDecideAccess = defineOperation({
  ...write,
  id: 'remote.decide-access',
  input: deviceInputs['remote.decide-access'],
  output: v.strictObject({}),
  reasons: { gone: absent, failed: refusals.failed },
  description:
    'Grants the requested access to an agent for one hour or declines it, from a paired device that may approve. gone: ' +
    'the request is no longer open. failed: nothing was granted.'
})

export const REMOTE_CHECK_OPERATIONS = [
  remoteChecks,
  remoteCheckContentOperation,
  remoteCheckDocumentOperation,
  remoteOrderCheck,
  remoteSaveCheckGroup,
  remoteAccessRequests,
  remoteDecideAccess
] as const
