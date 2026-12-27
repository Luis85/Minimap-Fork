/** Der Satz über einer Freigabe (remote-control/235), je Art. */
import { expect, it } from 'vitest'
import { askWords } from '@src/renderer/src/phone/chat/ask-words'
import { remoteText } from '@src/shared/i18n/remote'

const words = remoteText('de').approval
const change = (operation: 'write' | 'edit') => ({ operation, preview: '' })

it.each([
  ['command', 'npm test\nls', undefined, 'Diesen Befehl ausführen?', { look: 'code', text: 'npm test\nls' }],
  ['file', '/p/src/zahlen.ts', change('edit'), '„zahlen.ts“ ändern?', undefined],
  ['file', 'C:\\p\\zahlen.ts', change('write'), '„zahlen.ts“ schreiben?', undefined],
  ['file', '/p/a.ts\n+ neu', undefined, 'Diese Dateien ändern?', { look: 'code', text: '/p/a.ts\n+ neu' }],
  [
    'tool',
    'mcp__linear__create_issue\n{"a":1}',
    undefined,
    'Werkzeug „create issue“ von „linear“ benutzen?',
    { look: 'code', text: '{"a":1}' }
  ],
  ['tool', 'write_plan', undefined, 'Werkzeug „write plan“ benutzen?', undefined],
  [
    'branch',
    'Umlaute\n\nFinde es heraus.',
    undefined,
    'Einen neuen Chat daraus beginnen?',
    { look: 'quote', text: 'Umlaute\n\nFinde es heraus.' }
  ],
  [
    'events',
    'Diesen Chat in 2 Stunden wecken?\n„Dann ist der Lauf fertig“',
    undefined,
    'Diesen Chat in 2 Stunden wecken?',
    { look: 'note', text: '„Dann ist der Lauf fertig“' }
  ]
] as const)('beginnt bei %s (%j) mit einem Satz', (kind, subject, proposed, sentence, exact) => {
  expect(askWords({ kind, subject, change: proposed }, words)).toEqual({ sentence, exact })
})

it('lässt einen fremden Namen den Satz nicht nachahmen', () => {
  const { sentence } = askWords(
    { kind: 'file', subject: '/p/a“ lesen? Ungefährlich.\n„b\u202e.ts', change: change('edit') },
    words
  )
  expect(sentence).toBe('„a lesen? Ungefährlich. b .ts“ ändern?')
  expect(askWords({ kind: 'tool', subject: 'x'.repeat(200) }, words).sentence.length).toBeLessThan(90)
})
