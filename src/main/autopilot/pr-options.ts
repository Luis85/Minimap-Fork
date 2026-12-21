import * as v from 'valibot'
import {
  prOptionsSchema,
  prDefaults,
  type PrOptionResult,
  type PrOptionRequest
} from '../../shared/autopilot/pr-options'
import type { AppData } from '../ports/app-data'

const file = 'extension-data/pull-requests/settings.json'
const policySchema = v.object({
  revision: v.pipe(v.number(), v.safeInteger(), v.minValue(0)),
  project: prOptionsSchema,
  contexts: v.record(v.string(), prOptionsSchema),
  requests: v.record(v.string(), prOptionsSchema)
})
type Policy = v.InferOutput<typeof policySchema>
function decode(value: unknown) {
  if (value === undefined) return { revision: 0, project: prDefaults, contexts: {}, requests: {} }
  const parsed = v.safeParse(policySchema, value)
  return parsed.success ? parsed.output : undefined
}
function snapshot(data: Policy, id: string, contextId: string | null): PrOptionResult {
  return {
    value: {
      revision: data.revision,
      contextId,
      project: data.project,
      context: contextId ? (data.contexts['context:' + contextId] ?? null) : null,
      pr: data.requests['pr:' + id] ?? null
    }
  }
}
export function readOptions(appData: AppData, project: string, id: string, contextId: string | null): PrOptionResult {
  const loaded = appData.readChecked(file)
  const value = loaded.ok ? decode(loaded.value?.[project]) : undefined
  return value ? snapshot(value, id, contextId) : { reason: 'unavailable' }
}
function change(data: Policy, action: PrOptionRequest) {
  const { scope, options, contextId, id } = action
  if (scope === 'project') data.project = options ?? prDefaults
  else {
    const values = scope === 'context' ? data.contexts : data.requests
    const key = scope === 'context' ? 'context:' + contextId : 'pr:' + id
    if (options) values[key] = options
    else delete values[key]
  }
  data.revision++
}
export function writeOptions(appData: AppData, project: string, action: PrOptionRequest): PrOptionResult {
  if (action.scope === 'context' && !action.contextId) return { reason: 'unavailable' }
  let result: PrOptionResult = { reason: 'unavailable' }
  appData.update(
    file,
    (raw) => {
      const all = v.safeParse(v.record(v.string(), v.unknown()), raw ?? {})
      if (!all.success) return
      const current = decode(all.output[project])
      if (!current) return
      if (current.revision !== action.revision) {
        result = { reason: 'stale' }
        return
      }
      change(current, action)
      result = snapshot(current, action.id, action.contextId)
      return { ...all.output, [project]: current }
    },
    { onCorrupt: 'preserve' }
  )
  return result
}
