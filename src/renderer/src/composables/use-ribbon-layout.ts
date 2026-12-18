import { computed } from 'vue'
import { ribbonAreasOf, type RibbonArea } from '../../../shared/ribbon-areas'
import { isCustomised, orderedAreas, placeArea } from '../frame/ribbon-order'
import { useSettingsStore } from '../stores/settings'

/**
 * Welche Bereiche das Ribbon zeigt und in welcher Reihenfolge (app-rahmen/77), gemerkt für
 * alle Ordner. Ribbon und Seite Einstellungen lesen und ändern beide hier. „Gehe zu“ und
 * die Kürzel bleiben davon unberührt: Ein ausgeblendeter Bereich lässt sich weiter öffnen.
 */
export function useRibbonLayout() {
  const settings = useSettingsStore()
  const order = computed(() => orderedAreas(settings.values.ribbonOrder))
  // Ein ausgeblendetes `worktrees` blendet Arbeitsstände aus, die es abgelöst haben (M15, Ticket 74).
  const hiddenAreas = computed(() => ribbonAreasOf(settings.values.ribbonHidden))
  const isHidden = (area: RibbonArea): boolean => hiddenAreas.value.includes(area)
  const visible = computed(() => order.value.filter((area) => !isHidden(area)))
  const hidden = computed(() => order.value.filter(isHidden))
  const customised = computed(() => isCustomised(order.value, hidden.value))

  function setHidden(area: RibbonArea, hide: boolean): void {
    const others = hidden.value.filter((id) => id !== area)
    settings.set('ribbonHidden', hide ? [...others, area] : others)
  }

  /** Setzt den Bereich an eine Lücke der sichtbaren (`placeArea`). */
  function place(area: RibbonArea, slot: number): void {
    const next = placeArea(order.value, visible.value, area, slot)
    if (next) settings.set('ribbonOrder', next)
  }

  function reset(): void {
    settings.set('ribbonOrder', [])
    settings.set('ribbonHidden', [])
  }

  return { order, visible, hidden, customised, isHidden, setHidden, place, reset }
}

export type RibbonLayout = ReturnType<typeof useRibbonLayout>
