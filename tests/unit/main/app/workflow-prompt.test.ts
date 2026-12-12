import { describe, it, expect, vi } from 'vitest'
import { targetSession, deliverPrompt } from '@src/main/app/workflow-prompt'
import { sid } from '@tests/fakes/session-id'
import type { Session } from '@src/shared/session'

const session: Session = {
  id: sid('a'),
  title: 'Review',
  status: 'free',
  location: 'app',
  cwd: '/a',
  lastActivity: 1,
  archived: false
}
describe('Zustellung an eine bestehende Session', () => {
  it('trifft eine eindeutige Session und verweigert einen mehrdeutigen Namen oder einen anderen Schreiber', () => {
    expect(targetSession([session], 'selected:a')).toBe('a')
    expect(targetSession([session], 'named:Review')).toBe('a')
    expect(targetSession([session, { ...session, id: sid('b') }], 'named:Review')).toBeUndefined()
    expect(targetSession([{ ...session, location: 'terminal' }], 'selected:a')).toBeUndefined()
    expect(targetSession([{ ...session, status: 'running' }], 'selected:a')).toBeUndefined()
    expect(targetSession([{ ...session, archived: true }], 'selected:a')).toBeUndefined()
  })
  function fake(initial = '') {
    let held = true
    let value = initial
    const screen = async () => {
      const line = '─'.repeat(30)
      const rows = [line, '❯ ' + value, line].map((text) => ({ text, solid: text }))
      return { rows, cursorRow: 1, cursorColumn: 2 + value.length }
    }
    const write = vi.fn((data: string) => {
      value = data === '\r' ? '' : data.slice(6, -6)
      return true
    })
    const port = {
      current: () => held,
      connection: () => ({ screen, write }),
      listed: async () => ({ location: 'background' as const, status: 'free' as const }),
      pause: async () => {}
    }
    return {
      port,
      write,
      lost: () => {
        held = false
      }
    }
  }
  it('prüft vor und nach Enter dieselbe Eingabe, ohne den Text erneut zu schreiben', async () => {
    const { port, write } = fake()
    expect(await deliverPrompt(port, 'Prüfen')).toBe(true)
    expect(write.mock.calls).toEqual([['\x1b[200~Prüfen\x1b[201~'], ['\r']])
  })
  it('lässt fremde Eingaben unberührt und sendet bei verlorenem Fenster kein Enter', async () => {
    const busy = fake('Nicht verlieren')
    expect(await deliverPrompt(busy.port, 'Test')).toBe(false)
    expect(busy.write).not.toHaveBeenCalled()
    const removed = fake()
    removed.write.mockImplementationOnce(() => {
      removed.lost()
      return true
    })
    expect(await deliverPrompt(removed.port, 'Test')).toBe(false)
    expect(removed.write).toHaveBeenCalledTimes(1)
  })
})
