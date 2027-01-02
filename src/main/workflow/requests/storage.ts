/**
 * Die Ablage der Bitten um eine Freigabe (checks/11), in den App-Daten und nicht im Projekt: Dort ließe sich eine Bitte mit
 * dem Namen eines beliebigen Agenten hineinschreiben. Daneben steht je Workflow, welche Dateien der Mensch zuletzt freigab,
 * damit er bei der nächsten Bitte sieht, was seither anders ist. Eine Zeile, die sich nicht lesen lässt, fehlt.
 */
import * as v from 'valibot'
import { holderKeySchema } from '../../../shared/agent-api/caller'
import { REQUEST_STATES } from '../../../shared/workflows/grant-requests'
import type { WorkflowProfile } from '../../ports/workflow-profile'
import type { WorkflowSource } from '../../ports/contributed-workflows'

const text = v.pipe(v.string(), v.nonEmpty())
const time = v.pipe(v.number(), v.minValue(0))
const request = v.strictObject({
  id: text,
  environment: text,
  workflow: v.strictObject({ id: text, version: text, file: text }),
  name: v.string(),
  askers: v.pipe(v.array(v.strictObject({ holder: holderKeySchema, name: v.string() })), v.nonEmpty()),
  reason: v.string(),
  askedAt: time,
  state: v.picklist(REQUEST_STATES),
  decidedAt: v.optional(time)
})
export type StoredRequest = v.InferOutput<typeof request>
const approval = v.strictObject({
  environment: text,
  workflow: text,
  at: time,
  sources: v.array(v.strictObject({ path: text, text: v.string() }))
})
export type StoredApproval = v.InferOutput<typeof approval>

const DAY = 24 * 60 * 60_000
const DECIDED_DAYS = 7
/** So viele entschiedene Bitten und freigegebene Stände bleiben über alle Ordner. */
const MOST_DECIDED = 200
const MOST_APPROVALS = 200

const readable = <T>(schema: v.GenericSchema<unknown, T>, rows: readonly unknown[]): T[] =>
  rows.flatMap((row) => {
    const read = v.safeParse(schema, row)
    return read.success ? [read.output] : []
  })

export function createRequestStorage({ requests: store }: Pick<WorkflowProfile, 'requests'>, environment: string) {
  const here = (row: { environment: string }) => row.environment === environment

  function read() {
    const found = store.read()
    if ('reason' in found) return undefined
    const { requests = [], approvals = [] } = found.value ?? {}
    return { requests: readable(request, requests).filter(here), approvals: readable(approval, approvals).filter(here) }
  }

  /** Schreibt in einem Zug; `false`: nicht gespeichert. */
  function change(next: (own: StoredRequest[]) => StoredRequest[], approved: readonly StoredApproval[] = []): boolean {
    const saved = store.change((current) => {
      const all = readable(request, current?.requests ?? [])
      const kept = readable(approval, current?.approvals ?? [])
      const replaced = new Set(approved.map(({ workflow }) => workflow))
      const requests = [...all.filter((row) => !here(row)), ...next(all.filter(here))]
      const oldest = Date.now() - DECIDED_DAYS * DAY
      const decided = requests.filter(({ state, decidedAt = 0 }) => state !== 'open' && decidedAt >= oldest)
      const recent = new Set(decided.slice(-MOST_DECIDED))
      return {
        requests: requests.filter((row) => row.state === 'open' || recent.has(row)),
        approvals: [...kept.filter((row) => !here(row) || !replaced.has(row.workflow)), ...approved].slice(
          -MOST_APPROVALS
        )
      }
    })
    return saved === 'saved' || saved === 'unchanged'
  }
  return { read, change }
}

/** Was von einer Freigabe bleibt. */
export const approvalOf = (
  environment: string,
  workflow: string,
  sources: readonly WorkflowSource[]
): StoredApproval => ({
  ...{ environment, workflow, at: Date.now() },
  sources: sources.map(({ path, text: content }) => ({ path, text: content }))
})
