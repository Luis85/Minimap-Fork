import { describe, expect, it, vi } from 'vitest'
import { DEFAULT_AUTOPILOT, readAutopilotConfig, startSettingsOf } from '@src/shared/autopilot/config'
import { startTicketUnattended } from '@src/main/autopilot/start-ticket'
import type { ClaudeProcess } from '@src/main/ports/claude-cli'
import type { StartInput } from '@src/shared/sessions/provider-io'
import { environment, started, startDependencies, TICKET, useStartWorld, worktree } from './start-ticket-world'

useStartWorld()

describe('Autopilot-Konfiguration mit Anbieter-Wahl', () => {
  it('liest provider aus gespeicherter Konfiguration und fällt bei fehlendem oder ungültigem Wert sauber zurück', () => {
    expect(readAutopilotConfig({ provider: 'gemini' }).provider).toBe('gemini')
    expect(readAutopilotConfig({ provider: 'claude' }).provider).toBe('claude')
    expect(readAutopilotConfig({ provider: 'unbekannt' }).provider).toBeUndefined()
    expect(readAutopilotConfig({}).provider).toBeUndefined()
    expect(DEFAULT_AUTOPILOT.provider).toBeUndefined()
  })

  it('reicht provider über startSettingsOf weiter', () => {
    const settings = startSettingsOf({ ...DEFAULT_AUTOPILOT, provider: 'gemini' })
    expect(settings.provider).toBe('gemini')

    const defaultSettings = startSettingsOf(DEFAULT_AUTOPILOT)
    expect(defaultSettings.provider).toBeUndefined()
  })

  it('übergibt provider als providerId an den Session-Start', async () => {
    const runClaude = vi.fn<ClaudeProcess['runClaude']>(started)
    const { deps } = startDependencies(runClaude)
    const seenInputs: StartInput[] = []
    const originalStart = deps.cli.startInBackground
    deps.cli.startInBackground = async (input, cwd, env) => {
      seenInputs.push(input)
      return originalStart(input, cwd, env)
    }

    const result = await startTicketUnattended(deps, environment, TICKET, { provider: 'gemini' })

    expect(result).toEqual({ sessionId: 'volle-id', worktree })
    expect(seenInputs).toHaveLength(1)
    expect(seenInputs[0]?.providerId).toBe('gemini')
  })
})
