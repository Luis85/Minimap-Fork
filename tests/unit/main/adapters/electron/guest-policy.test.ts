import { describe, expect, it, vi } from 'vitest'
import { defaultGuestPolicy, defaultPartitionOf, defaultUrlOf } from '@src/main/adapters/electron/guest-policy'

const owner = { id: 7 }

describe('Vorgabe der Quellpolicy bis Ticket 11', () => {
  it('gibt jeder Quelle eines Fensters eine flüchtige Partition, nie mit persist:', () => {
    const dev = { kind: 'url', origin: 'http://localhost:5173', route: '/kunden' } as const
    expect(defaultPartitionOf(owner, dev)).toBe('studio:7:http://localhost:5173')
    expect(defaultPartitionOf(owner, { ...dev, route: '/anders' })).toBe('studio:7:http://localhost:5173')
    expect(defaultPartitionOf({ id: 8 }, dev)).toBe('studio:8:http://localhost:5173')
    expect(defaultPartitionOf(owner, { kind: 'file', path: 'docs/a.html' })).toBe('studio:7:file:docs/a.html')
    expect(defaultPartitionOf(owner, dev)).not.toMatch(/^persist:/)
  })

  it('lädt eine Dev-URL über http oder https, Projekt-HTML erst mit Ticket 11', () => {
    expect(defaultUrlOf(owner, { kind: 'url', origin: 'http://localhost:5173', route: '/a?b#c' })).toBe(
      'http://localhost:5173/a?b#c'
    )
    expect(defaultUrlOf(owner, { kind: 'url', origin: 'file://', route: '/etc/passwd' })).toEqual({
      reason: 'invalid-address'
    })
    expect(defaultUrlOf(owner, { kind: 'url', origin: 'kaputt', route: '' })).toEqual({ reason: 'invalid-address' })
    expect(defaultUrlOf(owner, { kind: 'file', path: 'a.html' })).toEqual({ reason: 'capability-unavailable' })
  })

  it('lehnt an der Session jedes Recht und jeden Download ab', () => {
    const session = {
      setPermissionRequestHandler: vi.fn(),
      setPermissionCheckHandler: vi.fn(),
      on: vi.fn()
    }
    defaultGuestPolicy.prepareSession(session as never)
    const request = session.setPermissionRequestHandler.mock.calls[0]![0] as (
      contents: unknown,
      permission: string,
      grant: (allowed: boolean) => void
    ) => void
    const grant = vi.fn()
    request({}, 'media', grant)
    expect(grant).toHaveBeenCalledWith(false)
    const check = session.setPermissionCheckHandler.mock.calls[0]![0] as () => boolean
    expect(check()).toBe(false)
    const [event, download] = session.on.mock.calls[0]! as [string, (event: { preventDefault(): void }) => void]
    expect(event).toBe('will-download')
    const preventDefault = vi.fn()
    download({ preventDefault })
    expect(preventDefault).toHaveBeenCalledOnce()
    expect(() => defaultGuestPolicy.prepareGuest({} as never)).not.toThrow()
    expect(() => defaultGuestPolicy.debuggerAttached({} as never)).not.toThrow()
  })
})
