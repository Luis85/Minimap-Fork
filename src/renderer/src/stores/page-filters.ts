import { defineStore } from 'pinia'
import { shallowRef } from 'vue'
import type { PageKind } from '../frame/pages'

/**
 * Welche Seiten gerade ein Filterfeld zeigen (suche/07, Q13): Board, Feature
 * Backlog und Inbox. Nur dann nimmt das Feld Strg+F; ohne Feld (leeres Board,
 * Inbox nicht geladen) öffnet die Taste die Suche mit „Sessions“. Das Feld meldet
 * sich selbst an und ab (`use-page-filter.ts`).
 */
export const usePageFiltersStore = defineStore('page-filters', () => {
  const shown = shallowRef<ReadonlyMap<PageKind, number>>(new Map())

  function change(page: PageKind, step: 1 | -1): void {
    shown.value = new Map(shown.value).set(page, Math.max(0, (shown.value.get(page) ?? 0) + step))
  }

  /** Meldet das Feld der Seite an; die Rückgabe meldet es wieder ab. */
  function show(page: PageKind): () => void {
    change(page, 1)
    let shownNow = true
    return () => {
      if (shownNow) change(page, -1)
      shownNow = false
    }
  }

  return {
    show,
    has: (page: PageKind | undefined): boolean => page !== undefined && (shown.value.get(page) ?? 0) > 0
  }
})
