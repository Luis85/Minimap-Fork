// Der eine Weg hinein (terminal/76, ADR 0026 Q40): Schreiben, Größe und Schließen jeder Art von Terminal werden
// Ereignisse für `nextAccess` mit dem Fenster, das fragt. Was daraus an der PTY folgt, prüfen terminals*.test.ts.
import { describe, expect, it } from 'vitest'
import { sid } from '../../../fakes/session-id'
import { terminalControl, type TerminalTarget } from '@src/main/terminal/terminal-control'
import type { AccessEvent } from '@src/shared/sessions/session-access'
import type { LifecycleEvent } from '@src/shared/terminal/terminal-lifecycle'
import { fakePage } from '../../../fakes/page'

function control(attached?: string) {
  const access: AccessEvent[] = []
  const lifecycle: LifecycleEvent[] = []
  const way = terminalControl(
    (event) => (access.push(event), []),
    (event) => lifecycle.push(event),
    () => attached
  )
  return { way, access, lifecycle }
}

const owner = fakePage(4)
const size = { cols: 100, rows: 30 }

describe('terminalControl', () => {
  it('schreibt und ändert die Größe jeder Art mit dem Fenster, das fragt', () => {
    const { way, lifecycle } = control()
    const targets: TerminalTarget[] = [
      { kind: 'session', sessionId: sid('s') },
      { kind: 'shell', shellId: 'a', connection: 'c1' },
      { kind: 'start', requestId: 7 }
    ]
    for (const target of targets) {
      way.write(target, 'x', owner)
      way.resize(target, size, owner)
    }
    expect(lifecycle).toEqual([
      { type: 'write', sessionId: sid('s'), owner: owner.id, data: 'x' },
      { type: 'resize', sessionId: sid('s'), owner: owner.id, size },
      { type: 'shell-write', owner: owner.id, shellId: 'a', data: 'x', connection: 'c1' },
      { type: 'shell-resize', owner: owner.id, shellId: 'a', size, connection: 'c1' },
      { type: 'start-write', owner: owner.id, requestId: 7, data: 'x' },
      { type: 'start-resize', owner: owner.id, requestId: 7, size }
    ])
  })

  it('schließt Shell und Start-Terminal und baut das Terminal einer Session ab', () => {
    const { way, lifecycle, access } = control()
    way.close({ kind: 'shell', shellId: 'a' }, owner)
    way.close({ kind: 'start', requestId: 7 }, owner)
    way.close({ kind: 'session', sessionId: sid('alt') }, owner, sid('neu'))
    expect(access).toEqual([])
    expect(lifecycle).toEqual([
      { type: 'shell-close', owner: owner.id, shellId: 'a' },
      { type: 'start-close', owner: owner.id, requestId: 7 },
      { type: 'detach', sessionId: sid('alt'), owner: owner.id, movedTo: sid('neu') }
    ])
  })

  it('bricht mit Verbindung das Anhängen ab und baut nur die eigene Verbindung ab', () => {
    const other = control('andere')
    other.way.close({ kind: 'session', sessionId: sid('s'), connection: 'c1' }, owner)
    expect(other.access).toEqual([{ type: 'attach-cancel', sessionId: sid('s'), owner: owner.id, connection: 'c1' }])
    expect(other.lifecycle).toEqual([])

    const own = control('c1')
    own.way.close({ kind: 'session', sessionId: sid('s'), connection: 'c1' }, owner)
    expect(own.lifecycle).toEqual([{ type: 'detach', sessionId: sid('s'), owner: owner.id }])
  })
})
