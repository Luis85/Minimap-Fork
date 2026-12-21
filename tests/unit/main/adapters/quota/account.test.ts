import { it, expect, vi } from 'vitest'
import { accountQuotas } from '@src/main/adapters/quota'
import { claudeQuota } from '@src/main/adapters/quota/claude'
import type { ClaudeProcess } from '@src/main/ports/claude-cli'
import { cliCallsOn } from '@tests/fakes/cli-calls'

it('liest aufgeteilte Claude-Antworten ohne Prompt oder gespeicherte Session', async () => {
  const signal = new AbortController().signal
  const printClaude: ClaudeProcess['printClaude'] = async (args, options, write) => {
    expect(args).toContain('--no-session-persistence')
    // Ohne --safe-mode, aber ohne MCP-Server des Nutzers (agenten-zugriff/11).
    expect(args).not.toContain('--safe-mode')
    expect(args).toContain('--strict-mcp-config')
    expect(JSON.parse(args[args.indexOf('--mcp-config') + 1]!)).toEqual({ mcpServers: {} })
    expect(options.signal).toBe(signal)
    expect(JSON.parse(options.stdin)).toEqual({
      type: 'control_request',
      request_id: 'quota',
      request: { subtype: 'get_usage', skip_behaviors: true }
    })
    const line = JSON.stringify({
      type: 'control_response',
      response: {
        request_id: 'quota',
        subtype: 'success',
        response: { rate_limits: { seven_day: { utilization: 42 } } }
      }
    })
    write(line.slice(0, 20))
    write(line.slice(20) + '\n')
    return { exitCode: 0, stderr: '' }
  }
  const windows = await claudeQuota(cliCallsOn({ printClaude }), signal)
  expect(windows).toMatchObject([{ minutes: 10080, used: 42 }])
})
it('verwirft fehlgeschlagene Claude-Abfragen', async () => {
  const windows = await claudeQuota(
    cliCallsOn({ printClaude: async () => ({ reason: 'failed' }) }),
    new AbortController().signal
  )
  expect(windows).toEqual([])
})
it('erkennt Antigravity über die Programmsuche, ohne die CLI zu starten (cli-aufrufe/07)', async () => {
  const locate = vi.fn(async (provider: string) =>
    provider === 'antigravity' ? { file: '/opt/agy/bin/agy' } : { reason: 'program-missing' as const }
  )
  const source = accountQuotas(locate, cliCallsOn({})).find((s) => s.id === 'antigravity')
  expect(await source?.installed?.()).toBe(true)
  expect(locate).toHaveBeenCalledWith('antigravity')
  const missing = accountQuotas(async () => ({ reason: 'program-incompatible' }), cliCallsOn({}))
  expect(await missing.find((s) => s.id === 'antigravity')?.installed?.()).toBe(false)
  expect(await missing.find((s) => s.id === 'codex')?.read(new AbortController().signal)).toEqual([])
  // Eine Batch-Datei startet ohne Shell nicht: kein Kontingent, wie vor der einen Suche.
  const batch = accountQuotas(async () => ({ file: 'C:\\npm\\agy.cmd' }), cliCallsOn({}))
  expect(await batch.find((s) => s.id === 'antigravity')?.installed?.()).toBe(false)
})
