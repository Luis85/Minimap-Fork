/**
 * Eine Workflow-Datei lesen, ohne Port: aus Dateiname, Text und Prüfsumme wird
 * das Dokument oder ein Grund. Eine veröffentlichte Fassung ist eingefroren,
 * ihr Name ist die Prüfsumme ihres Textes. Die Bibliothek
 * (`src/main/workflows/library.ts`) liest darüber, und das Projekt-Kit kann es
 * ohne laufende App.
 */
import { readBpmn, type BpmnMetadata } from './bpmn'
import type { WorkflowDefinition } from './model'
import { workflowPreview } from './preview'

/** Warum eine Datei kein lesbarer Workflow ist; `integrity`: Name, Text und Fassung passen nicht zusammen. */
type WorkflowFileReason = 'xml' | 'unsupported' | 'invalid' | 'integrity'

/** Der Inhalt einer gelesenen Datei. */
interface WorkflowFileDocument {
  file: string
  definition: WorkflowDefinition
  metadata: BpmnMetadata
}

/** Ob der Name eine veröffentlichte und damit unveränderliche Fassung meint. */
export const frozenName = (file: string) => file.toLowerCase().endsWith('.published.bpmn')

export const archived = (doc: WorkflowDefinition) => doc.settings?.['archived'] === true

/** Der einzige gültige Name einer veröffentlichten Fassung mit dieser Prüfsumme. */
export const publicationFile = (digest: string) => digest + '.published.bpmn'

/** `digest` ist der SHA-256 von `text` in UTF-8, klein und hex. Er entscheidet nur bei veröffentlichten Fassungen. */
export function readWorkflowFile(
  file: string,
  text: string,
  digest: string
): WorkflowFileDocument | { reason: WorkflowFileReason } {
  const frozen = frozenName(file)
  if (frozen && file !== publicationFile(digest)) return { reason: 'integrity' }
  const doc = readBpmn(text)
  if ('reason' in doc) return { reason: doc.reason === 'xml' || doc.reason === 'unsupported' ? doc.reason : 'invalid' }
  if (frozen !== (doc.definition.version !== undefined)) return { reason: 'integrity' }
  return { file, ...doc }
}

/** Die Zeile einer Liste: Kennung, Name, Fassung und Vorschau, ohne Prompts und Einstellungen. */
export function workflowSummary({
  file,
  revision,
  definition
}: Pick<WorkflowFileDocument, 'file' | 'definition'> & { revision: string }) {
  const { id, name, version } = definition
  return { file, revision, id, name, version, archived: archived(definition), preview: workflowPreview(definition) }
}
