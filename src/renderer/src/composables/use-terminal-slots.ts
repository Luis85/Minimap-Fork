import { shallowReactive } from 'vue'

/**
 * Die Stellen, an denen die Terminals der Umgebung hängen (`EnvironmentTerminals.vue`):
 * auf den Kacheln von Sessions und Shells und in den Feldern der Anordnung. Aus
 * `EnvironmentView.vue` gelöst (app-rahmen/65).
 */
export function useTerminalSlots() {
  /** Nach der ID der Session die Stelle auf ihrer Kachel für das Terminal (`SessionTile.vue`). */
  const tileSlots = shallowReactive(new Map<string, HTMLElement>())
  /** Nach der ID des Feldes die Stelle für sein Terminal (`LayoutPane.vue`). */
  const paneStages = shallowReactive(new Map<string, HTMLElement>())
  /** Nach der Nummer der Shell die Stelle auf ihrer Kachel (`ShellTile.vue`, terminal/42). */
  const shellSlots = shallowReactive(new Map<string, HTMLElement>())

  function setSlot(slots: Map<string, HTMLElement>, key: string, slot: HTMLElement | undefined): void {
    if (slot) slots.set(key, slot)
    else slots.delete(key)
  }

  return { tileSlots, paneStages, shellSlots, setSlot }
}
