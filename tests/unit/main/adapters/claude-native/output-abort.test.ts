/** Eine Antwort reißt mitten im Lauf ab, und die CLI setzt sie selbst fort (remote-control/223). */
import { describe, expect, it } from 'vitest'
import { assistant, exit, init, partial, read, session_id, setup, terminal, toolResult, toolUse } from './output-run'

const stream = (event: object) => ({ session_id, type: 'stream_event', parent_tool_use_id: null, event })
const begins = stream({ type: 'message_start', message: { model: 'demo' } })
const text = (value: string) => stream({ type: 'content_block_delta', delta: { type: 'text_delta', text: value } })
const textStart = partial({ type: 'text', text: '' })
const whole = (value: string) => assistant({ type: 'text', text: value })
const grep = toolUse('g', 'Grep', { pattern: 'export' })
/** Was im Verlauf steht. */
const shown = ({ send }: ReturnType<typeof setup>) => send.mock.calls.map(([part]) => String(part)).join('')

describe('Abriss vor dem ganzen Werkzeugaufruf', () => {
  it('endet als erledigt, und die Antwort steht einmal da', () => {
    const run = setup()
    run.write(init, begins, partial(grep), begins, partial(read), assistant(read), toolResult('r'))
    run.write(begins, textStart, text('Fer'), text('tig'), whole('Fertig'), terminal)
    expect(run.output.end(exit)).toEqual({ kind: 'completed' })
    expect(run.stop).not.toHaveBeenCalled()
    expect(run.discarded).not.toHaveBeenCalled()
    expect(shown(run)).toBe('Fertig')
    expect(run.calls.map(({ actionId, status }) => [actionId, status])).toEqual([
      ['r', 'running'],
      ['r', 'completed']
    ])
  })

  it('lässt den Ausgang offen, wenn ein ganzer Aufruf ohne Ergebnis bleibt', () => {
    const run = setup()
    run.write(init, begins, partial(read), assistant(read), begins, textStart, text('Fertig'), terminal)
    expect(run.output.end(exit)).toEqual({ kind: 'connection-lost' })
    expect(run.discarded.mock.calls).toEqual([['open-tool']])
  })
})

describe('Abriss mitten im Text', () => {
  const cut = (...rest: unknown[]) => {
    const run = setup()
    run.write(init, begins, textStart, text('Ich prüfe'), begins, textStart, ...rest, terminal)
    expect(run.output.end(exit)).toEqual({ kind: 'completed' })
    return shown(run)
  }

  it('zeigt eine von vorn begonnene Antwort nur einmal', () => {
    expect(cut(text('Ich '), text('prüfe die'), text(' Tests.'), whole('Ich prüfe die Tests.'))).toBe(
      'Ich prüfe die Tests.'
    )
  })

  it('hängt eine fortgesetzte Antwort an', () => {
    expect(cut(text(' die Tests.'), whole(' die Tests.'))).toBe('Ich prüfe die Tests.')
  })

  it('verschluckt nichts, wenn die neue Antwort nur gleich beginnt', () => {
    expect(cut(text('Ich '), text('lese.'), whole('Ich lese.'))).toBe('Ich prüfeIch lese.')
  })

  it('zeigt sie auch dann einmal, wenn sie dabei noch einmal abreißt', () => {
    expect(cut(text('Ich '), begins, textStart, text('Ich prüfe alles.'), whole('Ich prüfe alles.'))).toBe(
      'Ich prüfe alles.'
    )
  })

  it('kürzt keinen Text nach einem Werkzeug', () => {
    const answer = cut(partial(read), assistant(read), toolResult('r'), begins, textStart, text('Ich prüfe weiter.'))
    expect(answer).toBe('Ich prüfeIch prüfe weiter.')
  })
})

describe('Grund eines offenen Ausgangs', () => {
  it.each([
    ['line', [init, 'keine Meldung']],
    ['init', [{ ...init, tools: ['Fremd'] }]],
    ['session', [{ ...init, session_id: 'fremd' }]],
    ['order', [terminal]],
    ['message', [init, toolResult('x')]],
    ['stream', [init, partial({ type: 'server_tool_use' })]],
    ['result', [init, { type: 'result', session_id }]],
    ['no-result', [init]],
    ['empty', [init, { ...terminal, result: '' }]]
  ])('nennt %s, ohne Inhalte', (reason, lines) => {
    const run = setup()
    run.write(...lines)
    expect(run.output.end(exit)).toEqual({ kind: 'connection-lost' })
    expect(run.discarded.mock.calls.map(([first]) => first)).toEqual([reason])
  })

  it('unterscheidet Fehler und unklares Ende des Prozesses', () => {
    const failed = setup()
    failed.write(init, terminal)
    failed.output.end({ exitCode: 1, stderr: 'privat' })
    expect(failed.discarded.mock.calls).toEqual([['exit']])
    const unclear = setup()
    unclear.write(init)
    unclear.output.end({ reason: 'unclear' })
    expect(unclear.discarded.mock.calls).toEqual([['process']])
  })
})
