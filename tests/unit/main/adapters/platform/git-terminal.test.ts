import { describe, expect, it, vi } from 'vitest'
import { gitTerminalCommand } from '@src/main/adapters/platform/git-launch'
import { createWindowsPlatform } from '@src/main/adapters/platform/win32'
import type { GitRun } from '@src/main/ports/git-cli'

describe('git sichtbar im Terminal (git-integration/04, I6)', () => {
  it('startet git selbst, ohne Argumente, mit der Umgebung, die es bekommt; Git räumt danach keinen Worktree weg', () => {
    expect(gitTerminalCommand('/usr/bin/git', { PATH: '/bin', TERM: 'xterm-256color' })).toEqual({
      file: '/usr/bin/git',
      args: [],
      env: {
        PATH: '/bin',
        TERM: 'xterm-256color',
        GIT_CONFIG_COUNT: '1',
        GIT_CONFIG_KEY_0: 'maintenance.worktree-prune.auto',
        GIT_CONFIG_VALUE_0: '0'
      },
      name: 'git'
    })
  })

  function windows(git: string | undefined) {
    const ok = { stdout: '', stderr: '', exitCode: 0 }
    return createWindowsPlatform({
      find: vi.fn(() => undefined),
      exists: vi.fn(() => false),
      run: vi.fn(async () => ok),
      findGit: vi.fn(() => git),
      runGit: vi.fn(async (): Promise<GitRun> => ok)
    })
  }

  it('Windows: git.exe aus dem PATH, ohne GIT_TERMINAL_PROMPT=0, mit TERM', async () => {
    const command = await windows('C:/Git/cmd/git.exe').gitTerminal()
    expect(command?.file).toBe('C:/Git/cmd/git.exe')
    expect(command?.env['GIT_TERMINAL_PROMPT']).toBe(process.env['GIT_TERMINAL_PROMPT'])
    expect(command?.env['TERM']).toBe('xterm-256color')
  })

  it('Windows ohne git: nichts', async () => {
    expect(await windows(undefined).gitTerminal()).toBeUndefined()
  })
})
