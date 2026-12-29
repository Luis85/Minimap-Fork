import { defineStore } from 'pinia'
import { getCurrentInstance, nextTick, onBeforeUnmount, onMounted, shallowReactive, watch } from 'vue'

interface Surface {
  /** Enthält eine Fläche Bezüge zu einem Arbeitsordner, muss auch dieser Baum geprüft werden. */
  root?: string | undefined
  paths?: readonly string[]
}

/** Auch eine Fläche ohne bekannte Pfade zählt bei der Aufnahme als weitere mögliche Dateiquelle. */
export const useShownSurfacesStore = defineStore('shown-surfaces', () => {
  const surfaces = shallowReactive(new Map<symbol, Surface>())
  const privateSurfaces = shallowReactive(new Set<symbol>())
  return { surfaces, privateSurfaces }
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

/**
 * Sperrt die Aufnahme schon vor dem Einhängen. Bei einer Ausblendanimation kann das Wurzelelement
 * nach dem Abbau der Komponente im Dokument bleiben. Erst nach dem Entfernen zwei neue Bilder
 * abwarten, ohne Zeitgrenze. Jedes Öffnen hat seine eigene Sperre, auch beim sofortigen Wiederöffnen.
 */
export function usePrivateShownSurface(): void {
  const { privateSurfaces } = useShownSurfacesStore()
  const id = Symbol()
  privateSurfaces.add(id)
  onBeforeUnmount(() => {
    const element = getCurrentInstance()?.vnode.el
    if (!(element instanceof Node)) return
    void nextTick(() => afterRemoval(element, () => privateSurfaces.delete(id)))
  })
}

function afterRemoval(element: Node, release: () => void): void {
  if (element.isConnected) {
    requestAnimationFrame(() => afterRemoval(element, release))
    return
  }
  requestAnimationFrame(() => requestAnimationFrame(release))
}
