import { defineStore } from 'pinia'
import { onMounted, shallowReactive, watch } from 'vue'

interface Surface {
  /** Enthält eine Fläche Bezüge zu einem Arbeitsordner, muss auch dieser Baum geprüft werden. */
  root?: string | undefined
  paths?: readonly string[]
}

/** Auch eine Fläche ohne bekannte Pfade zählt bei der Aufnahme als weitere mögliche Dateiquelle. */
export const useShownSurfacesStore = defineStore('shown-surfaces', () => {
  const surfaces = shallowReactive(new Map<symbol, Surface>())
  return { surfaces }
})

/** Nur das eingehängte Fenster zählt. Auch sehr kurze Änderungen zwischen zwei Bildern melden. */
export function useShownSurface(read: () => Surface | undefined): void {
  onMounted(() => {
    const { surfaces } = useShownSurfacesStore()
    const id = Symbol()
    watch(
      read,
      (surface, _, cleanup) => {
        if (!surface) return
        surfaces.set(id, surface)
        cleanup(() => {
          surfaces.delete(id)
        })
      },
      { immediate: true, flush: 'sync' }
    )
  })
}
