import { expect, it, vi } from 'vitest'
import { pathPlatformFor } from '@src/shared/path-containment'
import { createNativeFolders } from '@src/main/git'
import { lendWriter } from '@src/main/sessions/background-writer'
import { startNewSession } from '@src/main/sessions/new-session'
import { terminalOccupancy } from '@src/shared/sessions/checkout-occupancy'
import { fakePage } from '@tests/fakes/connection'
import { sid } from '@tests/fakes/session-id'
import { dependencies, folder, pageId, releaseNewSessionsOf, terminals } from './new-session-fakes'

it.each(['running', 'free'] as const)(
  'nach Schritt eins entscheidet die gelistete Gemini-Session (%s)',
  async (status) => {
    const id = sid('f6e4d280-06e1-4129-82cb-58ffe095f410')
    const page = fakePage(pageId())
    const platform = pathPlatformFor(process.platform)
    let visible = false
    const row = {
      id,
      status,
      cwd: folder,
      title: 'Gemini',
      location: 'app' as const,
      lastActivity: 1,
      resuming: false,
      stopping: false
    }
    const folders = createNativeFolders({
      platform,
      linked: async () => [],
      realPath: async (path) => path,
      directoryId: async (path) => path,
      reserve: () => ({ dispose: vi.fn() }),
      occupied: async () => (path, owner) =>
        terminalOccupancy(
          platform,
          path,
          visible ? [row] : [],
          false,
          undefined,
          owner?.kind === 'workflow' ? new Map([[id, 2]]) : undefined
        )
    })
    const step = () => folders.claimWriter(folder, folder, { kind: 'workflow', canShare: () => false })
    const first = await step()
    if ('reason' in first) throw Error(first.reason)
    const owner = lendWriter(first.value)
    const deps = {
      ...dependencies(vi.fn()),
      reserveManual: owner.take,
      directTerminalFor: () => ({
        startCommand: async () => ({ ok: true as const, value: { file: 'agy', args: [], env: {}, startMarker: null } }),
        resumeCommand: vi.fn()
      }),
      createSessionId: () => id
    }
    expect(
      await startNewSession(deps, folder, { folder: '', providerId: 'gemini', prompt: 'Hallo' }, page, vi.fn())
    ).toEqual({ ok: true, sessionId: id })
    const pending = terminals.takeDirectCommand(id, page)?.reservation
    const pty = pending?.take()
    expect(pty).toBeDefined()
    owner.dispose()
    expect(await step()).toEqual({ reason: 'busy' })
    visible = true
    pending!.started(true)
    try {
      const next = await step()
      if (status === 'running') expect(next).toEqual({ reason: 'busy' })
      else expect(next).toHaveProperty('value')
      if ('value' in next) next.value.dispose()
      const confirmGitWrite = vi.fn(async () => true)
      for (const writer of [
        { kind: 'terminal', attended: true },
        { kind: 'git', confirmGitWrite }
      ] as const) {
        const result = await folders.claimWriter(folder, folder, writer)
        if ('reason' in result) throw Error(result.reason)
        result.value.dispose()
      }
      expect(confirmGitWrite).toHaveBeenCalledOnce()
    } finally {
      pty!.dispose()
      releaseNewSessionsOf(page)
    }
  }
)
