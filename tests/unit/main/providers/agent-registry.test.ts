import { describe, expect, it } from 'vitest'
import { createAgentProviderRegistry } from '@src/main/providers/agent-registry'
import type { AgentProvider } from '@src/main/ports/agent-provider'

const makeProvider = (id: string): AgentProvider => ({
  id,
  authStatus: async () => 'signed-in'
})

describe('Agent-Provider-Registry', () => {
  it('speichert Provider nach ID, listet sie in Reihenfolge und wählt den Standardanbieter', () => {
    const claude = makeProvider('claude')
    const gemini = makeProvider('gemini')
    const registry = createAgentProviderRegistry([claude, gemini])

    expect(registry.ids()).toEqual(['claude', 'gemini'])
    expect(registry.list()).toEqual([claude, gemini])
    expect(registry.get('claude')).toBe(claude)
    expect(registry.get('gemini')).toBe(gemini)
    expect(registry.get('unbekannt')).toBeUndefined()
    expect(registry.defaultProvider()).toBe(claude)
    expect(registry.resolve()).toBe(claude)
    expect(registry.resolve(undefined)).toBe(claude)
    expect(registry.resolve('gemini')).toBe(gemini)
  })

  it('unterstützt einen expliziten Standardanbieter und fällt sonst auf den ersten Provider zurück', () => {
    const claude = makeProvider('claude')
    const gemini = makeProvider('gemini')

    const geminiDefault = createAgentProviderRegistry([claude, gemini], 'gemini')
    expect(geminiDefault.defaultProvider()).toBe(gemini)
    expect(geminiDefault.resolve()).toBe(gemini)

    const onlyGemini = createAgentProviderRegistry([gemini])
    expect(onlyGemini.defaultProvider()).toBe(gemini)
    expect(onlyGemini.resolve()).toBe(gemini)
    expect(onlyGemini.resolve('claude')).toBeUndefined()
  })

  it('ignoriert doppelte IDs zugunsten des ersten Eintrags und verwirft eine leere Liste', () => {
    const first = makeProvider('claude')
    const duplicate = makeProvider('claude')
    const registry = createAgentProviderRegistry([first, duplicate])

    expect(registry.list()).toEqual([first])
    expect(() => createAgentProviderRegistry([])).toThrow()
  })

  it('teilt keinen Zustand zwischen zwei Registry-Instanzen', () => {
    const a = createAgentProviderRegistry([makeProvider('claude')])
    const b = createAgentProviderRegistry([makeProvider('gemini')])

    expect(a.ids()).toEqual(['claude'])
    expect(b.ids()).toEqual(['gemini'])
  })
})
