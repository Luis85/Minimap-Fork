/** Die Checks der offenen Projekte und Bitten der Agenten um Zugriff auf dem Handy (checks/14). Rein. */
import * as v from 'valibot'
import { GRANT_LEVELS } from '../agent-api/access'
import { accessHolderSchema } from '../agent-api/access-overview'
import {
  CHECK_STARTS,
  checkDocumentSchema,
  checkOverviewEntries,
  DOCUMENT_REFUSALS,
  GROUP_REFUSALS,
  openGroupSchema,
  saveGroupEntries
} from '../pr-checks'
import { grantRequestSchema } from '../workflows/grant-requests'
import { remoteItems } from '.'

const uuid = v.pipe(v.string(), v.uuid())
const key = v.pipe(v.string(), v.nonEmpty(), v.maxLength(200))
/** Der Mensch hat ein zweites Mal bestätigt. Pflicht, wo etwas erteilt wird; alles andere fragt nicht nach. */
const confirmed = v.exactOptional(v.literal(true))

const starts = v.array(v.picklist(CHECK_STARTS))
/**
 * `automatic`: ob er bei Pull Requests von selbst startet; `paused`, wenn er es erst nach neuem Einschalten wieder tut.
 * `events`: bei welchen Ereignissen; ohne Wahl des Menschen die aus seiner Datei.
 */
const remoteCheck = v.object({
  ...checkOverviewEntries,
  automatic: v.picklist(['off', 'on', 'paused']),
  events: starts
})
export type RemoteCheck = v.InferOutput<typeof remoteCheck>
export const remoteCheckOverview = v.object({
  checks: v.array(remoteCheck),
  groups: v.array(openGroupSchema),
  broken: v.array(v.string())
})

/** `since`: seit wann er wartet; mit einer neueren Bitte gilt die Entscheidung nicht. */
export const remoteAccessRequest = v.object({
  holder: accessHolderSchema,
  name: v.string(),
  level: v.picklist(GRANT_LEVELS),
  since: v.number()
})

/** Die eigenen Checks eines Pull Requests (checks/23). `gone`: Sein Branch liegt in keinem Ordner auf dem Rechner. */
export const pullChecksPath = (project: string, pull: string): string => `${remoteItems.checksOfPull}${project}/${pull}`
export const remotePullChecks = v.union([
  v.object({ overview: remoteCheckOverview }),
  v.object({ reason: v.picklist(['gone', 'failed']) })
])
export type RemotePullChecks = v.InferOutput<typeof remotePullChecks>

const remoteCheckProject = v.object({
  id: uuid,
  name: v.string(),
  /** Fehlt, wenn sich die Checks gerade nicht lesen ließen. */
  overview: v.optional(remoteCheckOverview)
})
export type RemoteCheckProject = v.InferOutput<typeof remoteCheckProject>
export const remoteCheckProjects = v.array(remoteCheckProject)

/** `project`: der Name; `projectId` nennt das Handy bei der Entscheidung. */
const remoteAccess = v.object({ projectId: uuid, project: v.string(), request: remoteAccessRequest })
export type RemoteAccess = v.InferOutput<typeof remoteAccess>
export const remoteAccessList = v.array(remoteAccess)

/** Der Inhalt eines Checks vor der Freigabe, in derselben Form wie die Bitte eines Agenten. */
export const checkContentPath = (project: string, name: string, pull?: string): string =>
  `${remoteItems.checkContent}${project}/${encodeURIComponent(name)}${pull === undefined ? '' : `/${pull}`}`
export const remoteCheckContent = v.union([
  v.object({ content: grantRequestSchema }),
  v.object({ reason: v.picklist(['gone', 'granted', 'failed']) })
])
export type RemoteCheckContent = v.InferOutput<typeof remoteCheckContent>

/** Ein voller Commit-Hash. */
export const commitHash = v.pipe(v.string(), v.regex(/^[0-9a-f]{40}(?:[0-9a-f]{24})?$/))
/** Das Dokument eines Checks in dem Commit, den der Pull Request gerade zeigt (checks/24); `pull` nur bei einem eigenen. */
export const checkDocumentPath = (project: string, name: string, at: string, pull?: string): string =>
  `${remoteItems.checkDocument}${project}/${at}/${encodeURIComponent(name)}${pull === undefined ? '' : `/${pull}`}`
export const remoteCheckDocument = v.union([
  v.object({ document: checkDocumentSchema }),
  v.object({ reason: v.picklist([...DOCUMENT_REFUSALS, 'failed']) })
])
export type RemoteCheckDocument = v.InferOutput<typeof remoteCheckDocument>

const checkOrders = ['run', 'switch-on', 'narrow', 'switch-off', 'revoke', 'approve', 'judge', 'decide'] as const
export type CheckOrder = (typeof checkOrders)[number]
/** Was dem Check mehr erlaubt als bisher, und das Urteil, das sich nicht mehr ändern lässt. */
const twice: readonly CheckOrder[] = ['switch-on', 'approve', 'judge']
const withEvents: readonly CheckOrder[] = ['switch-on', 'narrow']
/** Ein eigener Check eines Pull Requests startet nicht von selbst. */
const switches: readonly CheckOrder[] = [...withEvents, 'switch-off']
/** Das Urteil des Menschen über eine Sichtprüfung (checks/16): für diesen Lauf, mit dem, was er sah. */
const verdict = v.strictObject({
  run: key,
  passed: v.boolean(),
  note: v.exactOptional(v.pipe(v.string(), v.trim(), v.nonEmpty(), v.maxLength(2000)))
})
export type CheckVerdict = v.InferOutput<typeof verdict>
/** Angenommen oder abgelehnt (checks/24): das Dokument, wie es in diesem Commit steht. Der Mensch kann neu entscheiden. */
const decision = v.strictObject({ commit: commitHash, ...v.omit(verdict, ['run']).entries })
/**
 * `version`: die gezeigte Fassung; `events`: bei welchen Ereignissen er ab jetzt startet, bei `narrow` weniger als bisher;
 * `seen` steht beim Freigeben für den gezeigten Inhalt; `pull`: Der Check gehört nur zu diesem Pull Request (checks/23).
 */
export const checkOrderEntries = {
  project: uuid,
  pull: v.exactOptional(uuid),
  name: key,
  version: key,
  order: v.picklist(checkOrders),
  events: v.exactOptional(v.pipe(starts, v.minLength(1), v.maxLength(CHECK_STARTS.length))),
  seen: v.exactOptional(key),
  verdict: v.exactOptional(verdict),
  decision: v.exactOptional(decision),
  confirmed
}
export const remoteCheckOrder = v.pipe(
  v.strictObject(checkOrderEntries),
  v.check(({ order, seen }) => (order === 'approve') === (seen !== undefined)),
  v.check(({ order, events }) => withEvents.includes(order) === (events !== undefined)),
  v.check(({ order, verdict }) => (order === 'judge') === (verdict !== undefined)),
  v.check(({ order, decision }) => (order === 'decide') === (decision !== undefined)),
  v.check(({ order, pull }) => pull === undefined || !switches.includes(order)),
  v.check(({ order, confirmed }) => confirmed === true || !twice.includes(order))
)
export type RemoteCheckOrder = v.InferOutput<typeof remoteCheckOrder>

/** Eine offene Gruppe des Projekts anlegen, oder mit Namen und gezeigtem Stand ändern (checks/25). */
export const remoteCheckGroupOrder = v.pipe(
  v.strictObject({ project: uuid, ...saveGroupEntries }),
  v.check(({ name, revision }) => (name === undefined) === (revision === undefined))
)
export type RemoteCheckGroupOrder = v.InferOutput<typeof remoteCheckGroupOrder>
export const remoteCheckGroupRefused = v.object({ reason: v.picklist([...GROUP_REFUSALS, 'right']) })
export type RemoteCheckGroupRefusal = v.InferOutput<typeof remoteCheckGroupRefused>['reason']

const accessDecisionEntries = {
  project: uuid,
  holder: accessHolderSchema,
  since: v.number(),
  decision: v.picklist(['grant', 'decline']),
  confirmed
}
export const remoteAccessDecision = v.pipe(
  v.strictObject(accessDecisionEntries),
  v.check(({ decision, confirmed }) => confirmed === true || decision === 'decline')
)
export type RemoteAccessDecision = v.InferOutput<typeof remoteAccessDecision>

/**
 * Warum ein Auftrag nicht galt. `gone`: Den Check oder die Bitte gibt es nicht mehr. `changed`: Es gilt jetzt etwas anderes.
 * `denied`: Der Inhalt ist nicht freigegeben. `incomplete`: Dem Handy fehlt Inhalt. `right`: Dieses Gerät darf das nicht.
 */
export const CHECK_REFUSALS = ['gone', 'changed', 'denied', 'incomplete', 'right', 'failed'] as const
export const remoteCheckRefused = v.object({ reason: v.picklist(CHECK_REFUSALS) })
export type RemoteCheckRefusal = v.InferOutput<typeof remoteCheckRefused>['reason']
