/** `report_result` und Minimaps Datenordner (agenten-zugriff/65): Der Regeltest der Einträge verweist hierher. */
import { expect, it } from 'vitest'
import { agentView } from '@src/main/ports/data-folder'
import { reportResult } from '@src/main/studio/tool-report'
import { sid } from '@tests/fakes/session-id'
import { SECRET_TEXT } from '@tests/files/data-folder-world'
import { probe } from '@tests/support/data-folder-probe'
import { documentWords } from '@tests/support/studio-document'

const words = documentWords('de')
const session = sid('11111111-1111-4111-8111-111111111111')
const task = 'ho-01m9j8wh4r6m9wcn36'
const feedback = 'an-01m9j631vryj1tbam6'
const path = `.minimap/studio/handoffs/${task}.md`

it('schreibt kein Ergebnis in einen Auftrag im Datenordner', { timeout: 60_000 }, async () => {
  const leaks = await probe({
    stored: { [path]: `# ${SECRET_TEXT}\n` },
    callers: ['recipient'],
    situations: ['inside', 'link'],
    call: ({ environment, files }) =>
      reportResult(
        {
          // So gibt die Erweiterung dem Studio ihre Dateien (`forAgents`).
          files: agentView(files),
          journal: {
            of: () => [
              {
                ...{ id: task, prototype: 'pr-01m9fh5nt0garhjtdh', session, notes: [feedback], state: 'sent' as const },
                ...{ path, where: 'window' as const, updatedAt: '2026-12-12T10:00:00.000Z' }
              }
            ]
          },
          words: () => ({ write: words, known: [words] }),
          log: { error() {} }
        },
        { environment, root: environment, session },
        { task, feedback, change: 'x' }
      )
  })
  expect(leaks).toEqual([])
})
