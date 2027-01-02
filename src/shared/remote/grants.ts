/** Bitten um eine Freigabe auf dem Handy (checks/11): was der Rechner zeigt und wie das Handy entscheidet. Rein. */
import * as v from 'valibot'
import { decidedRequest, grantRequestSchema } from '../workflows/grant-requests'

const uuid = v.pipe(v.string(), v.uuid())
/** `project`: der Name; `projectId` nennt das Handy bei der Entscheidung. */
const remoteGrant = v.object({ projectId: uuid, project: v.string(), request: grantRequestSchema })
export type RemoteGrant = v.InferOutput<typeof remoteGrant>
export const remoteGrantList = v.array(remoteGrant)

/** `confirmed`: Der Mensch hat ein zweites Mal bestätigt; eine Ablehnung erteilt nichts und fragt nicht nach. */
export const remoteGrantDecision = v.strictObject({ ...decidedRequest, project: uuid, confirmed: v.literal(true) })
export type RemoteGrantDecision = v.InferOutput<typeof remoteGrantDecision>

/**
 * Warum die Entscheidung nicht galt. `gone`: Die Bitte ist nicht mehr offen. `changed`: Sie zeigt jetzt etwas anderes.
 * `incomplete`: Dem Handy fehlt Inhalt, freigeben geht nur am Rechner. `right`: Dieses Gerät darf nicht freigeben.
 */
export const remoteGrantRefused = v.object({ reason: v.picklist(['gone', 'changed', 'incomplete', 'right', 'failed']) })
export type RemoteGrantRefusal = v.InferOutput<typeof remoteGrantRefused>['reason']
