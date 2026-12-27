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

export function jsonSettings(data: Pick<AppData, 'read' | 'update'>): SettingsStore & SettingsSource {
  const file = APP_FILES.settings

  const isCorrupt = () => {
    const read = data.read(file)
    return !read.ok && read.reason === 'corrupt'
  }

  /** `copy`: Eine kaputte Datei bleibt liegen, bis die neue sie ersetzt. Scheitert das Schreiben, gilt sie weiter als kaputt. */
  function put(key: string, value: unknown) {
    const change = (current: unknown) => {
      // Erst hier, unter der Sperre: Vorher könnte ein zweiter Prozess die Datei noch ersetzen.
      const next: Record<string, unknown> = { ...asObject(current), ...(isCorrupt() && { [AFTER_CORRUPT]: true }) }
      if (value === undefined) delete next[key]
      else next[key] = value
      return next
    }
    const reason = writeFailure(data.update(file, change, { onCorrupt: 'copy' }))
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
    contents(versions) {
      const found: Record<string, unknown>[] = []
      for (const one of filesOf(versions)) {
        const read = data.read(one)
        if (!read.ok) return { reason: read.reason }
        if (read.value) found.push(asObject(read.value))
      }
      return found
    },
    rewrite(versions, change) {
      const kept = (current: unknown) => (isRecord(current) ? change(current) : undefined)
      const reasons = filesOf(versions).flatMap((one) => writeFailure(data.update(one, kept, { onCorrupt: 'preserve' })) ?? []) // prettier-ignore
      return reasons[0] && { reason: reasons[0] }
    }
  }
}
