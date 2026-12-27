import { readSettings } from '../../../shared/settings'
import { asObject, isRecord } from '../../../shared/util/as-object'
import { APP_FILES, type AppData, type AppFile } from '../../ports/app-data'
import type { SettingsSource, SettingsStore } from '../../ports/settings-store'
import { writeFailure } from '../../ports/stored-content'

/**
 * Diese Datei trat an die Stelle einer kaputten (app-rahmen/133). Ohne die Marke läse der Umzug beim nächsten Start aus
 * ihr, dass der Nutzer nie etwas abgeschaltet hatte.
 */
const AFTER_CORRUPT = '$afterCorrupt'

export function jsonSettings(data: Pick<AppData, 'read' | 'setKey' | 'update'>): SettingsStore & SettingsSource {
  const file = APP_FILES.settings

  function put(key: string, value: unknown) {
    const before = data.read(file)
    const written =
      !before.ok && before.reason === 'corrupt'
        ? data.update(file, () => ({ [AFTER_CORRUPT]: true, [key]: value }))
        : data.setKey(file, key, value)
    const reason = writeFailure(written)
    return reason && { reason }
  }

  const filesOf = (versions: readonly number[]): AppFile[] => [
    file,
    ...versions.map((version) => `settings-before-${version}.json` as const)
  ]

  return {
    load() {
      const read = data.read(file)
      return read.ok ? readSettings(read.value ?? {}) : { reason: read.reason }
    },
    save: ({ key, value }) => put(key, value),
    stored() {
      const read = data.read(file)
      if (!read.ok) return { reason: read.reason }
      return { values: read.value, ...(read.value?.[AFTER_CORRUPT] === true && { replaced: true as const }) }
    },
    backUp(version, without = (content) => content) {
      const read = data.read(file)
      if (!read.ok) return { reason: read.reason }
      const keep = (current: unknown) => (current === undefined ? without(read.value ?? {}) : undefined)
      const reason = writeFailure(data.update(`settings-before-${version}.json`, keep, { onCorrupt: 'preserve' }))
      return reason && { reason }
    },
    put,
    contents: (versions) =>
      filesOf(versions).flatMap((one) => {
        const read = data.read(one)
        return read.ok && read.value ? [asObject(read.value)] : []
      }),
    rewrite(versions, change) {
      const kept = (current: unknown) => (isRecord(current) ? change(current) : undefined)
      const reasons = filesOf(versions).flatMap((one) => writeFailure(data.update(one, kept, { onCorrupt: 'preserve' })) ?? []) // prettier-ignore
      return reasons[0] && { reason: reasons[0] }
    }
  }
}
