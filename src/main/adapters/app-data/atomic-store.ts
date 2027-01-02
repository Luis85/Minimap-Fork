import * as v from 'valibot'
import type { AtomicStore } from '../../ports/atomic-store'
import type { AppData, AppFile } from '../../ports/app-data'
import { writeFailure, type StoredFailure } from '../../ports/stored-content'

export function jsonStore<T, ExtraFailure extends StoredFailure = never>(
  data: Pick<AppData, 'read' | 'update'>,
  file: AppFile,
  schema: v.GenericSchema<unknown, T>,
  failure?: (reason: StoredFailure) => 'unavailable' | 'corrupt' | ExtraFailure
): AtomicStore<T, ExtraFailure> {
  const optional = v.optional(schema)
  function decode(raw: unknown) {
    const parsed = v.safeParse(optional, raw)
    return parsed.success ? { value: parsed.output } : ({ reason: 'corrupt' } as const)
  }
  return {
    read() {
      const current = data.read(file)
      return current.ok ? decode(current.value) : { reason: failure?.(current.reason) ?? 'unavailable' }
    },
    change(apply) {
      let result: ReturnType<AtomicStore<T>['change']> = 'unavailable'
      const written = data.update(
        file,
        (raw) => {
          const read = decode(raw)
          if ('reason' in read) {
            result = 'corrupt'
            return undefined
          }
          const next = apply(read.value)
          if (next === undefined) {
            result = 'unchanged'
            return undefined
          }
          if (!v.is(schema, next)) {
            result = 'corrupt'
            return undefined
          }
          result = 'saved'
          return next
        },
        { onCorrupt: 'preserve' }
      )
      const reason = writeFailure(written)
      return reason ? (failure?.(reason) ?? 'unavailable') : result
    }
  }
}
