/** Vertrag für den Bereich Suche. */
import type { FileSearchChunk } from '../explorer'
import { TEXT_SEARCH_FAILURES, TEXT_SEARCH_LIMITS, type TextSearchChunk } from '../text-search'
import * as v from 'valibot'
import { event, message, none, schemaOf } from './define'
import { requestId } from './values'

const fileSearchChunk = schemaOf<FileSearchChunk>()(
  v.object({
    searchId: v.number(),
    files: v.array(v.string()),
    done: v.boolean(),
    truncated: v.boolean(),
    unreadable: v.number()
  })
)

const textRange = v.object({ start: v.number(), end: v.number() })

const textSearchChunk = schemaOf<TextSearchChunk>()(
  v.object({
    searchId: v.number(),
    matches: v.array(
      v.object({
        path: v.string(),
        line: v.number(),
        column: v.number(),
        text: v.string(),
        ranges: v.array(textRange)
      })
    ),
    done: v.boolean(),
    truncated: v.boolean(),
    failure: v.optional(v.picklist(TEXT_SEARCH_FAILURES))
  })
)

const textSearchStart = v.object({
  searchId: requestId,
  query: v.pipe(v.string(), v.minLength(1), v.maxLength(TEXT_SEARCH_LIMITS.queryLength))
})

export const search = {
  /**
   * Liest alle Dateien der Umgebung. Sie kommen in Stücken über `files`, darum
   * vorher dort anmelden. Eine frühere Liste dieses Fensters endet.
   */
  start: message('search.start', { in: requestId, reads: true }),
  stop: message('search.stop', { in: none, reads: true }),
  files: event('search.files', fileSearchChunk),
  /**
   * Durchsucht die Inhalte der Dateien der Umgebung (suche/06). Die Treffer
   * kommen in Stücken über `text`, darum vorher dort anmelden. Eine frühere
   * Textsuche dieses Fensters endet.
   */
  textStart: message('search.text-start', { in: textSearchStart, reads: true }),
  textStop: message('search.text-stop', { in: none, reads: true }),
  text: event('search.text', textSearchChunk)
}
