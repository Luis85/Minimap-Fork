import * as v from 'valibot'
import { describe, expect, it, vi } from 'vitest'
import { autopilot as autopilotContract } from '@src/shared/contract/autopilot'
import { DEFAULT_AUTOPILOT, readAutopilotConfig, startSettingsOf } from '@src/shared/autopilot/config'
import { startTicketUnattended } from '@src/main/autopilot/start-ticket'
import type { DirectTerminalSessions } from '@src/main/ports/agent-provider'
import type { ClaudeProcess } from '@src/main/ports/claude-cli'
import type { StartInput } from '@src/shared/sessions/provider-io'
import { sid } from '@tests/fakes/session-id'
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

  it('akzeptiert Gemini-Modell-IDs in readAutopilotConfig und im Autopilot-Vertrag', () => {
    const config = readAutopilotConfig({ provider: 'gemini', model: 'gemini-4-neon-high' })
    expect(config.provider).toBe('gemini')
    expect(config.model).toBe('gemini-4-neon-high')

    const parsed = v.safeParse(autopilotContract.saveConfig.input, config)
    expect(parsed.success).toBe(true)
  })

  it('nutzt directTerminalFor beim Autopilot-Start mit provider gemini statt claude --bg', async () => {
    const runClaude = vi.fn<ClaudeProcess['runClaude']>(started)
    const { deps } = startDependencies(runClaude)
    const directStart = vi.fn<DirectTerminalSessions['startCommand']>(async () => ({
      ok: true,
      value: { file: '/opt/homebrew/bin/agy', args: ['--model', 'gemini-4-neon-high'], env: {}, startMarker: null }
    }))
    const directId = sid('55555555-ffdc-450c-b141-053dd203c54b')
    deps.directTerminalFor = (providerId) =>
      providerId === 'gemini'
        ? {
            startCommand: directStart,
            resumeCommand: async () => ({ ok: false, failure: { kind: 'cli-failed', message: 'unused' } })
          }
        : undefined
    deps.createSessionId = () => directId

    const result = await startTicketUnattended(deps, environment, TICKET, {
      provider: 'gemini',
      model: 'gemini-4-neon-high'
    })

    expect(result).toEqual({ sessionId: directId, worktree })
    expect(directStart).toHaveBeenCalledOnce()
    expect(runClaude).not.toHaveBeenCalled()
  })
})
