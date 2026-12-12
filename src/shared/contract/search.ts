/** Vertrag für den Bereich Suche. */
import type { FileSearchChunk } from '../explorer'
import * as v from 'valibot'
import { event, message, none, request, schemaOf } from './define'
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

export const search = {
  markdownSuggestions: request('search.markdown-suggestions', {
    in: none,
    reads: true,
    out: v.object({
      documents: v.array(v.object({ path: v.string(), headings: v.array(v.string()) })),
      files: v.array(v.string()),
      truncated: v.boolean()
    })
  }),
  markdownPaths: request('search.markdown-paths', {
    in: none,
    reads: true,
    out: v.object({ paths: v.array(v.string()), truncated: v.boolean() })
  }),
  /**
   * Liest alle Dateien der Umgebung. Sie kommen in Stücken über `files`, darum
   * vorher dort anmelden. Eine frühere Liste dieses Fensters endet.
   */
  start: message('search.start', { in: requestId, reads: true }),
  stop: message('search.stop', { in: none, reads: true }),
  files: event('search.files', fileSearchChunk)
}
