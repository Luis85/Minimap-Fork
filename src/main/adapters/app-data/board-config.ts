import { normalizeConfig, withUnknownKeys } from '../../../shared/workflow/config'
import { asObject, isRecord } from '../../../shared/util/as-object'
import type { BoardConfig } from '../../ports/board-config'
import { APP_FILES, type AppData } from '../../ports/app-data'
import { usableContent } from '../../ports/stored-content'
import { saveFailure } from './save-failure'

export function jsonBoardConfig(data: AppData): BoardConfig {
  const file = APP_FILES.workflow
  const entryOf = (all: Record<string, unknown> | undefined, root: string) => {
    const entry = all?.[root]
    return isRecord(entry) ? entry : undefined
  }
  return {
    read(root, defaults) {
      const read = usableContent(data.read(file))
      if (read.reason) return read
      const entry = entryOf(read.value, root)
      return { value: entry === undefined ? defaults : normalizeConfig(entry, defaults), entry }
    },
    save(root, config, holds = () => true) {
      let held = true
      const failure = saveFailure(
        data.update(file, (raw) => {
          const all = asObject(raw)
          held = holds(entryOf(all, root))
          return held ? { ...all, [root]: withUnknownKeys({ ...config }, all[root]) } : undefined
        })
      )
      return failure ?? (held ? undefined : { reason: 'changed' })
    }
  }
}
