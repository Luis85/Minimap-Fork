import { it, expect, vi } from 'vitest'
import { parse } from 'valibot'
import { handoffRequest } from '@src/shared/sessions/native-handoff'
import { chatTerminal } from '@src/main/ipc/routes/handoff-terminal'
import { dependencies, folder, releaseNewSessionsOf, pageId } from '@tests/unit/main/sessions/new-session-fakes'
import { sid } from '@tests/fakes/session-id'
import { fakePage } from '@tests/fakes/page'
import { fakePtyPort } from '@tests/fakes/pty'
import { createWindowScopes } from '@src/main/page/window-scope'
import { createProviderRegistry, createSessionOwnership } from '@src/main/providers'
import { createTerminals } from '@src/main/terminal'
import { command, environment, files } from './shell-environment'
import { absolutePath } from '@src/shared/brands'

function launch() {
  const owner = fakePage(pageId())
  const ptys = fakePtyPort()
  const scopes = createWindowScopes(vi.fn())
  const terminals = createTerminals({
    attachSession: vi.fn(),
    pty: ptys.port,
    log: { info: vi.fn() },
    scopeOf: scopes.scopeOf
  })
  const providers = createProviderRegistry()
  providers.register({
    instanceId: 'codex',
    terminal: {
      strategy: 'direct',
      availability: async () => ({ value: { models: [] } }),
      launch: async (_cwd, _, prompt) => ({
        value: { file: 'test.exe', args: ['--', prompt ?? ''], env: {}, startMarker: null }
      })
    }
  })
  const run = vi.fn().mockResolvedValue({ stdout: 'backgrounded · c0ffee12', stderr: '', exitCode: 0 })
  const base = dependencies(run, async () => sid('c0ffee12-aaaa-4bbb-8ccc-123456789012'))
  const linked = absolutePath('D:\\feature')
  const start = chatTerminal(
    { ...base, terminalAllowed: () => true },
    {
      platform: { shellTerminal: () => command },
      terminals,
      registry: { environmentOf: () => environment },
      files,
      worktrees: {
        reserveShellFolder: () => ({ dispose() {} }),
        reserveWorktreeShell: vi.fn(),
        rootsOf: () => [linked],
        noteUsed: vi.fn()
      },
      pathPlatform: 'win32',
      scopeOf: scopes.scopeOf,
      direct: { providers, ownership: createSessionOwnership(), policy: { allows: () => true } }
    }
  )(owner)
  const input = (providerId: string) =>
    parse(handoffRequest, {
      id: crypto.randomUUID(),
      sessionId: crypto.randomUUID(),
      sequence: 0,
      name: 'Übergeben',
      text: 'Nutze {{branch}}',
      files: ['README.md'],
      folder: { key: 'root', path: folder },
      kind: 'terminal',
      providerId,
      confirmed: true
    })
  return {
    run,
    start,
    input,
    ptys,
    linked,
    close() {
      releaseNewSessionsOf(owner)
      scopes.endScopeOf(owner)
    }
  }
}
it('startet eine getrennte Claude-CLI mit manueller Freigabe und unverändertem Text', async () => {
  const { run, start, input, close } = launch()
  try {
    expect(await start(folder, folder, input('claude'), () => false)).toHaveProperty('reason', 'permission-required')
    expect(run).not.toHaveBeenCalled()
    const result = await start(folder, folder, input('claude'), () => true)
    expect(result).toHaveProperty('value', 'c0ffee12-aaaa-4bbb-8ccc-123456789012')
    expect(run.mock.calls[0]?.[0]).toEqual(
      expect.arrayContaining(['--permission-mode=manual', 'Nutze {{branch}}\n@README.md'])
    )
  } finally {
    close()
  }
})
it('öffnet die direkte CLI in der gewählten Arbeitskopie ohne an eine bestehende PTY zu schreiben', async () => {
  const { start, input, ptys, linked, close } = launch()
  try {
    const result = await start(environment.path, linked, input('codex'), () => true)
    expect(result).toHaveProperty('value')
    expect(ptys.last().request).toMatchObject({ cwd: linked, args: ['--', 'Nutze {{branch}}\n@README.md'] })
  } finally {
    close()
  }
})
