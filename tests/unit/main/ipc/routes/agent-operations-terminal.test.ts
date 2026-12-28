import { expect, it, vi } from 'vitest'
import { askForTerminal } from '@src/main/ipc/routes/agent-operations'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import { entryPath } from '@src/shared/brands'
import { targets } from '@src/shared/provider-settings'
import { fakePage } from '@tests/fakes/connection'
import { environment } from './shell-environment'
import { terminalGate } from './terminal-gate'

const input = { instanceId: targets.direct.instanceId, prompt: 'Prüfe die Ausgabe' }

function setup() {
  const page = fakePage(7)
  const scopes = createConnectionScopes(vi.fn())
  const gate = terminalGate()
  const answer = vi.spyOn(gate, 'answer')
  const parts = { gate, registry: { environmentOf: () => environment }, scopeOf: scopes.scopeOf }
  return { page, parts, answer, scopes }
}

it.each(['permission-required', 'no-folder'] as const)(
  'meldet %s für den bestehenden Worktree am Tor und im Shell-Tab',
  async (reason) => {
    const { page, parts, answer, scopes } = setup()
    const worktree = 'D:\\stand'
    try {
      const result = await askForTerminal(parts, page, { ...input, worktree }, async () => ({ reason }))
      expect(result).toEqual({ reason })
      expect(answer).toHaveBeenCalledWith(
        expect.objectContaining({
          operation: 'sessions.start',
          input: { kind: 'terminal', provider: input.instanceId, prompt: input.prompt, directory: worktree }
        })
      )
      await expect(answer.mock.results[0]!.value).resolves.toMatchObject({ reason })
    } finally {
      scopes.dispose()
    }
  }
)

it('behält einen CLI-spezifischen Grund im Fenster und nennt am Tor nur einen bekannten Grund', async () => {
  const { page, parts, answer, scopes } = setup()
  try {
    const result = await askForTerminal(parts, page, { ...input, folder: entryPath('src') }, async () => ({
      reason: 'not-installed'
    }))
    expect(result).toEqual({ reason: 'not-installed' })
    expect(answer.mock.calls[0]![0].input).toMatchObject({ directory: 'src' })
    await expect(answer.mock.results[0]!.value).resolves.toMatchObject({ reason: 'unavailable' })
  } finally {
    scopes.dispose()
  }
})

it('reicht eine Ablehnung vor dem Start an das Fenster zurück', async () => {
  const { page, parts, answer, scopes } = setup()
  const launch = vi.fn(async () => ({ reason: 'unavailable' as const }))
  answer.mockResolvedValueOnce({ reason: 'permission-required' })
  try {
    expect(await askForTerminal(parts, page, input, launch)).toEqual({ reason: 'permission-required' })
    expect(launch).not.toHaveBeenCalled()
  } finally {
    scopes.dispose()
  }
})
