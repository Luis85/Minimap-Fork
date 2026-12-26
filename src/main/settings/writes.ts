import type { SettingChange, SettingKey } from '../../shared/settings'
import type { SettingsStore } from '../ports/settings-store'
import type { Logger } from '../ports/logger'

/** Der erste Auftrag beginnt sofort. Nur bei asynchronem Speichern entsteht eine Warteschlange. */
export function settingsWrites(store: SettingsStore, log: Pick<Logger, 'error'>) {
  let pending: Promise<void> | undefined
  let closed = false
  /** Schlüssel, deren letzte Änderung nicht im Speicher ankam. */
  const unsaved = new Set<SettingKey>()
  function report(key: SettingKey, result: Awaited<ReturnType<SettingsStore['save']>>) {
    if (result) log.error('settings.write', result.reason)
    if (result) unsaved.add(key)
    else unsaved.delete(key)
  }
  function save(change: SettingChange) {
    const { key } = change
    const result = store.save(change)
    if (result instanceof Promise)
      return result.then(
        (saved) => report(key, saved),
        () => report(key, { reason: 'io' })
      )
    report(key, result)
    return undefined
  }
  function write(change: SettingChange) {
    if (closed) return
    const copy = structuredClone(change)
    const next = pending ? pending.then(() => save(copy)) : save(copy)
    if (!next) return
    pending = next
    void next.then(() => {
      if (pending === next) pending = undefined
    })
  }
  return {
    write,
    /** Kam die letzte Änderung an? Speichert der Speicher später, gilt sie bis zu seiner Antwort als angekommen. */
    saved: (key: SettingKey): boolean => !unsaved.has(key),
    shutdown() {
      closed = true
      return pending
    }
  }
}
