import { computed, nextTick, onScopeDispose, ref, shallowRef, watch, type Ref } from 'vue'
import { reportError } from '../errors/report-error'
import {
  browseGroups,
  emptyGroups,
  flatHits,
  groupResults,
  parseQuery,
  showsRecent,
  sourcesFor,
  tabsFor,
  withTab,
  type OpenMode,
  type SearchFailure,
  type SearchHit,
  type SearchTab,
  type SourceId
} from '../search/app-search'
import { steppedIndex } from '../search/app-search-keys'
import { rememberedEnter } from '../search/remembered-enter'
import { textStatus } from '../search/text-status'
import { useDialogsStore } from '../stores/dialogs'
import { useSearchSources } from './use-search-sources'

/**
 * Der Stand der Suche im Overlay (suche/02): Eingabe, Reiter, die Treffer je
 * Quelle und die Markierung. Jede neue Eingabe bricht die vorige Suche ab; jede
 * Quelle meldet ihre Treffer, sobald sie sie hat.
 */
export function useAppSearch(initialTab: SearchTab) {
  const dialogs = useDialogsStore()
  const { sources, inEnvironment, quick, recent, noteOpened } = useSearchSources()
  const input = ref('')
  const tabs = computed(() => tabsFor(inEnvironment.value))
  const chosenTab = ref<SearchTab>(tabs.value.includes(initialTab) ? initialTab : 'all')
  const parsed = computed(() => parseQuery(input.value, chosenTab.value, tabs.value))
  const results = shallowRef<ReadonlyMap<SourceId, readonly SearchHit[]>>(new Map())
  /** Quellen, deren Treffer zur Eingabe noch fehlen. */
  const pending = ref(0)
  /** Quellen, die zur Eingabe ausfielen (Text ohne ripgrep, suche/06). */
  const failedSources = shallowRef<ReadonlyMap<SourceId, SearchFailure>>(new Map())
  /** Die Textsuche fand mehr, als sie liefert (suche/06). */
  const textTruncated = ref(false)
  const highlighted = ref(0)
  let controller: AbortController | undefined
  /** Zählt die Suchen; gestreamte Treffer derselben Suche lassen die Markierung am gewählten Treffer. */
  let run = 0
  /** Enter kam, bevor es Treffer zur Eingabe gab (suche/04): so öffnet es, sobald einer da ist. */
  let enterMode: OpenMode | undefined

  /**
   * Ohne Eingabe fragt die Suche unter „Alle“ keine Quelle (Q4) und unter „Dateien“
   * nicht den Index: Dort steht nur, was zuletzt verwendet wurde (Klickdummy).
   */
  const browsing = computed(() => !parsed.value.query && (parsed.value.tab === 'all' || parsed.value.tab === 'files'))

  watch(
    [() => parsed.value.tab, () => parsed.value.query, sources, browsing],
    ([tab, query, all, idle]) => {
      controller?.abort()
      run++
      enterMode = undefined
      controller = new AbortController()
      const { signal } = controller
      highlighted.value = 0
      results.value = new Map()
      failedSources.value = new Map()
      textTruncated.value = false
      const asked = idle ? [] : sourcesFor(tab, all)
      pending.value = asked.length
      for (const source of asked) {
        const settle = (hits: readonly SearchHit[]): void => {
          if (signal.aborted) return
          results.value = new Map(results.value).set(source.id, hits)
          pending.value--
        }
        const failed = (error: unknown): void => {
          reportError(`Suche: Quelle ${source.id}`, error)
          settle([])
        }
        // Gestreamt (Text, suche/06): Treffer bis jetzt, oder die Quelle fiel aus.
        const progress = {
          partial: (hits: readonly SearchHit[]): void => {
            if (!signal.aborted) results.value = new Map(results.value).set(source.id, hits)
          },
          failed: (reason: SearchFailure): void => {
            if (!signal.aborted) failedSources.value = new Map(failedSources.value).set(source.id, reason)
          },
          truncated: (): void => {
            if (!signal.aborted) textTruncated.value = true
          }
        }
        try {
          const found = source.search(query, signal, progress)
          if (Array.isArray(found)) settle(found)
          else void Promise.resolve(found).then(settle, failed)
        } catch (error) {
          failed(error)
        }
      }
    },
    { immediate: true }
  )
  // Schließt die Suche, endet auch eine laufende Textsuche im Hauptprozess.
  onScopeDispose(() => controller?.abort())

  const groups = computed(() => {
    const { tab, query: asked } = parsed.value
    if (asked) return groupResults(tab, results.value)
    if (tab === 'all') return emptyGroups({ quick: quick(), recent: recent() })
    return showsRecent(tab) ? browseGroups(tab, recent(), results.value) : groupResults(tab, results.value)
  })
  const hits = computed(() => flatHits(groups.value))
  /** Im Reiter „Text“ (suche/06): was unter den Treffern steht; sonst nichts. */
  const text = computed(() =>
    parsed.value.tab === 'text'
      ? textStatus({
          query: parsed.value.query,
          busy: pending.value > 0,
          failed: failedSources.value.get('text'),
          truncated: textTruncated.value,
          groups: groups.value
        })
      : undefined
  )
  const noMatch = computed(() =>
    text.value ? text.value.kind === 'none' : !!parsed.value.query && !pending.value && !hits.value.length
  )

  // Kommen Treffer gestreamt dazu (Text, suche/06), auch vor dem markierten, bleibt die Markierung bei ihm.
  let listedRun = run
  watch(hits, (list, before) => {
    if (listedRun !== run) {
      listedRun = run
      return
    }
    const marked = before[highlighted.value]
    const at = marked ? list.findIndex(({ source, id }) => source === marked.source && id === marked.id) : -1
    if (at >= 0) highlighted.value = at
  })

  watch([hits, pending], ([list, waiting]) => {
    const next = rememberedEnter(enterMode !== undefined, list.length, waiting)
    if (next === 'wait' || next === 'none') return
    const mode = enterMode!
    enterMode = undefined
    if (next === 'open') void open(list[highlighted.value], mode)
  })

  function move(step: number): void {
    highlighted.value = steppedIndex(hits.value.length, highlighted.value, step)
  }

  function chooseTab(tab: SearchTab): void {
    const next = withTab(input.value, tab, tabs.value)
    input.value = next.input
    chosenTab.value = next.tab
  }

  /**
   * Mod+P und Mod+F bei offener Suche (suche/02, Entscheidung 2026-12-13): eine neue
   * Suche im Reiter, die Eingabe ist leer. Strg+Tab und ein Klick auf den Reiter
   * behalten sie (`chooseTab`). Auf der Startseite gibt es die Reiter nicht.
   */
  function startOver(tab: SearchTab): void {
    if (!tabs.value.includes(tab)) return
    input.value = ''
    chooseTab(tab)
  }

  // Mod+P als Befehl des Menüs, `/` und Mod+F von außen: Der Dialog-Store bittet um einen Reiter.
  watch(
    () => dialogs.open,
    (shown, before) => {
      if (shown === before || shown?.kind !== 'app-search' || before?.kind !== 'app-search') return
      startOver(shown.tab)
    }
  )

  /** Schließt die Suche und öffnet dann den Treffer: Der Fokus ist dann schon zurück. „Alle …“ wechselt den Reiter. */
  async function open(hit: SearchHit | undefined, mode: OpenMode): Promise<void> {
    if (hit?.more) return chooseTab(hit.more)
    if (!hit && pending.value) enterMode = mode
    const source = hit && sources.value.find(({ id }) => id === hit.source)
    if (!hit || !source) return
    dialogs.close('app-search')
    await nextTick()
    source.open(hit, mode === 'beside' && hit.beside ? 'beside' : 'here')
    noteOpened(hit)
  }

  return {
    input: input as Ref<string>,
    tabs,
    tab: computed(() => parsed.value.tab),
    groups,
    hits,
    highlighted,
    noMatch,
    text,
    query: computed(() => parsed.value.query),
    inEnvironment,
    move,
    chooseTab,
    startOver,
    open
  }
}
