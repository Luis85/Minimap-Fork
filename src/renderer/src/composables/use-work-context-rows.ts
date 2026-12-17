import { computed, ref } from 'vue'
import { useViewStore } from '../stores/view'
import { useWorkContextsStore } from '../stores/work-contexts'
import { formatWhen } from '../util/format'
import { plainFacts, workContextRows, type StateFilter } from '../work-contexts/list'
import { useMessages } from './use-i18n'

/**
 * Die Zeilen der Arbeitsstände mit Suche und Zustandsfilter (M15, Ticket 53), für die
 * Seitenleiste und die Übersicht im Hauptbereich. Der offene Stand ist der im Editor.
 */
export function useWorkContextRows() {
  const contexts = useWorkContextsStore()
  const view = useViewStore()
  const t = useMessages()
  const query = ref('')
  const state = ref<StateFilter>('all')
  const current = computed(() => (view.view.kind === 'workContext' ? view.view.id : undefined))
  const rows = computed(() => {
    const texts = t.value.workContexts
    return workContextRows(contexts.contexts, { query: query.value, state: state.value }, plainFacts(current.value), {
      states: texts.states,
      links: texts.links,
      noLinks: texts.noLinks,
      changed: texts.changed,
      when: formatWhen
    })
  })
  const total = computed(() => contexts.contexts.length)
  return { query, state, rows, total }
}
