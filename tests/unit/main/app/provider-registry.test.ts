import { describe, expect, it, vi } from 'vitest'
import { parse } from 'valibot'
import { appProviders, backgroundProvider } from '@src/main/app/provider-registry'
import { offerRequest } from '@src/shared/sessions/provider-offer'
import type { ClaudeStatus } from '@src/shared/claude-check'
import { parts } from './compose-fakes'

const terminal = parse(offerRequest, { kind: 'terminal', instanceId: 'claude' })
const chat = parse(offerRequest, { kind: 'native', instanceId: 'fake' })

function app(status: ClaudeStatus) {
  const host = parts()
  const native = host.nativeProvider()
  const capabilities = vi.spyOn(native, 'capabilities')
  const check = vi.fn(() => status)
  const { agentProvider } = host.logged()
  const registry = appProviders(agentProvider, native, check)
  return { registry, check, capabilities, agentProvider, native }
}

describe('Anbieter je App', () => {
  it('bindet Metadaten, Prüfungen und Inbox an dieselbe registrierte Hintergrundinstanz', async () => {
    const host = parts()
    const { agentProvider } = host.logged()
    let active = true
    const registry = appProviders(
      agentProvider,
      host.nativeProvider(),
      () => ({ state: 'ok' }),
      () => active
    )
    const registered = backgroundProvider(registry, agentProvider.id)
    expect(registered.sessions).toBe(agentProvider.sessions)
    expect(registered.turns).toBe(agentProvider.turns)
    const auth = vi.spyOn(agentProvider, 'authStatus')
    await registered.authStatus()
    expect(auth).toHaveBeenCalledOnce()
    expect(registry.resolve('fehlend')).toBeUndefined()
    active = false
    expect(registry.resolve(agentProvider.id)).toBeUndefined()
    expect(registry.targets()).toEqual([])
    expect(await registry.offer(terminal)).toEqual({ reason: 'unknown-target' })
    expect(backgroundProvider(registry, agentProvider.id).sessions).toBe(agentProvider.sessions)
    expect(() => backgroundProvider(registry, 'fake')).toThrow('Hintergrund')
  })
  it('zieht ein Angebot nach Deaktivierung während der Probe zurück', async () => {
    const host = parts()
    let enabled = true
    const registry = appProviders(
      host.logged().agentProvider,
      host.nativeProvider(),
      () => ({ state: 'ok' }),
      () => enabled
    )
    const result = registry.offer(terminal)
    enabled = false
    expect(await result).toEqual({ reason: 'unknown-target' })
  })
  it('benutzt den eigenen Prüfstand und fragt native Optionen erst auf Anforderung ab', async () => {
    const a = app({ state: 'checking' }),
      b = app({ state: 'ok' })
    expect(a.registry.targets()).toEqual([terminal, chat])
    expect(a.check).not.toHaveBeenCalled()
    expect(a.capabilities).not.toHaveBeenCalled()
    a.capabilities.mockResolvedValue({ reason: 'signed-out' })
    expect(await a.registry.offer(chat)).toEqual({ reason: 'signed-out' })
    expect(b.capabilities).not.toHaveBeenCalled()
    expect(await a.registry.offer(terminal)).toEqual({ reason: 'checking' })
    expect(await b.registry.offer(terminal)).toMatchObject({ value: { target: terminal, actions: ['start'] } })
    expect(
      await b.registry.offer(parse(offerRequest, { ...terminal, options: { model: 'opus', effort: 'low' } }))
    ).toMatchObject({ value: { state: 'ready' } })
    expect(await b.registry.offer(parse(offerRequest, { ...terminal, options: { effort: 'low' } }))).toEqual({
      reason: 'invalid-options'
    })
  })
  it('weist kollidierende feste Instanzen ab und gibt interne Installationsbefehle nie zurück', async () => {
    const a = app({
      state: 'failed',
      missing: 'Fehler',
      fix: { kind: 'install', command: 'intern' },
      details: 'intern'
    })
    expect(await a.registry.offer(terminal)).toEqual({ reason: 'unavailable' })
    expect(() => appProviders({ ...a.agentProvider, id: a.native.id }, a.native, a.check)).toThrow('Anbieterinstanz')
  })
})
