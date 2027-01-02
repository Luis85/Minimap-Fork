import { onBeforeUnmount, onMounted, ref, shallowRef, type Ref, type ShallowRef } from 'vue'
import { api } from '../app/api'
import { reportError } from '../errors/report-error'
import type { FileHit } from '../../../shared/search/file-index'
import type { SearchRequest, SearchState } from '../search/search-messages'

/** Der Index der Dateinamen, solange die Komponente steht: für `FileSearch.vue` und die Quelle „Dateien“ (suche/04). */
interface FileFeed {
  /** Der letzte Stand des Arbeits-Threads. */
  state: ShallowRef<SearchState | undefined>
  /** Der Arbeits-Thread ist ausgefallen. */
  failed: Ref<boolean>
  /** Sucht `input` im Index; die Antwort kommt als neuer `state`. */
  query(input: string): void
  /**
   * Die Treffer zu `input`, sobald alle Dateien gelesen sind. Bei Abbruch, Ausfall
   * oder Abbau leer: Wer wartet, wartet nie ewig.
   */
  find(input: string, signal: AbortSignal): Promise<readonly FileHit[]>
}

interface Waiting {
  input: string
  resolve(hits: readonly FileHit[]): void
}

/**
 * Liest die Dateien der Umgebung in einen Index im eigenen Thread
 * (`search/search.worker.ts`), bei jedem Aufbau neu. Die Liste kommt vom
 * Hauptprozess in Stücken (`api.search.onFiles`); je Fenster läuft eine, darum
 * zählen nur die Stücke mit der eigenen Kennung. Beim Abbau endet sie.
 */
export function useFileFeed(handlers: { received?(state: SearchState): void; failed?(): void } = {}): FileFeed {
  const state = shallowRef<SearchState>()
  const failed = ref(false)
  const waiting = new Set<Waiting>()
  let worker: Worker | undefined
  /** Eine Eingabe, die vor dem Thread kam. */
  let early: string | undefined
  let unsubscribe: (() => void) | undefined
  /** Trennt die Stücke dieser Liste von denen einer früheren. */
  const searchId = Date.now()

  const ask = (request: SearchRequest): void => worker?.postMessage(request)

  function settle(match: (entry: Waiting) => boolean, hits: readonly FileHit[]): void {
    for (const entry of waiting) {
      if (!match(entry)) continue
      waiting.delete(entry)
      entry.resolve(hits)
    }
  }

  function received(next: SearchState): void {
    state.value = next
    if (next.done) settle(({ input }) => input === next.input, next.hits)
    handlers.received?.(next)
  }

  function query(input: string): void {
    if (worker) ask({ kind: 'query', input })
    else early = input
  }

  function find(input: string, signal: AbortSignal): Promise<readonly FileHit[]> {
    if (failed.value || signal.aborted) return Promise.resolve([])
    return new Promise((resolve) => {
      const entry: Waiting = { input, resolve }
      waiting.add(entry)
      signal.addEventListener('abort', () => settle((other) => other === entry, []), { once: true })
      query(input)
    })
  }

  onMounted(() => {
    worker = new Worker(new URL('../search/search.worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = ({ data }: MessageEvent<SearchState>) => received(data)
    worker.onerror = (event) => {
      reportError('Arbeits-Thread der Suche', event.message)
      failed.value = true
      settle(() => true, [])
      handlers.failed?.()
    }
    unsubscribe = api.search.onFiles((chunk) => {
      if (chunk.searchId !== searchId) return
      ask({ kind: 'files', ...chunk })
    })
    api.search.start(searchId)
    if (early !== undefined) ask({ kind: 'query', input: early })
    early = undefined
  })
  onBeforeUnmount(() => {
    api.search.stop()
    unsubscribe?.()
    worker?.terminate()
    settle(() => true, [])
  })

  return { state, failed, query, find }
}
