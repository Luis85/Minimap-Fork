/** Große Bilder, lange Läufe und die Grenzen der Ausgabe (remote-control/153). */
import { expect, it } from 'vitest'
import { KEPT_TEXT, outputLines } from '@src/main/adapters/claude-native/output-lines'
import {
  assistant,
  denial,
  editInit,
  exit,
  init,
  line,
  read,
  session_id,
  setup,
  terminal,
  toolResult,
  toolUse
} from './output-run'

const MB = 1024 * 1024
const canceled = { reason: 'canceled' } as const
const tooLarge = { kind: 'failed', reason: 'output-limit', reusable: true }
const text = (value: string) => assistant({ type: 'text', text: value })

/** Wie die CLI ein gelesenes Bild meldet: im Ergebnis und noch einmal daneben. */
function imageResult(id: string, bytes: number) {
  const data = 'iVBOR/+9'.repeat(Math.ceil(bytes / 6))
  const source = { type: 'base64', media_type: 'image/png', data }
  return {
    session_id,
    type: 'user',
    message: { content: [{ type: 'tool_result', tool_use_id: id, content: [{ type: 'image', source }] }] },
    tool_use_result: { type: 'image', file: { base64: data, type: 'image/png', originalSize: bytes } }
  }
}

/** Liest in Stücken wie aus einer Leitung. */
function feed(output: { read(part: string): void }, data: string, size = 65_536) {
  for (let at = 0; at < data.length; at += size) output.read(data.slice(at, at + size))
}

it.each([660_000, 5 * MB, 20 * MB])('läuft nach einem Bild von %i Bytes weiter', (bytes) => {
  const { output, send, stop, calls } = setup()
  feed(output, line(init) + line(assistant(read)) + line(imageResult('r', bytes)))
  feed(output, line(text('Das Bild zeigt einen Baum.')) + line(terminal))
  expect(stop).not.toHaveBeenCalled()
  expect(send.mock.calls).toEqual([['Das Bild zeigt einen Baum.']])
  // Vom Bild steht nichts im Verlauf.
  expect(calls.map(({ status }) => status)).toEqual(['running', 'completed'])
  expect(JSON.stringify(calls).length).toBeLessThan(1000)
  expect(output.end(exit)).toEqual({ kind: 'completed' })
})

it('scheitert nicht an der Summe vieler Werkzeuge und Antworten', () => {
  const { output, stop, send } = setup()
  output.read(line(init))
  const content = 'x'.repeat(200_000)
  for (let at = 0; at < 60; at++) {
    const id = `r${at}`
    output.read(line(assistant({ ...read, id })))
    output.read(line({ ...toolResult(id), tool_use_result: { file: { content } } }))
    output.read(line(text('y'.repeat(10_000))))
  }
  // Über 50000 Zeilen, wie bei einer langen Antwort in kleinen Stücken.
  for (let at = 0; at < 60_000; at++) output.read(line({ type: 'system', subtype: 'status', session_id }))
  output.read(line(terminal))
  expect(stop).not.toHaveBeenCalled()
  expect(send).toHaveBeenCalledTimes(60)
  expect(output.end(exit)).toEqual({ kind: 'completed' })
})

it('kürzt eine Freigabe nur so, dass die Prüfung sie ablehnt', () => {
  const { output, control, stop } = setup('approval')
  output.read(line(editInit))
  // `\u0001` belegt sechs Zeichen in der Zeile und zählt als eines.
  const input = { file_path: '/repo/a.ts', content: '\u0001'.repeat(MB) }
  const request = { subtype: 'can_use_tool', tool_use_id: denial.tool_use_id, tool_name: 'Write', input }
  feed(output, line({ type: 'control_request', request_id: 'eins', request }), 1000)
  expect(stop).not.toHaveBeenCalled()
  const seen = control.mock.calls[0]?.[0] as { request: { input: { content: string } } }
  expect(seen.request.input.content.length).toBe(KEPT_TEXT)
  expect(KEPT_TEXT).toBeGreaterThan(262_144)
})

it.each([
  ['Bilder', '"' + 'A'.repeat(700_000)],
  ['Escapes', '"' + '\\"\\\\\\u00e9\\n'.repeat(90_000)]
])('hält eine lange Zeile gültig, wo auch immer sie geteilt ist: %s', (_name, start) => {
  const data = `{"a":${start}","b":[1,"kurz \\" \\u00e9"],"c":"${'z'.repeat(10)}"}`
  const whole = JSON.parse(data) as { a: string }
  for (const size of [997, 65_536, data.length]) {
    const lines = outputLines()
    const found: string[] = []
    feed({ read: (part) => void found.push(...(lines.read(part) ?? [])) }, data + '\n{"d":1}\n', size)
    const [long, short] = found.map((one) => JSON.parse(one) as { a: string })
    expect(long).toEqual({ ...whole, a: whole.a.slice(0, KEPT_TEXT) })
    expect(short).toEqual({ d: 1 })
  }
})

it('lässt Zeilen bis zur alten Grenze, wie sie sind', () => {
  const data = JSON.stringify({ a: 'x'.repeat(500_000) })
  expect(outputLines().read(data + '\n')).toEqual([data])
})

it.each([
  ['in einem Text', '{"a":"', 'A'],
  ['außerhalb', '[', '1,']
])('beendet eine Zeile ohne Ende und sammelt sie nicht: %s', (_name, start, more) => {
  const { output, stop, discarded } = setup()
  output.read(line(init) + start)
  const part = more.repeat(MB / more.length)
  let sent = 0
  while (!stop.mock.calls.length && sent < 200) {
    output.read(part)
    sent++
  }
  expect(sent).toBeLessThanOrEqual(more === 'A' ? 128 : 17)
  expect(output.end(canceled)).toEqual(tooLarge)
  expect(discarded.mock.calls).toEqual([['limit']])
})

it('nennt eine zu große Antwort als Grund, ohne bestätigtes Prozessende bleibt der Ausgang offen', () => {
  const run = () => {
    const made = setup()
    made.write(init, text('x'.repeat(270_000)))
    expect(made.stop).toHaveBeenCalled()
    return made.output
  }
  expect(run().end(canceled)).toEqual(tooLarge)
  expect(run().end(exit)).toEqual(tooLarge)
  expect(run().end({ reason: 'unclear' } as never)).toEqual({ kind: 'connection-lost' })
})

it('lässt die Antworten eines Laufs nicht ohne Grenze wachsen', () => {
  const { output, write, stop } = setup()
  write(init)
  for (let at = 0; at < 30 && !stop.mock.calls.length; at++)
    write(
      assistant(toolUse(`r${at}`, 'Read', { file_path: '/repo/a.txt' })),
      toolResult(`r${at}`),
      text('x'.repeat(200_000))
    )
  expect(stop).toHaveBeenCalled()
  expect(output.end(canceled)).toEqual(tooLarge)
})
