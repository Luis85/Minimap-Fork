/** Woran der Leser scheitert, steht im Protokoll: Stelle und Art, nie ein Inhalt (remote-control/461). */
import { expect, it } from 'vitest'
import { assistant, exit, init, partial, read, session_id, setup, terminal, toolResult, toolUse } from './output-run'

const stream = (event: unknown) => ({ session_id, type: 'stream_event', event })
const secret = 'geheim-7f3a'
const grep = toolUse('r', 'Grep', { pattern: secret })

it.each([
  ['ein Ereignis ohne Form', [stream(secret)], 'stream', { place: 'event', kind: 'unknown' }],
  ['ein Block ohne Typ', [partial({ [secret]: 1 })], 'stream', { place: 'block', kind: 'unknown' }],
  ['ein Textblock ohne Text', [partial({ type: 'text' })], 'stream', { place: 'block', kind: 'text' }],
  [
    'ein Delta ohne Typ',
    [stream({ type: 'content_block_delta', delta: secret })],
    'stream',
    { place: 'delta', kind: 'unknown' }
  ],
  [
    'ein Textdelta ohne Text',
    [stream({ type: 'content_block_delta', delta: { type: 'text_delta', [secret]: 1 } })],
    'stream',
    { place: 'delta', kind: 'text_delta' }
  ],
  [
    'ein Werkzeug ohne Kennung',
    [partial({ type: 'tool_use', name: secret })],
    'stream',
    { place: 'tool', kind: 'form' }
  ],
  [
    'ein Ergebnis von einem Werkzeug, das der Lauf nicht nannte',
    [assistant(toolUse('x', secret, {})), toolResult('x')],
    'message',
    { place: 'tool', kind: 'unlisted' }
  ],
  ['ein anderes unter derselben Kennung', [partial(read), partial(grep)], 'stream', { place: 'tool', kind: 'renamed' }],
  [
    'ein anderes Ziel unter derselben Kennung',
    [assistant(read), assistant({ ...read, input: { file_path: secret } })],
    'message',
    { place: 'tool', kind: 'retargeted' }
  ],
  ['ein Ergebnis ohne Aufruf', [toolResult(secret)], 'message', { place: 'tool', kind: 'unmatched' }],
  [
    'eine Nachricht ohne Inhalt',
    [{ session_id, type: 'assistant', message: secret }],
    'message',
    { place: 'message', kind: 'form' }
  ]
])('nennt %s', (_name, lines, reason, fault) => {
  const run = setup()
  run.write(init, ...lines)
  expect(run.stop).toHaveBeenCalled()
  expect(run.output.end(exit)).toEqual({ kind: 'connection-lost' })
  expect(run.discarded.mock.calls).toEqual([[reason, fault]])
  expect(JSON.stringify(run.discarded.mock.calls)).not.toContain(secret)
})

const foreign = { type: 'neuartig', text: 'nicht zeigen' }
const text = (value: string) => stream({ type: 'content_block_delta', delta: { type: 'text_delta', text: value } })
it('übergeht einen unbekannten Block vor und nach Text; der Rest der Antwort kommt an', () => {
  const run = setup()
  run.write(init, stream({ type: 'message_start', message: {} }), partial(foreign), text('nicht zeigen'))
  run.write(partial({ type: 'text', text: '' }), text('Fer'), text('tig'), partial(foreign))
  run.write(assistant(foreign, { type: 'text', text: 'Fertig' }, foreign), terminal)
  expect(run.output.end(exit)).toEqual({ kind: 'completed' })
  expect(run.send.mock.calls.map(([part]) => String(part)).join('')).toBe('Fertig')
  expect(run.discarded).not.toHaveBeenCalled()
})

it('übergeht keinen Block, der nach einem Werkzeug klingt', () => {
  const run = setup()
  run.write(init, assistant({ type: 'neues_tool_use', name: 'x' }))
  expect(run.output.end(exit)).toEqual({ kind: 'connection-lost' })
  expect(run.discarded.mock.calls).toEqual([['message', { place: 'block', kind: 'unknown' }]])
})

// Aufgezeichnet mit der echten CLI 2.1.358.
const refusal = (id: string, name: string, rest = {}) => ({
  session_id,
  type: 'user',
  message: {
    content: [
      {
        type: 'tool_result',
        tool_use_id: id,
        is_error: true,
        content: `<tool_use_error>Error: No such tool available: ${name}</tool_use_error>`,
        ...rest
      }
    ]
  }
})
const foreignTool = toolUse('x', 'Nichtda', { x: 1 })
it('geht nach einem Werkzeug weiter, das der Lauf nicht hat, wenn die CLI es ablehnte', () => {
  const run = setup()
  run.write(init, partial(read), assistant(read), partial(foreignTool), assistant(foreignTool))
  run.write(refusal('x', 'Nichtda'), toolResult('r'))
  run.write(partial({ type: 'text', text: '' }), text('Fertig'), assistant({ type: 'text', text: 'Fertig' }), terminal)
  expect(run.output.end(exit)).toEqual({ kind: 'completed' })
  expect(run.calls.map(({ target, status }) => [target, status])).toEqual([
    ['/repo/a.txt', 'running'],
    ['Nichtda', 'running'],
    ['Nichtda', 'failed'],
    ['/repo/a.txt', 'completed']
  ])
  expect(run.discarded).not.toHaveBeenCalled()
})

it.each([
  ['es doch lief', refusal('x', 'Nichtda', { is_error: false, content: 'ok' })],
  ['es mit einem Fehler lief', refusal('x', 'Nichtda', { content: 'Error: x' })],
  ['die Absage nicht als Fehler kommt', refusal('x', 'Nichtda', { is_error: false })]
])('lässt den Ausgang offen, wenn %s', (_name, answer) => {
  const run = setup()
  run.write(init, assistant(foreignTool), answer)
  expect(run.stop).toHaveBeenCalled()
  expect(run.output.end(exit)).toEqual({ kind: 'connection-lost' })
  expect(run.discarded.mock.calls).toEqual([['message', { place: 'tool', kind: 'unlisted' }]])
})

it('lässt den Ausgang offen, wenn zu einem solchen Werkzeug nichts mehr kommt', () => {
  const run = setup()
  run.write(init, assistant(foreignTool), assistant({ type: 'text', text: 'Fertig' }), terminal)
  expect(run.output.end(exit)).toEqual({ kind: 'connection-lost' })
  expect(run.discarded.mock.calls).toEqual([['open-tool']])
})

it.each(['Bash', 'Edit', 'Write'])('bricht bei %s ohne Erlaubnis weiter sofort ab', (name) => {
  const run = setup()
  run.write(init, partial(toolUse('x', name, {})))
  expect(run.stop).toHaveBeenCalled()
  expect(run.output.end({ reason: 'canceled' })).toEqual({
    kind: 'failed',
    reason: 'permission-required',
    reusable: true
  })
})
