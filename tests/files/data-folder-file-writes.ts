/** Prüft die Schreiboperationen samt lokalen Fassungen an einem geschützten Dokument (dateien/94). */
import { jsonEditor } from '@src/main/adapters/app-data/editor-profile'
import { sha1OfBytes } from '@src/main/adapters/node-hash'
import { memoryAppData } from '../fakes/app-data'
import { writingOver } from '../fakes/file-writing'
import { writeExamples } from '../support/file-examples'
import type { gateOver, OperationRow } from './data-folder-operations'
import { SECRET_NAME, SECRET_TEXT } from './data-folder-world'

const document = `docs/${SECRET_NAME}.md`
type Operation = keyof ReturnType<typeof writeExamples>

export function fileWriteRows(over: typeof gateOver): Record<string, OperationRow> {
  function row(operation: Operation, kind?: string): OperationRow {
    return {
      files: 'rule',
      probe: () => ({
        stored: { [document]: SECRET_TEXT },
        // Auch ein offener Verweis ist für diese Operationen gesperrt. Beide Fälle prüft file-writes.platform.test.ts.
        situations: ['above', 'inside'],
        // Anlegen darf nur der Mensch bzw. ein externer Client. Statuswechsel prüft file-writes.platform.test.ts.
        callers: operation === 'files.save-review-note' ? ['external'] : ['external', 'minimap-agent'],
        async call(world, caller) {
          const path = world.entry(document)
          const profile = memoryAppData()
          const editor = jsonEditor(profile.appData)
          const fileWriting = writingOver(world.files, { editor })
          const owner = fileWriting(world.environment, { kind: 'owner', environment: world.environment })
          const seed = await owner.markdownHistory({ action: 'name', path, name: SECRET_NAME, text: SECRET_TEXT })
          if ('reason' in seed) throw new Error(seed.reason)
          const examples = writeExamples(path, seed.entries[0]!.id)
          const input = {
            ...examples[operation],
            ...(kind && { kind }),
            ...(operation === 'files.save' && { expectedHash: sha1OfBytes(Buffer.from(SECRET_TEXT)) })
          }
          const before = JSON.stringify([...profile.files])
          const gate = over(world, { fileWriting })
          const { answer } = await gate.answer(operation, input, caller === 'external' ? caller : 'minimap-agent')
          // Die Probe sieht die Dateien des Profils im Speicher nicht. Auch eine Löschung dort zählt als Änderung.
          return before === JSON.stringify([...profile.files]) ? answer : [answer, SECRET_NAME]
        }
      })
    }
  }
  return {
    'files.delete': row('files.delete'),
    'files.export-diagram': row('files.export-diagram'),
    'files.save-document-image': row('files.save-document-image'),
    'files.save-review-note#comment': row('files.save-review-note', 'comment'),
    'files.save-review-note#question': row('files.save-review-note', 'question'),
    'files.save-review-note#change': row('files.save-review-note', 'change'),
    'files.save-review-note#problem': row('files.save-review-note', 'problem'),
    'files.save-review-note#suggestion': row('files.save-review-note', 'suggestion'),
    'files.save': row('files.save'),
    'files.history-list': row('files.history-list'),
    'files.history-open': row('files.history-open'),
    'files.history-checkpoint#review': row('files.history-checkpoint', 'review'),
    'files.history-checkpoint#handoff': row('files.history-checkpoint', 'handoff'),
    'files.history-name': row('files.history-name'),
    'files.history-restore': row('files.history-restore'),
    'files.history-remove': row('files.history-remove')
  }
}
