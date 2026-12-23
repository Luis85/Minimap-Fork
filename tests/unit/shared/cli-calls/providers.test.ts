/**
 * Die Tabelle der Anbieter (cli-aufrufe/54): Was sie an Wegen und Aufrufen nennt, gibt es im Katalog; was ein Weg nennen
 * muss, prüft der Übersetzer.
 */
import { describe, expect, expectTypeOf, it } from 'vitest'
import type { AgentProviderId } from '@src/shared/agent-provider'
import { CLI_CALL_PATHS, cliCallPath } from '@src/shared/cli-calls/catalog'
import { PROGRAM_PROVIDERS } from '@src/shared/cli-calls/overrides'
import { CLI_PROVIDERS, type CliProviderId, type ProgramProvider } from '@src/shared/cli-calls/providers'
import { startPath } from '@src/shared/cli-calls/start-profiles'
import type { CallPath } from '@src/shared/cli-calls/types'

const base = { id: 'codex.neu', provider: 'codex', mode: 'run', entries: [] } as const

describe('Tabelle der Anbieter', () => {
  it('leitet Listen und Typen ab', () => {
    expect(Object.keys(CLI_PROVIDERS)).toEqual(['claude', 'codex', 'antigravity', 'minimap'])
    expect(PROGRAM_PROVIDERS).toEqual(['claude', 'codex', 'antigravity'])
    expectTypeOf<CliProviderId>().toEqualTypeOf<'claude' | 'codex' | 'antigravity' | 'minimap'>()
    expectTypeOf<ProgramProvider>().toEqualTypeOf<'claude' | 'codex' | 'antigravity'>()
    expectTypeOf<CallPath['provider']>().toEqualTypeOf<CliProviderId>()
  })

  it.each(PROGRAM_PROVIDERS)('%s: Der Weg der Proben hat die Aufrufe für Version und Hilfe', (id) => {
    const { probe, help } = CLI_PROVIDERS[id].program
    const path = cliCallPath(probe)
    expect(path?.provider).toBe(id)
    const own = CLI_CALL_PATHS.flatMap(({ provider, helpCall }) => (provider === id && helpCall ? [helpCall] : []))
    const calls = Array.isArray(path?.calls) ? path.calls.map(({ call }: { call: string }) => call) : []
    expect(calls).toEqual(expect.arrayContaining(['version', help, ...own]))
  })

  it.each<AgentProviderId>(['claude', 'gemini'])('%s: Der Startweg bietet Profile und setzt den Modus', (session) => {
    const path = cliCallPath(startPath(session))!
    const mode = CLI_PROVIDERS[path.provider].modes!
    expect(CLI_PROVIDERS[path.provider].session).toBe(session)
    expect(path.profiles?.some((row) => row.entry === mode.entry)).toBe(true)
  })

  it('ordnet jeden Modus, den ein Weg zur Wahl stellt', () => {
    for (const { id, provider, modes = [] } of CLI_CALL_PATHS)
      expect(Object.keys(CLI_PROVIDERS[provider].modes?.freedom ?? {}), id).toEqual(expect.arrayContaining([...modes]))
  })
})

describe('Was jeder Weg nennen muss (Typtest)', () => {
  it('Vorlagenvariablen und Aufrufe der Vorschau', () => {
    const complete: CallPath = { ...base, knows: 'app', calls: 'single' }
    // @ts-expect-error `knows` fehlt: welche Vorlagenvariablen der Weg kennt
    const withoutKnows: CallPath = { ...base, calls: 'single' }
    // @ts-expect-error `calls` fehlt: was die Vorschau je Aufruf zeigt
    const withoutCalls: CallPath = { ...base, knows: 'app' }
    expect([complete, withoutKnows, withoutCalls]).toHaveLength(3)
  })
})
