/**
 * Die Textsuche (Port `TextSearch`) für Tests, von Hand bedient (suche/06): Der
 * Test meldet Treffer und das Ende, die ripgrep sonst nach unbestimmter Zeit
 * liefert. Abbrechen beendet einen Lauf wie beim echten Adapter mit
 * `complete: false`.
 */
import type { TextLineMatch } from '../../src/shared/text-search'
import type { TextSearch, TextSearchEnd, TextSearchRun } from '../../src/main/ports/text-search'

export interface FakeTextRun {
  readonly run: TextSearchRun
  /** Meldet Treffer, solange der Lauf nicht abgebrochen ist. */
  emit(...matches: TextLineMatch[]): void
  end(result?: TextSearchEnd): void
  readonly ended: boolean
}

export interface FakeTextSearch extends TextSearch {
  /** Alle Läufe in der Reihenfolge ihres Beginns. */
  readonly runs: FakeTextRun[]
}

/** Eine Trefferzeile mit einer Fundstelle `query` in `text`. */
export function lineMatch(path: string, line: number, text: string, query: string): TextLineMatch {
  const start = text.toLowerCase().indexOf(query.toLowerCase())
  return { path, line, column: start + 1, text, ranges: [{ start, end: start + query.length }] }
}

export function fakeTextSearch(): FakeTextSearch {
  const runs: FakeTextRun[] = []
  return {
    runs,
    search(run, found) {
      return new Promise<TextSearchEnd>((resolve) => {
        let ended = false
        const end = (result: TextSearchEnd = { complete: true }): void => {
          if (ended) return
          ended = true
          resolve(result)
        }
        run.signal.addEventListener('abort', () => end({ complete: false }), { once: true })
        runs.push({
          run,
          emit: (...matches) => {
            if (!ended && !run.signal.aborted) found(matches)
          },
          end,
          get ended() {
            return ended
          }
        })
      })
    }
  }
}
