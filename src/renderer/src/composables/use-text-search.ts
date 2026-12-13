import { api } from '../app/api'
import type { TextSourceInput } from '../search/sources/text'

/**
 * Die Textsuche im Hauptprozess für die Quelle „Text“ (suche/06): `search.textStart`
 * mit eigener Nummer, die Stücke über `search.text`, bis eines `done` hat. Bricht
 * die Suche ab (neue Eingabe, Suche zu), endet sie auch im Hauptprozess.
 */
export function useTextSearchRun(): TextSourceInput['run'] {
  // Die Nummern steigen; ein Stück einer älteren Suche passt so zu keiner neuen.
  let last = Date.now()
  return (query, signal, found) =>
    new Promise((resolve) => {
      if (signal.aborted) return resolve({})
      const searchId = ++last
      const finish = (end: Awaited<ReturnType<TextSourceInput['run']>>): void => {
        unsubscribe()
        signal.removeEventListener('abort', stop)
        resolve(end)
      }
      const stop = (): void => {
        api.search.textStop()
        finish({})
      }
      const unsubscribe = api.search.onText((chunk) => {
        if (chunk.searchId !== searchId) return
        if (chunk.matches.length) found(chunk.matches)
        if (chunk.done) finish({ failure: chunk.failure, truncated: chunk.truncated })
      })
      signal.addEventListener('abort', stop, { once: true })
      api.search.textStart({ searchId, query })
    })
}
