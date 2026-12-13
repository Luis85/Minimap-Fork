import { expect, it } from 'vitest'
import { fakePtyPort, withEarlyAttachFailures } from '@tests/fakes/pty'

const fixture = 'terminal-fixture.cjs'

function attach(id: string, script = fixture) {
  const { port, last } = fakePtyPort()
  const handle = withEarlyAttachFailures(port, fixture).spawn({
    file: 'node',
    args: [script, 'eingabe', id],
    cwd: '.',
    env: {},
    cols: 80,
    rows: 24,
    tree: 'descendants'
  })
  return { handle, source: last() }
}

it.each(['scheitert01', 'scheitert02'])('liefert bei %s alle Stücke direkt vor dem echten Ende', (id) => {
  const { handle, source } = attach(id)
  const events: unknown[] = []
  handle.onExit((exit, proof) => events.push(exit, proof))
  handle.onData((data) => events.push(data))
  const removed = handle.onData(() => events.push('abgemeldet'))

  source.output('\x1b[2mAttaching…\x1b[0m\r\n')
  source.output('Fehler\r\n')
  removed.dispose()
  expect(events).toEqual([])

  source.exit({ code: 2 })
  expect(events).toEqual([
    '\x1b[2mAttaching…\x1b[0m\r\nFehler\r\n',
    { kind: 'exited', code: 2, beforeOutput: false, killed: false },
    'root-exited'
  ])
})

it('lässt das späte Ende und andere Programme unverändert', () => {
  for (const { handle, source } of [attach('kaputt06'), attach('scheitert03'), attach('scheitert01', 'anderes.cjs')]) {
    expect(handle).toBe(source)
  }
})
