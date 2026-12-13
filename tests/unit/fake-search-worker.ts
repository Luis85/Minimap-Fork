import type { SearchRequest, SearchState } from '../../src/renderer/src/search/search-messages'

/**
 * Der Arbeits-Thread der Dateisuche (`search.worker.ts`) im Test: Er merkt sich,
 * was die Oberfläche schickt, und antwortet nur, wenn der Test `reply` ruft.
 * `setup-dom.ts` setzt ihn für jeden Test, damit die Suche in einer Umgebung
 * auch ohne eigenen Ersatz aufgeht.
 */
export class FakeSearchWorker {
  static all: FakeSearchWorker[] = []
  readonly posted: SearchRequest[] = []
  onmessage: ((event: MessageEvent<SearchState>) => void) | null = null
  onerror: ((event: ErrorEvent) => void) | null = null
  terminated = false
  constructor() {
    FakeSearchWorker.all.push(this)
  }
  postMessage(request: SearchRequest): void {
    this.posted.push(request)
  }
  terminate(): void {
    this.terminated = true
  }
  /** Antwortet mit einem Stand der Suche; ohne Angabe fertig und ohne Treffer. */
  reply(state: Partial<SearchState> & Pick<SearchState, 'input'>): void {
    this.onmessage?.({
      data: { hits: [], more: false, done: true, truncated: false, unreadable: 0, ...state }
    } as MessageEvent<SearchState>)
  }
  /** Der Thread fällt aus. */
  fail(message = 'kaputt'): void {
    this.onerror?.({ message } as ErrorEvent)
  }
}
