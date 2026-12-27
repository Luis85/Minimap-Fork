/**
 * Ein Handler, zwei Wege (git/08): Fenster und CLI bekommen für jede lesende Operation `git.*` dieselbe Antwort, ein
 * Aufrufer unter ihrer Stufe einen Grund, und keine Antwort nennt Anmeldedaten.
 */
import { describe, expect, it, vi } from 'vitest'
import type { GitFiles } from '@src/main/ports/git-files'
import { gitOperations } from '@src/shared/plugins/git/operations'
import type { Session } from '@src/shared/session'
import { gitOfWorlds, HASH, STASH } from '@tests/fakes/git-world'
import { sid } from '@tests/fakes/session-id'
import { U } from '@tests/support/agent-api-example'
import { facesOf } from '@tests/support/board-faces'
import { gateOfGit, READY } from '@tests/support/git-operations'
import type { GrantLevel } from '@src/shared/agent-api/access'
import type { GitReadingParts } from '@src/main/git/git-reading'

const PATH = 'src/karte.ts'
const files: GitFiles = {
  kind: async (path) => (path === `${U}/.git` ? 'directory' : undefined),
  readText: async () => undefined,
  readTextInside: async (_root, path) => (path === PATH ? 'Inhalt\n' : undefined),
  readTextLimited: async (path) => (path.endsWith('config') ? '[remote "origin"]\n' : undefined),
  mtime: async () => 1_700_000_000_000,
  fileStamp: async () => 'stand'
}
const session = (more: Partial<Session>): Session => ({
  ...{ id: sid('s1'), cwd: U, lastActivity: 0, archived: false, status: 'running', title: 'Board' },
  ...more
})
const parts = (more: Partial<GitReadingParts> = {}) => ({
  cli: gitOfWorlds((repo) => (repo === U ? { path: PATH, text: 'thema' } : undefined)),
  files,
  sessions: async () => [session({ location: 'app' })],
  ...more
})
const faces = (level?: GrantLevel, more: Partial<GitReadingParts> = {}) =>
  facesOf((access) => gateOfGit(parts(more), access), level)

/** Je Operation eine Eingabe und etwas, das nur eine wirkliche Antwort enthält. */
const CASES: [string, object, unknown][] = [
  ['git.working-state', {}, { branch: 'thema', changes: [{ path: PATH }] }],
  ['git.history', { count: 5 }, { line: [{ hash: HASH, subject: 'thema' }], more: false }],
  ['git.show-commit', { hash: HASH }, { subject: 'thema', files: [{ path: PATH }], fileCount: 1 }],
  [
    'git.diff',
    { target: { kind: 'commit', hash: HASH, path: PATH, from: null } },
    { patch: expect.stringContaining('+thema'), truncated: false }
  ],
  [
    'git.compare',
    { base: HASH, tip: HASH, path: PATH },
    { files: [{ path: PATH }], patch: expect.stringMatching('thema') }
  ],
  ['git.inspect', { query: { kind: 'file', hash: HASH, path: PATH } }, { text: 'thema\n' }],
  ['git.stashes', {}, { stashes: [{ hash: STASH.hash, message: 'thema' }] }],
  [
    'git.stash-files',
    STASH,
    {
      files: [
        { path: PATH, untracked: false },
        { path: PATH, untracked: true }
      ]
    }
  ],
  ['git.sync-info', {}, { fetchedAt: 1_700_000_000_000, remotes: ['origin'] }],
  ['git.branches', {}, { local: [{ name: 'thema', current: true }, { name: 'neben' }] }],
  ['git.discard-preview', { tracked: [], untracked: ['neu.txt'] }, { proof: null }],
  ['git.sessions-in-folder', {}, { sessions: [{ title: 'Board', status: 'running' }] }],
  ['git.watch-requirement', {}, { installation: READY, repository: 'ready' }]
]

it('jede Operation der Gruppe ist hier genannt: lesend, Stufe Sehen, kein eigenes Werkzeug', () => {
  expect(CASES.map(([id]) => id).toSorted()).toEqual(gitOperations.map(({ id }) => id).toSorted())
  for (const operation of gitOperations) {
    expect(operation, operation.id).toMatchObject({ access: 'see', effect: 'read' })
    expect(operation, operation.id).not.toHaveProperty('mcpTool')
  }
})

describe.each(CASES)('%s', (operation, input, answer) => {
  it('Fenster und CLI bekommen dieselbe Antwort', async () => {
    const { window, cli } = await faces('see')
    const shown = await window(operation, input)
    expect(shown).toMatchObject(answer as object)
    expect(await cli(operation, input)).toEqual(JSON.parse(JSON.stringify(shown)))
  })

  it('unter „Sehen“ kommt ein Grund, kein Wert; das Fenster braucht keine Stufe', async () => {
    for (const level of [undefined, 'view'] as const) {
      const { window, cli } = await faces(level)
      expect(await cli(operation, input)).toEqual({ reason: 'access-pending' })
      expect(await window(operation, input)).not.toHaveProperty('reason')
    }
  })
})

it('das Reflog nennt einem Agenten keine Anmeldedaten aus einer Adresse', async () => {
  const { window, cli } = await faces('see')
  const input = { query: { kind: 'reflog' } }
  expect(await cli('git.inspect', input)).toMatchObject({
    text: expect.stringContaining('pull https://example.com/x.git')
  })
  // Dem Nutzer zeigt das Fenster, was Git sagt, wie vorher.
  expect(await window('git.inspect', input)).toMatchObject({ text: expect.stringContaining('ada:geheimes-token@') })
})

it('eine lange Namensliste ist auch für einen Agenten gekürzt und gekennzeichnet', async () => {
  const cli = gitOfWorlds(() => ({ path: PATH, text: 'thema' }))
  const names = Array.from({ length: 30_000 }, (_, at) => `src/${'ordner/'.repeat(5)}${at}.ts\0`).join('')
  cli.inspectRepository = async () => ({ stdout: names, stderr: '', exitCode: 0 })
  const input = { query: { kind: 'tree', hash: HASH } }
  const faced = await faces('see', { cli })
  const said = (await faced.cli('git.inspect', input)) as { text: string; truncated: boolean }
  expect(said.truncated).toBe(true)
  expect(said.text.length).toBeLessThanOrEqual(1_000_000)
  expect(said).toEqual(await faced.window('git.inspect', input))
})

it('jeder Grund hat einen Namen mit Bindestrich: kein Repository, kein Git, nichts Lesbares', async () => {
  const ask = async (more: Partial<GitReadingParts>, id = 'git.working-state', input: object = {}) =>
    (await faces('see', more)).cli(id, input)
  expect(await ask({ files: { ...files, kind: async () => undefined } })).toEqual({ reason: 'no-repository' })
  expect(await ask({ cli: gitOfWorlds(() => undefined) })).toEqual({ reason: 'git-failed' })
  const cli = gitOfWorlds(() => undefined)
  cli.status = async () => ({ reason: 'missing' })
  expect(await ask({ cli })).toEqual({ reason: 'git-missing' })
  expect(await ask({}, 'git.diff', { target: { kind: 'staged', path: 'fremd.ts', from: null } })).toEqual({
    reason: 'not-found'
  })
})

describe('git.sessions-in-folder: nie eine leere Liste, wenn die Belegung unklar ist', () => {
  const ask = async (more: Partial<GitReadingParts>) => (await faces('see', more)).cli('git.sessions-in-folder', {})

  it('null, wenn von einer Session niemand weiß, wo sie läuft', async () => {
    expect(await ask({ sessions: async () => [session({ location: 'app' }), session({ id: sid('s2') })] })).toEqual({
      sessions: null
    })
  })

  it('preview-unavailable, wenn sich die Sessions nicht lesen lassen', async () => {
    const sessions = vi.fn().mockRejectedValue(new Error('weg'))
    expect(await ask({ sessions })).toEqual({ reason: 'preview-unavailable' })
  })

  it('liest erst nach dem ersten Blick auf die Worktrees und folgt ihnen nur so lange', async () => {
    const order: string[] = []
    const worktrees = {
      follow: () => {
        order.push('folgen')
        return { dispose: () => void order.push('Ende') }
      },
      looked: async () => {
        await Promise.resolve()
        order.push('Blick')
      }
    }
    const sessions = async () => {
      order.push('Sessions')
      return [session({ location: 'app', worktree: `${U}/wt` })]
    }
    expect(await ask({ worktrees, sessions })).toEqual({ sessions: [] })
    expect(order).toEqual(['folgen', 'Blick', 'Sessions', 'Ende'])
  })
})
