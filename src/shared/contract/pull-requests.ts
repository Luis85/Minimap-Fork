import { workflowRequest, workflowReport } from '../pr-actions'
import * as v from 'valibot'
import {
  personalTargetSchema,
  prActionSchema,
  prCreateSchema,
  prInspectionSchema,
  prReasons,
  prSnapshotSchema,
  pullRequestSchema
} from '../pull-requests'
import { none, nothing, request } from './define'

const refusal = v.object({ reason: v.picklist(prReasons) })
const snapshot = v.union([v.object({ value: prSnapshotSchema }), refusal])
/** So nennt ein Fenster einen Abruf, den es abbrechen will. */
const call = v.pipe(v.number(), v.safeInteger())
export const pullRequests = {
  workflows: request('pull-requests.workflows', {
    in: workflowRequest,
    out: v.union([v.object({ value: workflowReport }), refusal])
  }),
  personal: request('pull-requests.personal', {
    in: none,
    out: v.union([v.object({ value: personalTargetSchema }), refusal])
  }),
  list: request('pull-requests.list', { in: none, out: snapshot, reads: true }),
  create: request('pull-requests.create', {
    in: prCreateSchema,
    out: v.union([v.object({ value: pullRequestSchema }), refusal])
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
    out: snapshot
  })
}
