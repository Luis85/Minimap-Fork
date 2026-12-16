/**
 * Ersatz des Ports `AppTray` (app-rahmen/78): merkt sich die Aktionen und jeden
 * gemeldeten Zustand. Mit `available: false` hat das System keinen Statusbereich.
 */
import type { AppTray, AppTrayActions, AppTrayState } from '@src/main/ports/app-tray'

export function fakeAppTray({ available = true }: { available?: boolean } = {}) {
  const fake = {
    /** Die Aktionen des zuletzt angelegten Symbols. */
    actions: undefined as AppTrayActions | undefined,
    created: 0,
    disposed: 0,
    states: [] as AppTrayState[],
    last: (): AppTrayState | undefined => fake.states.at(-1),
    port: ((actions) => {
      fake.created++
      if (!available) return undefined
      fake.actions = actions
      return {
        update: (state) => void fake.states.push(state),
        dispose: () => void fake.disposed++
      }
    }) satisfies AppTray
  }
  return fake
}
