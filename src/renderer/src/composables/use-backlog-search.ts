import { computed } from 'vue'
import { searchBacklog, searchEpic, type BacklogInput, type EpicCard } from '../../../shared/workflow/backlog'
import type { AttentionCounts } from '../../../shared/workflow/board'
import type { Feature } from '../../../shared/workflow/model'
import { shownFeatures } from '../workflow/feature-list'
import { useMessages } from './use-i18n'

/** Was die Suche im Feature Backlog liest und wohin ein Treffer führt; die Liste reicht Stores herein. */
interface BacklogSearchSources {
  /** Der Suchbegriff, wie er im Feld steht (`navigation.featureQuery`). */
  query: () => string
  input: () => BacklogInput
  /** Das geöffnete Epic, sonst `undefined`. */
  openCard: () => EpicCard | undefined
  /** Es gibt Epics: Die Übersicht zeigt ihre Karten. */
  epicMode: () => boolean
  /** Die sichtbaren Features (`visibleFeatures`). */
  visible: () => readonly Feature[]
  attentionOf: (id: string) => AttentionCounts
  showEpic: (id: string) => void
  showBoard: (id: string) => void
}

/**
 * Die Suche im Feature Backlog (aus FeatureList.vue gezogen, technik/249): ohne Epics eine flache
 * Liste nach Dringlichkeit (`plain`), mit Epics Epic-Karten und Features (`found`), auf der Seite
 * eines Epics nur seine Features (`inEpic`). Dazu die Überschrift der Liste, die Beschriftung der
 * Suche und Enter, das den ersten Treffer öffnet.
 */
export function useBacklogSearch(sources: BacklogSearchSources) {
  const t = useMessages()
  /** Der Suchbegriff ohne Leerzeichen am Rand, so wie ihn „passt zu …“ nennt. */
  const query = computed(() => sources.query().trim())
  const searching = computed(() => query.value !== '')
  const plain = computed(() => shownFeatures(sources.visible(), sources.query(), sources.attentionOf))
  const found = computed(() => searchBacklog(sources.input(), sources.query()))
  const inEpic = computed(() => {
    const card = sources.openCard()
    return card ? searchEpic(card, sources.query()) : []
  })

  /** Enter in der Suche öffnet den ersten Treffer. */
  function openFirst(): void {
    if (sources.openCard()) {
      const first = inEpic.value[0]
      if (first) sources.showBoard(first.id)
    } else if (sources.epicMode()) {
      const [epic] = found.value.epics
      const [first] = found.value.features
      if (epic) sources.showEpic(epic.id)
      else if (first) sources.showBoard(first.id)
    } else {
      const first = plain.value[0]
      if (first) sources.showBoard(first.id)
    }
  }

  /** Über der Liste: beim Suchen die Treffer, sonst (nur für Screenreader) die Zahl der Features. */
  const listHeading = computed(() => {
    const words = t.value.workflow.features
    const card = sources.openCard()
    if (card) return searching.value ? words.epics.shownInEpic(inEpic.value.length) : words.count(card.members.length)
    const visible = sources.visible().length
    if (!searching.value) return words.count(visible)
    return sources.epicMode()
      ? words.epics.hits(found.value.epics.length, found.value.features.length)
      : words.shown(plain.value.length, visible)
  })
  const searchLabel = computed(() => {
    const words = t.value.workflow.features.epics
    return sources.openCard() ? words.searchEpic : sources.epicMode() ? words.searchAll : undefined
  })

  return { query, searching, plain, found, inEpic, openFirst, listHeading, searchLabel }
}
