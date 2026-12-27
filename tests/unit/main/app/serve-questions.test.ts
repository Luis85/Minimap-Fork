/** Die Frage am Terminal (agenten-zugriff/46): was sie zeigt, wann sie kommt und geht. Die Kette prüft serve-core.requests.test.ts. */
import { expect, it, vi } from 'vitest'
import { createServeQuestions } from '@src/main/app/serve-questions'
import { cliWordsOf } from '@src/shared/agent-api/cli-face'
import { accessAnswerLine, type AskedAccess } from '@src/shared/agent-api/core-events'
import { fakeTerminalInput } from '@tests/fakes/terminal-input'
import { deferred } from '@tests/support/deferred'

const flush = () => new Promise((resolve) => setImmediate(resolve))

function setup() {
  const keyboard = fakeTerminalInput()
  const said: string[] = []
  const sent: string[] = []
  const questions = createServeQuestions({
    input: keyboard.input,
    say: (text) => void said.push(text),
    send: (line) => void sent.push(line),
    interrupt: vi.fn(),
    words: cliWordsOf('de')
  })
  const ask = async (request: number, over: Partial<AskedAccess> = {}) => {
    const holder = { kind: 'client', id: `c-${request}`, name: `Skript ${request}` } as const
    questions.heard({ event: 'access-asked', request, holder, folder: '/projekt', level: 'control', ...over })
    await flush()
  }
  return { keyboard, said, sent, questions, ask }
}

it('zeigt „Ansicht“ ohne Wahl der Frist; 15m erteilt dort nichts', async () => {
  const { ask, said, sent, keyboard } = setup()
  await ask(1, { level: 'view', holder: { kind: 'agent', id: 'minimap', name: 'minimap' } })
  expect(said).toEqual([
    '\nZugriff erteilen?\n  Agent: minimap\n  Ordner: /projekt\n  Stufe: Ansicht\n' +
      'Erteilen mit: kern (bis der Kern endet). Ablehnen mit: nein\n'
  ])
  keyboard.type('15m')
  expect(sent).toEqual([])
  keyboard.type('kern')
  expect(sent).toEqual([accessAnswerLine({ request: 1, answer: 'app' })])
})

it('Name und Ordner bleiben in ihrer Zeile: ohne Steuerzeichen, ohne Umkehr der Schreibrichtung, gekürzt', async () => {
  const { ask, said } = setup()
  const name = 'A\u001B[2J\r\n  Stufe: Sehen\u202E\u2066\u200B\u2028x'
  await ask(1, { holder: { kind: 'client', id: 'c', name }, folder: `/a\u001B]0;x\u0007${'b'.repeat(4_000)}/ende` })
  const [text = ''] = said
  expect(text.replaceAll('\n', '')).not.toMatch(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u)
  const lines = text.split('\n')
  expect(lines).toHaveLength(8)
  expect(lines[2]).toMatch(/^ {2}Client: A.+Stufe: Sehen.+x$/)
  expect(lines[4]).toMatch(/^ {2}Ordner: .{1,300}$/u)
  expect(lines[4]).toMatch(/…b*\/ende$/)
  expect(lines[5]).toBe('  Stufe: Steuern')
})

it('eine vor der Frage begonnene Zeile zählt nicht, auch wenn sie ein gültiges Wort ist; die nächste schon', async () => {
  const { ask, said, sent, keyboard } = setup()
  keyboard.typedBefore('half-line')
  await ask(1)
  keyboard.type('15m')
  expect(said.at(-1)).toBe('Zeile begann vor der Frage und zählt nicht, bitte noch einmal\n')
  expect(sent).toEqual([])
  keyboard.type('15m')
  expect(sent).toHaveLength(1)
  // Bis der Kern antwortet, liest niemand.
  expect(keyboard.reads()).toBe(false)
})

it('endet die Eingabe, bleibt alles offen, und es kommt keine Frage mehr', async () => {
  const { ask, said, sent, keyboard } = setup()
  await ask(1)
  await ask(2)
  keyboard.end()
  await ask(3)
  expect(said.slice(1)).toEqual(['Eingabe beendet, Anfragen bleiben offen\n'])
  expect(sent).toEqual([])
})

it('ist die Anfrage erledigt, bevor die Frage dasteht oder an der Reihe ist, erscheint sie nie', async () => {
  const { ask, said, questions, keyboard } = setup()
  const held = deferred<void>()
  keyboard.holdDiscard(held.promise)
  await ask(1)
  await ask(2)
  await ask(3)
  questions.heard({ event: 'access-closed', request: 1 })
  questions.heard({ event: 'access-closed', request: 2 })
  held.resolve()
  await flush()
  expect(said).toHaveLength(1)
  expect(said[0]).toContain('Client: Skript 3')
})

it('kam die Antwort zu spät, sagt das Terminal es und fragt nach der nächsten', async () => {
  const { ask, said, questions, keyboard } = setup()
  await ask(1)
  await ask(2)
  keyboard.type('1h')
  questions.heard({ event: 'access-closed', request: 1 })
  questions.heard({ event: 'access-answered', request: 1, outcome: 'gone' })
  await flush()
  expect(said[1]).toBe('Anfrage nicht mehr offen, nichts geändert\n')
  expect(said[2]).toContain('Client: Skript 2')
  expect(keyboard.reads()).toBe(true)
})

it('ist der Kern zu Ende, liest niemand mehr', async () => {
  const { ask, said, questions, keyboard } = setup()
  await ask(1)
  questions.dispose()
  expect(keyboard.reads()).toBe(false)
  await ask(2)
  expect(said).toHaveLength(1)
})
