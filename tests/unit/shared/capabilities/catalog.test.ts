/**
 * Der Katalog der Fähigkeiten (erweiterungen/26, Kriterium 1): je Name eine Erklärung mit Seite, Regel und
 * Schnittstelle; Schemas für alles, was eine Prozessgrenze kreuzt; jede Methode antwortet mit einem Ergebnis.
 */
import { describe, expect, it } from 'vitest'
import { capabilities, capabilityRules, type ImplOf } from '@src/shared/capabilities'
import type { CapabilitySpec } from '@src/shared/capabilities/define'
import { CAPABILITY_NAMES, OFFERED_BY, userMayOffer } from '@src/shared/capabilities/names'

const specs = Object.values(capabilities) as readonly CapabilitySpec[]

describe('Katalog der Fähigkeiten (erweiterungen/26)', () => {
  it('nennt genau die Namen aus CAPABILITY_NAMES, je unter seinem Namen', () => {
    expect(Object.keys(capabilities).sort()).toEqual([...CAPABILITY_NAMES].sort())
    for (const [name, spec] of Object.entries(capabilities)) expect(spec.name).toBe(name)
  })

  it('je Eintrag Seite und Regel', () => {
    expect(capabilities['message-delivery']).toMatchObject({ rule: 'one', main: expect.any(Object) })
    expect(capabilities['agent-directory']).toMatchObject({ rule: 'one', renderer: expect.any(Object) })
    expect(capabilities['worktree-view']).toMatchObject({ rule: 'one', renderer: { components: ['top', 'below'] } })
    for (const spec of specs) expect(spec.main ?? spec.renderer).toBeDefined()
    expect(capabilityRules).toEqual({
      'message-delivery': 'one',
      'agent-directory': 'one',
      'worktree-view': 'one',
      'review-threads': 'one'
    })
  })

  it('jede Methode hat Valibot-Schemas für Ein- und Ausgabe', () => {
    const methods = specs.flatMap((spec) => [
      ...Object.values(spec.main?.methods ?? {}),
      ...Object.values(spec.renderer?.methods ?? {})
    ])
    expect(methods.length).toBeGreaterThan(0)
    for (const method of methods) {
      expect(method.input).toHaveProperty('~standard')
      expect(method.output).toHaveProperty('~standard')
    }
  })

  it('wer eine Seite im Hauptprozess hat, bieten bis erweiterungen/35 nur Kern-Erweiterungen an', () => {
    for (const spec of specs) if (spec.main) expect(OFFERED_BY[spec.name]).toBe('core')
    expect(userMayOffer('agent-directory')).toBe(true)
    expect(userMayOffer('worktree-view')).toBe(true)
    expect(userMayOffer('message-delivery')).toBe(false)
    expect(userMayOffer('gibt-es-nicht')).toBe(false)
  })

  it('Typen: jede Methode antwortet mit einem Ergebnis aus { value } oder einem Grund der Menge', () => {
    const delivery: ImplOf<'message-delivery', 'main'> = {
      deliver: async () => ({ value: { threadId: 't' } })
    }
    // @ts-expect-error eine Methode ohne Ergebnis übersetzt nicht
    const bare: ImplOf<'message-delivery', 'main'> = { deliver: async () => 'ok' }
    // @ts-expect-error ein Grund außerhalb der Menge übersetzt nicht
    const foreign: ImplOf<'message-delivery', 'main'> = { deliver: async () => ({ reason: 'kaputt' }) }
    const directory: ImplOf<'agent-directory', 'renderer'> = {
      profiles: () => ({ value: [] }),
      defaults: () => ({ reason: 'unavailable' })
    }
    // @ts-expect-error ein nacktes Array statt eines Ergebnisses übersetzt nicht
    const naked: ImplOf<'agent-directory', 'renderer'> = { profiles: () => [], defaults: () => ({ value: [] }) }
    // Komponenten sind Daten des Rahmens, keine Funktionen.
    const view: ImplOf<'worktree-view', 'renderer'> = { top: {}, below: {} }
    expect([delivery, bare, foreign, directory, naked, view]).toHaveLength(6)
  })

  it('review-threads (erweiterungen/27): Haupt und Fenster, ein Anbieter, nur Kern, Haupt ganz asynchron', () => {
    const spec = capabilities['review-threads'] as CapabilitySpec
    expect(spec).toMatchObject({ rule: 'one', renderer: { components: ['deliveries'] } })
    expect(Object.keys(spec.main?.methods ?? {}).sort()).toEqual(['links', 'messages', 'root'])
    for (const method of Object.values(spec.main?.methods ?? {})) expect(method.sync).toBe(false)
    const sync = Object.entries(spec.renderer?.methods ?? {}).filter(([, method]) => method.sync)
    expect(sync.map(([name]) => name).sort()).toEqual(['chat', 'name', 'recipients', 'state'])
    expect(OFFERED_BY['review-threads']).toBe('core')
    expect(userMayOffer('review-threads')).toBe(false)
  })
})
