/**
 * Die Pull Requests im Vertrag mit dem Fenster: lesen, abgleichen, ändern. `list`, `inspect`, `claim` und das Lesen in
 * `workflows` fragen ihre Operation `pull-requests.*` am Tor und behalten hier ihre Antwortform (git/14). Den Stand des
 * regelmäßigen Lesens und die Ansprüche der Rechner gibt je ein Strom des Katalogs: `pull-requests.watch-state` und
 * `pull-requests.watch-claims`.
 */
import { windowWorkflowRequest, workflowReport } from '../pr-actions'
import * as v from 'valibot'
import {
  personalTargetSchema,
  prActionSchema,
  prCreateSchema,
  prDamageSchema,
  prInspectionSchema,
  prReasons,
  prSnapshotSchema,
  pullRequestSchema
} from '../pull-requests'
import { checkOutcomeSchema, projectCheckSchema } from '../pr-checks'
import { CLAIM_REASONS, claimRelease, claimTarget, fastlaneTarget, pullClaimSchema } from '../pull-request-claim'
import { prView } from '../pull-request-view'
import { prWatchStateSchema } from '../pull-request-watch'
import { remotePullTicketsDone } from '../remote/pull-tickets'
import { none, nothing, request } from './define'

const refusal = v.object({ reason: v.picklist(prReasons) })
/** Beim Anlegen nennt `damage` die beschädigte Akte, neben der für denselben Branch keine zweite entsteht (E298). */
const notCreated = v.object({ ...refusal.entries, damage: v.exactOptional(prDamageSchema) })
const snapshot = v.union([v.object({ value: prSnapshotSchema }), refusal])
const watchState = v.union([v.object({ value: prWatchStateSchema }), refusal])
/** So nennt ein Fenster einen Abruf, den es abbrechen will. */
const call = v.pipe(v.number(), v.safeInteger())
export const pullRequests = {
  workflows: request('pull-requests.workflows', {
    in: windowWorkflowRequest,
    out: v.union([v.object({ value: workflowReport }), refusal])
  }),
  personal: request('pull-requests.personal', {
    in: none,
    out: v.union([v.object({ value: personalTargetSchema }), notCreated])
  }),
  list: request('pull-requests.list', { in: none, out: snapshot, reads: true }),
  /** Jetzt lesen statt im Takt; hört nichts auf Pull Requests, liest es nicht. */
  readNow: request('pull-requests.read-now', { in: none, out: watchState }),
  /** Welcher Rechner den Pull Request beansprucht (workflows/85), frisch von GitHub; `null`: keiner. */
  claim: request('pull-requests.claim', {
    in: claimTarget,
    out: v.union([v.object({ value: v.nullable(pullClaimSchema) }), v.object({ reason: v.picklist(CLAIM_REASONS) })]),
    reads: true
  }),
  /** Gibt den gezeigten Anspruch frei, auch einen fremden; `stale`, wenn inzwischen ein anderer oder keiner dort steht. */
  releaseClaim: request('pull-requests.release-claim', {
    in: claimRelease,
    out: v.union([v.object({ value: v.null() }), v.object({ reason: v.picklist([...CLAIM_REASONS, 'stale']) })])
  }),
  /** Fastlane an einem Pull Request des eigenen Ordners; danach liest Minimap GitHub neu. */
  setFastlane: request('pull-requests.set-fastlane', {
    in: fastlaneTarget,
    out: v.union([v.object({ value: v.null() }), refusal])
  }),
  create: request('pull-requests.create', {
    in: prCreateSchema,
    out: v.union([v.object({ value: pullRequestSchema }), notCreated])
  }),
  /** `local`: nur der Vergleich aus lokalen Commits. */
  inspect: request('pull-requests.inspect', {
    in: v.object({ id: v.string(), call: v.exactOptional(call), local: v.exactOptional(v.boolean()) }),
    out: v.union([v.object({ value: prInspectionSchema }), refusal]),
    reads: true
  }),
  /** Der Stand der Checks auf diesem Rechner für den gezeigten Vergleich, ohne die Plattform zu fragen (checks/06). */
  projectChecks: request('pull-requests.project-checks', {
    in: v.object({ id: v.string(), head: v.string(), base: v.string() }),
    out: v.union([v.object({ value: v.array(projectCheckSchema) }), refusal]),
    reads: true
  }),
  /** Was ein Lauf eines dieser Checks ergab, mit dem Ende der Ausgaben. */
  checkOutcome: request('pull-requests.check-outcome', {
    in: v.object({ id: v.string(), run: v.string() }),
    out: v.union([v.object({ value: checkOutcomeSchema }), refusal]),
    reads: true
  }),
  /** Seine Tickets mit ihrem Stand, aus derselben Quelle wie am Handy und ohne Netz (remote-control/532). */
  tickets: request('pull-requests.tickets', {
    in: v.object({ id: v.string() }),
    out: v.union([
      v.object({
        value: v.object({
          tickets: prView.entries.tickets,
          progress: v.exactOptional(v.object({ built: v.number(), total: v.number() }))
        })
      }),
      v.object({ reason: v.picklist(['busy', 'missing', 'unavailable']) })
    ]),
    reads: true
  }),
  /** Verknüpft Tickets mit einem Pull Request und löst sie (remote-control/530); `total`: So viele sind es danach. */
  linkTickets: request('pull-requests.link-tickets', {
    in: v.object({ id: v.string(), link: v.array(v.string()), unlink: v.array(v.string()) }),
    out: remotePullTicketsDone
  }),
  /** Holt die Commits eines PRs mit Git; kein Branch ändert sich. */
  fetchCommits: request('pull-requests.fetch-commits', {
    in: v.object({ id: v.string() }),
    out: v.union([v.object({ value: v.literal(true) }), refusal])
  }),
  /** Liste und Stand bei der Plattform holen; währenddessen bleibt jeder PR änderbar. */
  sync: request('pull-requests.sync', { in: none, out: snapshot }),
  /** Bricht den Abgleich dieses Fensters ab oder den Abruf der Details, den es unter `call` begonnen hat. */
  cancel: request('pull-requests.cancel', {
    in: v.union([v.object({ read: v.literal('sync') }), v.object({ read: v.literal('inspect'), call })]),
    out: nothing,
    reads: true
  }),
  change: request('pull-requests.change', {
    in: v.object({ revision: v.pipe(v.number(), v.integer(), v.minValue(0)), action: prActionSchema }),
    out: snapshot
  })
}
