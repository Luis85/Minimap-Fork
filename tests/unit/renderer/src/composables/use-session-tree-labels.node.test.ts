import { describe, expect, it } from 'vitest'
import { messagesFor } from '@src/shared/i18n'
import type { Session } from '@src/shared/session'
import type { TreeRow } from '@src/renderer/src/sessions/session-tree'
import { useSessionTreeLabels } from '@src/renderer/src/composables/use-session-tree-labels'
import { session } from '@tests/unit/builders'

const words = messagesFor('de')
const row = (node: unknown): TreeRow<Session> => ({ node, depth: 0, position: 1, siblings: 1 }) as TreeRow<Session>
const shellRow = row({ kind: 'shell', key: 'sh:1', shell: { id: '1' }, children: [] })
const sessionRow = row({ kind: 'session', key: 's:a', session: session({ id: 'a' }), title: 'A', children: [] })

describe('useSessionTreeLabels: was eine Zeile zeigt (infrastructure/24)', () => {
  const labels = useSessionTreeLabels({
    words: () => words,
    inField: () => false,
    shellInField: () => true,
    shell: () => undefined,
    shellHasKeys: (id) => id === '1',
    currentKey: () => 's:b',
    sessionBusy: () => undefined,
    foldArchiving: () => false
  })

  it('die Shell mit der Tastatur ist die aktuelle Zeile, eine Session nur mit ihrem Schlüssel', () => {
    expect(labels.currentRow(shellRow)).toBe(true)
    expect(labels.currentRow(sessionRow)).toBe(false)
  })

  it('eine unbekannte Shell heißt beendet; im Feld steht, was in einem Feld steht', () => {
    expect(labels.shellWord('weg')).toBe(words.environment.shell.ended)
    expect(labels.inFieldRow(shellRow)).toBe(true)
    expect(labels.inFieldRow(sessionRow)).toBe(false)
    expect(labels.labelOf(shellRow)).toContain(words.sidebar.inField)
  })
})
