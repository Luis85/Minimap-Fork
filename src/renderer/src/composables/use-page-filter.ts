import { onBeforeUnmount, onMounted } from 'vue'
import type { PageKind } from '../frame/pages'
import { usePageFiltersStore } from '../stores/page-filters'

/** Das Filterfeld einer Seite meldet sich an, solange es zu sehen ist (suche/07, Q13). */
export function usePageFilter(page: PageKind): void {
  const filters = usePageFiltersStore()
  let hide: (() => void) | undefined
  onMounted(() => {
    hide = filters.show(page)
  })
  onBeforeUnmount(() => hide?.())
}
