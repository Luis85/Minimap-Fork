import type { AutopilotLocks } from '../ports/autopilot-locks'
import type { AutopilotStore } from './autopilot-store'
import type { AbsolutePath } from '../../shared/brands'
import type { AutopilotConfig } from '../../shared/autopilot/config'

/** Eine Sperre pro aktivem Wächter. Ein fremder Wächter darf auch bei gespeichertem „an“ nie starten. */
export function guardStore(store: AutopilotStore, locks: AutopilotLocks | undefined, keyOf: (path: string) => string) {
  const held = new Set<string>()
  const busy = (path: string) => !!locks && !held.has(keyOf(path)) && locks.busy(path)
  function take(path: string) {
    if (!locks || held.has(keyOf(path))) return true
    if (!locks.acquire(path)) return false
    held.add(keyOf(path))
    return true
  }
  function release(path: string) {
    if (held.delete(keyOf(path))) locks?.release(path)
  }
  function activate(path: string, on: boolean) {
    if (on) return take(path)
    release(path)
    return true
  }
  function watch(path: AbsolutePath, changed: () => void) {
    if (!locks) return
    const update = () => activate(path, store.config(path).on)
    update()
    let last = busy(path)
    if (last) changed()
    const timer = setInterval(() => {
      if (held.has(keyOf(path))) return
      const next = busy(path)
      if (next === last) return
      last = next
      update()
      changed()
    }, 2000)
    return () => {
      clearInterval(timer)
      release(path)
    }
  }
  return {
    ...store,
    watch,
    busy,
    take,
    release,
    config(path: string) {
      const config = store.config(path)
      return locks && !held.has(keyOf(path)) ? { ...config, on: false } : config
    },
    saveConfig(path: string, config: AutopilotConfig) {
      if (!activate(path, config.on) || busy(path)) return
      store.saveConfig(path, config)
    }
  }
}
