import { workflowRequest, workflowReport } from '../pr-actions'
import * as v from 'valibot'
import {
  personalTargetSchema,
  prActionSchema,
  prCreateSchema,
  prDamageSchema,
  prInspectionSchema,
  prReasons,
  prSnapshotSchema,
  pullRequestSchema,
  type PrChangeDamage
} from '../pull-requests'
import {
  CLAIM_REASONS,
  claimRelease,
  claimStands,
  claimTarget,
  fastlaneTarget,
  pullClaimSchema
} from '../pull-request-claim'
import { prWatchStateSchema } from '../pull-request-watch'
import { event, none, nothing, request, schemaOf } from './define'

const refusal = v.object({ reason: v.picklist(prReasons) })
/** Beim Anlegen nennt `damage` die beschädigte Akte, neben der für denselben Branch keine zweite entsteht (E298). */
const notCreated = v.object({ ...refusal.entries, damage: v.exactOptional(prDamageSchema) })
const snapshot = v.union([v.object({ value: prSnapshotSchema }), refusal])
const changeDamage = schemaOf<PrChangeDamage>()(
  v.object({
    kind: prDamageSchema.entries.kind,
    file: v.pipe(v.string(), v.regex(/^\.minimap\/pull-requests\/[a-z0-9][a-z0-9._-]{0,255}\.md$/i)),
    field: v.exactOptional(v.pipe(v.string(), v.maxLength(65_536), v.regex(/^[^/\\:\p{Cc}]+$/u)))
  })
)
const changeRefusal = v.pipe(
  v.object({ ...refusal.entries, damage: v.exactOptional(changeDamage) }),
  v.check(({ reason, damage }) => damage === undefined || reason === 'damaged')
)
const watchState = v.union([v.object({ value: prWatchStateSchema }), refusal])
/** So nennt ein Fenster einen Abruf, den es abbrechen will. */
const call = v.pipe(v.number(), v.safeInteger())
export const pullRequests = {
  workflows: request('pull-requests.workflows', {
    in: workflowRequest,
    out: v.union([v.object({ value: workflowReport }), refusal])
  }),
  personal: request('pull-requests.personal', {
    in: none,
    out: v.union([v.object({ value: personalTargetSchema }), notCreated])
  }),
  list: request('pull-requests.list', { in: none, out: snapshot, reads: true }),
  /** Der Stand des regelmäßigen Lesens für die Autopiloten (workflows/71). */
  watchState: request('pull-requests.watch-state', { in: none, out: watchState, reads: true }),
  /** Derselbe Stand, wenn er sich ändert, an die Fenster der Umgebung (workflows/76). */
  watchChanged: event('pull-requests.watch-changed', prWatchStateSchema, { role: 'state' }),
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
  /** Die bekannten Ansprüche aller offenen Ordner, ohne GitHub neu zu lesen (workflows/90). */
  claims: request('pull-requests.claims', { in: none, out: claimStands, reads: true }),
  /** Derselbe Stand, wenn er sich ändert, an jedes Fenster. */
  claimsChanged: event('pull-requests.claims-changed', claimStands, { role: 'state' }),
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
    out: v.union([v.object({ value: prSnapshotSchema }), changeRefusal])
  })
}
