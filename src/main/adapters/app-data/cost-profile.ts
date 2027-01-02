import { asObject } from '../../../shared/util/as-object'
import { callRetentionSchema, DEFAULT_CALL_RETENTION, toolDetailsSchema } from '../../../shared/costs/tool-details'
import * as v from 'valibot'
import { storedRuntimeSpansSchema } from '../../../shared/costs/runtime-spans'
import { cleanMachineLabel } from '../../../shared/costs/team-snapshot'
import { readPriceFile } from '../../../shared/costs/price-file'
import { editPrices } from '../../../shared/costs/price-edit'
import type { PathPlatform } from '../../../shared/path-containment'
import { APP_FILES, type AppData, type AppFile } from '../../ports/app-data'
import type { CostProfile, PriceWrite } from '../../ports/cost-profile'
import { writeFailure, type StoredWrite } from '../../ports/stored-content'
import { costBooks } from './cost-book-store'
import { createEpicSessions } from './epic-sessions'

type Data = Pick<AppData, 'read' | 'update'>
const idSchema = v.pipe(v.string(), v.nonEmpty(), v.maxLength(100))
const recordings = v.record(
  v.string(),
  v.strictObject({
    since: v.pipe(v.number(), v.safeInteger(), v.minValue(1)),
    generation: idSchema,
    shared: v.exactOptional(v.boolean()),
    calls: toolDetailsSchema.entries.calls
  })
)
function failureOf(write: StoredWrite) {
  const reason = writeFailure(write)
  return reason && (reason === 'unsupported-version' ? 'newer' : 'io')
}
const replace = (data: Data, file: AppFile, value: Record<string, unknown>) =>
  failureOf(data.update(file, () => value)) ?? 'stored'

export function jsonCosts(data: Data, platform: PathPlatform): CostProfile {
  return {
    callRetentionDays(root) {
      const read = data.read(APP_FILES.callRetention)
      const days = v.safeParse(callRetentionSchema, read.ok ? read.value?.[root] : undefined)
      return days.success ? days.output : DEFAULT_CALL_RETENTION
    },
    setCallRetention(root, days) {
      return !writeFailure(
        data.update(APP_FILES.callRetention, (current) => ({ ...asObject(current), [root]: days }), {
          onCorrupt: 'preserve'
        })
      )
    },
    runtimeSpans: {
      load() {
        const read = data.read(APP_FILES.runtimeSpans)
        const found = v.safeParse(storedRuntimeSpansSchema, read.ok ? read.value?.['rows'] : undefined)
        return found.success ? found.output : []
      },
      save(rows) {
        data.update(APP_FILES.runtimeSpans, () => ({ rows }), { onCorrupt: 'preserve' })
      }
    },
    recordings() {
      const read = data.read(APP_FILES.toolDetails)
      if (!read.ok) throw new Error(read.reason)
      const parsed = v.safeParse(recordings, read.value ?? {})
      if (!parsed.success) throw new Error('corrupt')
      return parsed.output
    },
    saveRecordings(value) {
      const write = data.update(APP_FILES.toolDetails, () => value, { onCorrupt: 'preserve' })
      const failure = writeFailure(write)
      if (failure) throw new Error(failure)
    },
    epics: createEpicSessions(data, platform),
    ...costBooks(data, platform),
    readPrices() {
      const read = data.read(APP_FILES.prices)
      return read.ok ? { ok: true, value: readPriceFile(read.value) } : read
    },
    editPrices(edit) {
      let result: PriceWrite = { kind: 'saved' }
      const reason = failureOf(
        data.update(APP_FILES.prices, (current) => {
          const next = editPrices(current, edit)
          if ('reason' in next) result = { kind: 'failed', reason: next.reason }
          return 'content' in next ? next.content : undefined
        })
      )
      return reason ? { kind: 'failed', reason } : result
    },
    machine() {
      const stored = data.read(APP_FILES.machineLabel)
      if (!stored.ok) return stored
      const value = stored.value
      const label = typeof value?.['label'] === 'string' ? cleanMachineLabel(value['label']) : undefined
      const id = v.safeParse(idSchema, value?.['machineId'])
      return { ok: true, value: { ...(label && { label }), ...(id.success && { machineId: id.output }) } }
    },
    saveMachine: (value) => replace(data, APP_FILES.machineLabel, { ...value }) === 'stored'
  }
}
