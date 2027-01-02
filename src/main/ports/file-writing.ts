/** Schreibzugriffe des Explorers und Fassungen eines Dokuments aus Sicht des Aufrufers (dateien/94). */
import type * as v from 'valibot'
import type { CallerInEnvironment } from '../../shared/agent-api/caller'
import type { AbsolutePath } from '../../shared/brands'
import type { OutputOf, RequestEntry } from '../../shared/contract/define'
import type { explorer } from '../../shared/contract/explorer'
import type { preview } from '../../shared/contract/preview'
import type { Refused } from './environment-files'

export type FileWriting = (root: AbsolutePath, caller: CallerInEnvironment, signal?: AbortSignal) => FileWriterView

type Operation<T extends RequestEntry<v.GenericSchema, unknown>> = (
  input: v.InferOutput<T['input']>
) => Promise<OutputOf<T> | Refused<'outside' | 'credential-file'>>

export interface FileWriterView {
  save: Operation<typeof preview.save>
  saveDocumentImage: Operation<typeof preview.saveDocumentImage>
  exportDiagram: Operation<typeof preview.exportDiagram>
  saveReviewNote: Operation<typeof preview.saveReviewNote>
  markdownHistory: Operation<typeof preview.markdownHistory>
  delete: Operation<typeof explorer.delete>
}
