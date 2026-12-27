import type { SettingChange, SettingKey } from '../../shared/settings'
import type { SettingCaller, SettingsStore } from '../ports/settings-store'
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
  function save(change: SettingChange, caller?: SettingCaller) {
    const { key } = change
    const result = store.save(change, caller)
    if (result instanceof Promise)
      return result.then(
        (saved) => report(key, saved),
        () => report(key, { reason: 'io' })
      )
    report(key, result)
    return undefined
  }
  function write(change: SettingChange, caller?: SettingCaller) {
    if (closed) return
    const copy = structuredClone(change)
    const next = pending ? pending.then(() => save(copy, caller)) : save(copy, caller)
    if (!next) return
    pending = next
    void next.then(() => {
      if (pending === next) pending = undefined
    })
  }
  return {
    write,
    /** Die Änderung kam nicht an, ohne dass es jemand versuchte. */
    fail: (key: SettingKey, reason: 'io'): void => report(key, { reason }),
    /** Nichts steht mehr aus: Es gilt, was gespeichert ist. */
    settle: (key: SettingKey): void => report(key, undefined),
    /** Kam die letzte Änderung an? Speichert der Speicher später, gilt sie bis zu seiner Antwort als angekommen. */
    saved: (key: SettingKey): boolean => !unsaved.has(key),
    shutdown() {
      closed = true
      return pending
    }
  }
}
