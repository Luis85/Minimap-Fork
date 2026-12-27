import { readSettings } from '../../../shared/settings'
import { APP_FILES, type AppData } from '../../ports/app-data'
import type { SettingsSource, SettingsStore } from '../../ports/settings-store'
import { writeFailure } from '../../ports/stored-content'

export function jsonSettings(data: Pick<AppData, 'read' | 'setKey' | 'update'>): SettingsStore & SettingsSource {
  return {
    load() {
      const read = data.read(APP_FILES.settings)
      return read.ok ? readSettings(read.value ?? {}) : { reason: read.reason }
    },
    save({ key, value }) {
      const reason = writeFailure(data.setKey(APP_FILES.settings, key, value))
      return reason && { reason }
    },
    stored() {
      const read = data.read(APP_FILES.settings)
      return read.ok ? { values: read.value } : { reason: read.reason }
    },
    backUp(version, part) {
      const read = data.read(APP_FILES.settings)
      if (!read.ok) return { reason: read.reason }
      const keep = (current: unknown) => (current === undefined ? part(read.value ?? {}) : undefined)
      const reason = writeFailure(data.update(`settings-before-${version}.json`, keep, { onCorrupt: 'preserve' }))
      return reason && { reason }
    }
  }
}
