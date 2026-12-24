/** Konten je Projekt in der Ordnerregel (mehrere-konten/18, D19, D20, D21). */
import { describe, expect, it } from 'vitest'
import { jsonProviderProfile } from '@src/main/adapters/app-data/provider-profile'
import { createProviderPolicy } from '@src/main/providers'

const work = 'claude:arbeit'
const customer = 'claude:kunde'
function policyOf(settings: Record<string, unknown>, rules: Record<string, unknown> = {}) {
  const profile = jsonProviderProfile(
    {
      read: (name: string) => ({ ok: true, value: name.includes('policy') ? rules : settings }),
      update: () => ({ ok: true })
    } as never,
    'posix'
  )
  return createProviderPolicy(profile.rules, 'posix', 'claude', undefined, undefined, undefined, profile.accountChoices)
}
const chat = (instanceId: string) => ({ instanceId, kind: 'native' }) as const

describe('Auswahl der Konten eines Projekts', () => {
  const policy = policyOf({ 'accounts:/kunde': ['claude', customer] })

  it('lässt ohne Auswahl jedes Konto zu, mit Auswahl nur die gewählten, auch kein später eingetragenes', () => {
    expect(['claude', work, customer, 'codex'].map((id) => policy.accountOn('/alles', id))).toEqual([
      true,
      true,
      true,
      true
    ])
    expect(['claude', work, customer, 'codex', 'claude:neu'].map((id) => policy.accountOn('/kunde', id))).toEqual([
      true,
      false,
      true,
      false,
      false
    ])
  })
  it('gilt in Unterordnern und in einem Worktree neben dem Projekt, nicht im Nachbarordner', () => {
    expect(policy.accountOn('/kunde/web', work)).toBe(false)
    expect(policy.accountOn('/kunde', work, '/kunde.worktrees/x')).toBe(false)
    expect(policy.accountOn('/kunde.worktrees/x', work)).toBe(false)
    expect(policy.accountOn('/kunde.worktrees/x', customer)).toBe(true)
    expect(policy.accountOn('/kunde-2', work)).toBe(true)
  })
  it('sperrt Chat und Turn des ausgeschalteten Kontos und nennt beim Angebot den Grund', async () => {
    expect(policy.allows('/kunde', chat(work))).toBe(false)
    expect(policy.allows('/kunde', chat(customer))).toBe(true)
    expect(policy.allows('/kunde', { instanceId: work, kind: 'turn', autonomous: true })).toBe(false)
    const offer = await policy.offer('/kunde', { instanceId: work, kind: 'native' } as never, async () => {
      throw new Error('fragt den Anbieter nicht')
    })
    expect(offer).toEqual({ reason: 'account-off' })
  })
  it('nennt im Terminal mit `claude` den Anbieter: Ist nur das erste Konto aus, bleiben die übrigen nutzbar', () => {
    const only = policyOf({ 'accounts:/kunde': [customer] })
    expect(only.terminal('/kunde')).toBe(true)
    expect(only.accountOn('/kunde', 'claude')).toBe(false)
  })
  it('hängt eine laufende Session eines ausgeschalteten Kontos weiter an', () => {
    expect(policy.attach('/kunde', '/kunde', undefined, 'codex')).toBe(true)
    expect(policy.terminal('/kunde', '/kunde', undefined, 'codex')).toBe(false)
  })
  it.each([{}, 'claude', [7]])('lässt mit der unlesbaren Auswahl %j kein Konto zu', (value) => {
    const broken = policyOf({ 'accounts:/kunde': value })
    expect(broken.accountOn('/kunde', 'claude')).toBe(false)
    expect(broken.accountOn('/kunde', 'gemini')).toBe(true)
    expect(broken.accountOn('/alles', 'claude')).toBe(true)
  })
  it('lässt kein Konto zu, wenn die Einstellungen nicht lesbar sind', () => {
    const profile = jsonProviderProfile(
      { read: () => ({ ok: false, reason: 'io' }), update: () => ({ ok: true }) } as never,
      'posix'
    )
    expect(profile.accountChoices()).toBeUndefined()
    const closed = createProviderPolicy(
      () => [],
      'posix',
      'claude',
      undefined,
      undefined,
      undefined,
      () => undefined
    )
    expect(closed.accountOn('/alles', 'claude')).toBe(false)
  })
})

it('eine Ordnerregel mit `claude` gilt für jedes Konto von Claude, nicht für Codex (D21)', () => {
  const policy = policyOf({}, { '/a': { trusted: true, instances: ['claude'] } })
  expect(policy.allows('/a', chat('claude'))).toBe(true)
  expect(policy.allows('/a', chat(work))).toBe(true)
  expect(policy.allows('/a', chat('codex'))).toBe(false)
  const one = policyOf({}, { '/a': { trusted: true, instances: [work] } })
  expect(one.allows('/a', chat(work))).toBe(true)
  expect(one.allows('/a', chat('claude'))).toBe(false)
})
