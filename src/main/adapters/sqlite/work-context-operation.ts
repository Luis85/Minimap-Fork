/** Der Abgleich eines bestätigten Vorgangs beim Schreiben und beim erneuten Öffnen eines Entwurfs. */
import { createHash } from 'node:crypto'
import type { DraftInput, WorkContextRequest } from '../../ports/work-context-store'

type Op<K> = Extract<WorkContextRequest, { op: K }>

/** Der Inhalt eines Vorgangs ohne Zeitpunkt: Gleicher Inhalt ergibt dieselbe Prüfsumme. */
export function digestOf(request: Op<'create'> | Op<'update'>) {
  // Die Prüfung des Empfängers gehört nicht zum Inhalt: Eine Wiederholung trägt einen neuen Zeitpunkt.
  const { at: _at, operationId: _id, ...content } = request
  if ('as' in content) delete content.as
  // Auch der Sicherungsstand nicht: Zwischen Vorgang und Wiederholung sicherte das Fenster vielleicht noch einmal.
  if ('draftSaved' in content) delete content.draftSaved
  return createHash('sha256').update(JSON.stringify(content)).digest('hex')
}

/** Wie die Bestätigung am Port, einschließlich der damaligen Zeile. Die Vorgangs-ID allein genügt
 * nicht: Ein anderes Fenster kann denselben Entwurf inzwischen verändert haben. */
export function draftOperation(projectId: string, id: string, draft: DraftInput, at: number): Op<'update'> {
  const { operationId, base, title, titleBase, changes } = draft
  return {
    op: 'update',
    projectId,
    id,
    at,
    operationId,
    base,
    title: title?.trim(),
    titleBase: title !== undefined && titleBase !== base ? titleBase : undefined,
    changes,
    provenance: { origin: 'user' },
    draftId: draft.id
  }
}
