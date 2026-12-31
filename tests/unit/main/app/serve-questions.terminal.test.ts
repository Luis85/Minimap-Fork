/**
 * Die Frage am Terminal zusammen mit dessen Eingabe (agenten-zugriff/46): Der Rest einer angefangenen Zeile beantwortet
 * keine Frage, gleich wie viele inzwischen zugingen, und danach lässt sich wieder erteilen.
 */
import { EventEmitter } from 'node:events'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { terminalInput } from '@src/main/adapters/terminal-input'
import { terminalMode } from '@src/main/adapters/terminal-mode'
import { terminalScreen } from '@src/main/adapters/terminal-screen'
import { createServeQuestions } from '@src/main/app/serve-questions'
import type { PlatformId } from '@src/main/ports/host-platform'
import { cliWordsOf } from '@src/shared/agent-api/cli-face'
import { accessAnswerLine } from '@src/shared/agent-api/core-events'
import { fakeTty } from '@tests/fakes/tty'

beforeEach(() => void vi.useFakeTimers({ toFake: ['setTimeout'] }))
afterEach(() => void vi.useRealTimers())

const flush = () => new Promise((resolve) => setImmediate(resolve))

function setup(system: PlatformId, menu = false) {
  const { stdin, type } = fakeTty(system)
  const said: string[] = []
  const sent: string[] = []
  const host = new EventEmitter()
  const mode = terminalMode(stdin, host)
  const stdout = Object.assign(new EventEmitter(), { rows: 3, columns: 20, write: () => true })
  const screen = terminalScreen(stdin, stdout as never, host, mode)
  const keys: unknown[] = []
  const questions = createServeQuestions({
    input: terminalInput(stdin, system, mode),
    // Zwischen den Fragen steht das Menü da.
    ...(menu && { idle: () => screen.open({ render: () => [], key: (key) => void keys.push(key), end: () => {} }) }),
    say: (text) => void said.push(text),
    send: (line) => void sent.push(line),
    interrupt: vi.fn(),
    words: cliWordsOf('de')
  })
  if (menu) questions.rest()
  return {
    ...{ sent, said, keys },
    async type(keys: string) {
      type(keys)
      await flush()
    },
    /** Die Anfrage kommt; ihre Frage steht erst nach `appear` da. */
    async ask(request: number) {
      const holder = { kind: 'client', id: `c-${request}`, name: `Skript ${request}` } as const
      questions.heard({ event: 'access-asked', request, holder, folder: '/projekt', level: 'control' })
      await flush()
    },
    /** Wartet das Verwerfen ab, bis die Frage dasteht. */
    async appear(request: number) {
      for (let round = 0; round < 3; round++) {
        await vi.advanceTimersByTimeAsync(50)
        await flush()
      }
      expect(said.at(-1)).toContain(`Client: Skript ${request}\n`)
    },
    async close(request: number) {
      questions.heard({ event: 'access-closed', request })
      await flush()
    },
    granted: (request: number) => questions.heard({ event: 'access-answered', request, outcome: 'granted' }),
    /** `15m` und Enter erteilen nichts, beim zweiten Mal schon. */
    async expectSecondCounts(request: number) {
      type('15m\r')
      await flush()
      expect(sent).toEqual([])
      expect(said.at(-1)).toBe('Zeile begann vor der Frage und zählt nicht, bitte noch einmal\n')
      type('15m\r')
      await flush()
      expect(sent).toEqual([accessAnswerLine({ request, answer: '15m' })])
    }
  }
}

describe.each(['linux', 'darwin', 'win32'] as const)('der Rest einer angefangenen Zeile, %s', (system) => {
  it('A: vor Frage 1 angefangen, sie geht zu: zählt nicht für Frage 2', async () => {
    const { type, ask, appear, close, expectSecondCounts } = setup(system)
    await type('x')
    await ask(1)
    await appear(1)
    await close(1)
    await ask(2)
    await appear(2)
    await expectSecondCounts(2)
  })

  it('B: Frage 1 geht zu, während noch verworfen wird: zählt nicht für Frage 2', async () => {
    const { type, ask, appear, close, expectSecondCounts } = setup(system)
    await type('x')
    await ask(1)
    await close(1)
    await ask(2)
    await appear(2)
    await expectSecondCounts(2)
  })

  it('B2: an Frage 1 angefangen, Frage 2 geht beim Verwerfen zu: zählt nicht für Frage 3', async () => {
    const { type, ask, appear, close, expectSecondCounts } = setup(system)
    await ask(1)
    await appear(1)
    await type('x')
    await close(1)
    await ask(2)
    await close(2)
    await ask(3)
    await appear(3)
    await expectSecondCounts(3)
  })

  it('C: an Frage 1 angefangen, Fragen 1 und 2 gehen zu: zählt nicht für Frage 3', async () => {
    const { type, ask, appear, close, expectSecondCounts } = setup(system)
    await ask(1)
    await appear(1)
    await type('x')
    await close(1)
    await ask(2)
    await appear(2)
    await close(2)
    await ask(3)
    await appear(3)
    await expectSecondCounts(3)
  })

  it('endet die Zeile zwischen zwei Fragen, zählt die nächste Antwort sofort', async () => {
    const { type, ask, appear, close, sent } = setup(system)
    await type('x')
    await ask(1)
    await appear(1)
    await close(1)
    await type('y\r')
    await ask(2)
    await appear(2)
    await type('15m\r')
    expect(sent).toEqual([accessAnswerLine({ request: 2, answer: '15m' })])
  })
})

describe.each(['linux', 'darwin', 'win32'] as const)('das Menü vor der Frage, %s', (system) => {
  it('die erste Antwort nach dem Menü kommt an, auch bei der zweiten Frage (remote-control/517)', async () => {
    const { type, ask, appear, granted, sent } = setup(system, true)
    for (const request of [1, 2]) {
      await ask(request)
      await appear(request)
      await type('15m\r')
      expect(sent.at(-1)).toBe(accessAnswerLine({ request, answer: '15m' }))
      granted(request)
    }
  })

  it('was im Menü und vor der Frage getippt ist, erteilt nichts', async () => {
    const { type, ask, appear, sent, keys } = setup(system, true)
    await type('15m\r')
    expect(keys).toHaveLength(4)
    const asked = ask(1)
    await type('1h\r')
    await asked
    await appear(1)
    expect(sent).toEqual([])
    await type('nein\r')
    expect(sent).toEqual([accessAnswerLine({ request: 1, answer: 'decline' })])
  })

  it('geht eine Frage zu, bevor sie dasteht, kommt die erste Antwort auf die nächste an', async () => {
    const { type, ask, appear, close, sent } = setup(system)
    await ask(1)
    await close(1)
    await ask(2)
    await appear(2)
    await type('15m\r')
    expect(sent).toEqual([accessAnswerLine({ request: 2, answer: '15m' })])
  })
})
