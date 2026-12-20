/**
 * Fremde Anbieter, geprüft mit den Schemas der Fähigkeit (erweiterungen/26): Ungültige Eingabe, ungültige Antwort und
 * Wurf ergeben `unavailable`, ohne Wurf nach außen; das Protokoll nennt nur die Art.
 */
import { describe, expect, it, vi } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import { capabilities } from '@src/shared/capabilities'
import { checkedAnswer, checkedImpl } from '@src/shared/capabilities/checked'

const profile = { id: 'reviewer', name: 'Reviewer', body: '' }

describe('checkedImpl (erweiterungen/26)', () => {
  it('gibt eine gültige Antwort weiter, geprüft mit dem Schema', () => {
    const log = { error: vi.fn() }
    const impl = checkedImpl('agent-directory', 'renderer', { profiles: () => ({ value: [profile] }) }, log)
    expect(impl?.profiles()).toMatchObject({ value: [{ id: 'reviewer', name: 'Reviewer' }] })
    expect(log.error).not.toHaveBeenCalled()
  })

  it('ungültige Antwort, Wurf und fehlende Methode ergeben unavailable; ins Protokoll nur die Art', () => {
    const log = { error: vi.fn() }
    const secret = new TypeError('Geheimnis')
    const impl = checkedImpl(
      'agent-directory',
      'renderer',
      {
        profiles: () => [profile],
        defaults: () => {
          throw secret
        }
      },
      log
    )
    expect(impl?.profiles()).toEqual({ reason: 'unavailable' })
    expect(impl?.defaults()).toEqual({ reason: 'unavailable' })
    expect(log.error.mock.calls.flat().join(' ')).not.toContain('Geheimnis')
    expect(log.error.mock.calls.flat()).toContain('agent-directory.defaults: TypeError')
    const empty = checkedImpl('agent-directory', 'renderer', {}, log)
    expect(empty?.profiles()).toEqual({ reason: 'unavailable' })
  })

  it('asynchron: ungültige Eingabe und ein abgelehntes Promise ergeben unavailable, ein Grund der Menge bleibt', async () => {
    const log = { error: vi.fn() }
    const message = { environment: absolutePath('/p'), text: 'Hallo', target: 'human:local' }
    const uncertain = checkedImpl('message-delivery', 'main', { deliver: async () => ({ reason: 'uncertain' }) }, log)
    expect(await uncertain?.deliver(message)).toEqual({ reason: 'uncertain' })
    const rejected = checkedImpl('message-delivery', 'main', { deliver: () => Promise.reject(new Error('x')) }, log)
    expect(await rejected?.deliver(message)).toEqual({ reason: 'unavailable' })
    expect(await uncertain?.deliver({ ...message, target: '' })).toEqual({ reason: 'unavailable' })
  })

  it('fehlt eine Komponente, gibt es keine Umsetzung', () => {
    const log = { error: vi.fn() }
    expect(checkedImpl('worktree-view', 'renderer', { top: {} }, log)).toBeUndefined()
    expect(checkedImpl('worktree-view', 'renderer', 'kaputt', log)).toBeUndefined()
    expect(checkedImpl('worktree-view', 'renderer', { top: {}, below: {} }, log)).toEqual({ top: {}, below: {} })
  })
})

describe('checkedAnswer (erweiterungen/35)', () => {
  const deliver = capabilities['message-delivery'].main.methods.deliver

  it('gültiger Wert und eigener Grund gehen durch; fremder Grund, falsche Form und undefined sind unavailable', () => {
    const log = { error: vi.fn() }
    expect(checkedAnswer('d', deliver, { value: { threadId: 't' } }, log)).toEqual({ value: { threadId: 't' } })
    expect(checkedAnswer('d', deliver, { reason: 'uncertain' }, log)).toEqual({ reason: 'uncertain' })
    expect(log.error).not.toHaveBeenCalled()
    for (const raw of [{ reason: 'kaputt' }, { value: { threadId: '' } }, undefined, 'geheim'])
      expect(checkedAnswer('d', deliver, raw, log)).toEqual({ reason: 'unavailable' })
    expect(log.error.mock.calls.flat()).toEqual(Array(4).fill('d: ungültige Antwort'))
  })
})
