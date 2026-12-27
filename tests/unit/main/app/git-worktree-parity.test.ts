/**
 * Ein Handler, zwei Wege (git/12): Fenster und CLI bekommen für jede lesende Operation `git.*` zu Worktrees und Prüfung
 * dieselbe Antwort, ein Aufrufer unter ihrer Stufe einen Grund. Der Kern nimmt jeden Worktree und Commit, den Git ihm für
 * die Umgebung nennt, auch wenn kein Fenster ihn je zeigte.
 */
import { describe, expect, it, vi } from 'vitest'
import type { GitFiles } from '@src/main/ports/git-files'
import type { GrantLevel } from '@src/shared/agent-api/access'
import { gitWorktreeOperations } from '@src/shared/plugins/git/worktree-operations'
import { gitOfWorlds, HASH } from '@tests/fakes/git-world'
import { gitOutput } from '@tests/fakes/git-cli'
import { fakeWorktreeFiles } from '@tests/fakes/worktree-files'
import { U } from '@tests/support/agent-api-example'
import { facesOf } from '@tests/support/board-faces'
import { gateOfGit } from '@tests/support/git-operations'

const PATH = 'src/karte.ts'
const TREE = `${U}.worktrees/neben`
const TICKET = '.scratch/karte/issues/01-a.md'
const STAMP = 'a'.repeat(64)

type Given = Partial<Parameters<typeof gateOfGit>[0]>

const files = {
  ...fakeWorktreeFiles([U, TREE]),
  kind: async (path: string) => ([U, TREE, `${U}/.git`].includes(path) ? ('directory' as const) : undefined),
  readText: async () => undefined,
  readReviewFile: async () => ({ text: 'Inhalt\n' })
} as GitFiles
const worlds = () =>
  gitOfWorlds((repo) => ([U, TREE].includes(repo) ? { path: PATH, text: 'thema', worktree: TREE } : undefined))
const position = { path: PATH, source: 'open', stamp: STAMP, scroll: 7, fileMode: false, query: '', filter: 'all' }
const saved = {
  accepted: [{ path: PATH, source: 'open', stamp: STAMP }],
  position: { ...position, group: 'file' }
} as const
const reviews = { read: vi.fn(() => saved as never) }
const approvals = { commandsOf: () => ['npm ci'] }
const faces = (level?: GrantLevel, more: Given = {}) =>
  facesOf((access) => gateOfGit({ ...{ cli: worlds(), files, reviews, approvals }, ...more }, access), level)

const target = (kind: string, more: object = {}) => ({ worktree: TREE, comparison: { kind, ...more }, path: PATH })
const review = { path: TREE, file: PATH, source: 'open' }

/** Je Operation eine Eingabe und etwas, das nur eine wirkliche Antwort enthält. */
const CASES: [string, object, unknown][] = [
  ['git.watch-branch', {}, { branch: null }],
  ['git.watch-checkout', {}, { checkout: { changes: 1, conflicts: 0, operation: null } }],
  ['git.watch-worktrees', {}, { support: 'git', worktrees: [{ path: TREE, branch: 'neben' }] }],
  [
    'git.worktree-details',
    { path: TREE },
    { head: HASH, commits: [{ hash: HASH }], fileCount: 1, uncommitted: [{ path: PATH }] }
  ],
  ['git.worktree-commit', { worktree: TREE, hash: HASH }, { files: [{ path: PATH }], fileCount: 1 }],
  ['git.worktree-diff', target('uncommitted'), { patch: expect.stringContaining('+thema'), change: 'modified' }],
  ['git.review-diff', review, { stamp: expect.stringMatching(/^[a-f0-9]{64}$/), hunks: [{}] }],
  ['git.worktree-text', review, { text: 'Inhalt\n' }],
  ['git.file-review', { ticket: TICKET, worktree: TREE }, { accepted: [{ path: PATH }] }],
  ['git.markdown-head', { path: 'docs/a.md' }, { path: 'docs/a.md', revision: HASH, text: 'thema' }],
  ['git.setup-approval', {}, { commands: ['npm ci'] }],
  ['git.clean-up-preview', { path: TREE }, { path: TREE, branch: 'neben', ignored: [PATH], untracked: [] }],
  ['git.remove-entries-preview', {}, { entries: [] }]
]

it('jede Operation der Gruppe ist hier genannt: lesend, Stufe Sehen, kein eigenes Werkzeug', () => {
  expect(CASES.map(([id]) => id).toSorted()).toEqual(gitWorktreeOperations.map(({ id }) => id).toSorted())
  for (const operation of gitWorktreeOperations) {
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

describe('was der Kern für die Umgebung kennt, nicht was ein Fenster sah', () => {
  it('ein bekannter Worktree liest über jeden Vergleich, ohne dass jemand vorher Einzelheiten las', async () => {
    const { cli } = await faces('see')
    for (const input of [target('branch'), target('uncommitted'), target('commit', { hash: HASH })])
      expect(await cli('git.worktree-diff', input)).toMatchObject({ patch: expect.stringContaining('+thema') })
  })

  it('ein fremder Pfad ist unknown-worktree, auch der Hauptordner und ein Ordner im Worktree', async () => {
    const { window, cli } = await faces('see')
    const unknown = { reason: 'unknown-worktree' }
    for (const worktree of ['/fremd', U, `${TREE}/src`]) {
      for (const ask of [window, cli]) {
        expect(await ask('git.worktree-diff', { ...target('uncommitted'), worktree }), worktree).toEqual(unknown)
        expect(await ask('git.worktree-diff', { ...target('commit', { hash: HASH }), worktree })).toEqual(unknown)
        expect(await ask('git.worktree-commit', { worktree, hash: HASH }), worktree).toEqual(unknown)
        expect(await ask('git.review-diff', { ...review, path: worktree }), worktree).toEqual(unknown)
        expect(await ask('git.worktree-text', { ...review, path: worktree }), worktree).toEqual(unknown)
        expect(await ask('git.worktree-details', { path: worktree }), worktree).toEqual(unknown)
        expect(await ask('git.clean-up-preview', { path: worktree }), worktree).toEqual(unknown)
      }
    }
  })

  it('ein Hash oder eine Datei, die Git dort nicht nennt, ist unlisted', async () => {
    const { window, cli } = await faces('see')
    const hash = 'e'.repeat(40)
    for (const ask of [window, cli]) {
      expect(await ask('git.worktree-commit', { worktree: TREE, hash })).toEqual({ reason: 'unlisted' })
      expect(await ask('git.worktree-diff', target('commit', { hash }))).toEqual({ reason: 'unlisted' })
      expect(await ask('git.worktree-diff', { ...target('branch'), path: 'fremd.ts' })).toEqual({ reason: 'unlisted' })
      expect(await ask('git.worktree-text', { ...review, file: 'fremd.ts' })).toEqual({ reason: 'unreadable' })
    }
  })
})

it('git.file-review nennt die angenommenen Dateien ohne die Leseposition; ohne Prüfung keine', async () => {
  const { window, cli } = await faces('see')
  const input = { ticket: TICKET, worktree: TREE }
  for (const ask of [window, cli]) expect(await ask('git.file-review', input)).toEqual({ accepted: saved.accepted })
  expect(reviews.read).toHaveBeenLastCalledWith(U, input)
  const none = await faces('see', { reviews: { read: () => null } })
  expect(await none.cli('git.file-review', input)).toEqual({ accepted: [] })
  const broken = await faces('see', { reviews: { read: () => ({ reason: 'unavailable' }) } })
  expect(await broken.cli('git.file-review', input)).toEqual({ reason: 'unavailable' })
})

it('ohne Zustimmung nennt git.setup-approval keine Befehle, statt eine leere Liste', async () => {
  const { cli } = await faces('see', { approvals: { commandsOf: () => undefined } })
  expect(await cli('git.setup-approval', {})).toEqual({ commands: null })
})

it('jeder Grund heißt mit Bindestrich: kein Hauptordner, nichts Lesbares, kein Repository', async () => {
  const ask = async (more: Given, id: string, input: object = {}) => (await faces('see', more)).cli(id, input)
  const silent = { cli: gitOfWorlds(() => undefined) }
  for (const [id, input] of [
    ['git.worktree-details', { path: TREE }],
    ['git.clean-up-preview', { path: TREE }],
    ['git.remove-entries-preview', {}],
    ['git.worktree-commit', { worktree: TREE, hash: HASH }]
  ] as const)
    expect(await ask(silent, id, input), id).toEqual({ reason: 'git-failed' })
  const elsewhere = worlds()
  elsewhere.listWorktrees = async () => gitOutput(`worktree /anderswo\nHEAD ${HASH}\nbranch refs/heads/main\n\n`)
  expect(await ask({ cli: elsewhere }, 'git.remove-entries-preview')).toEqual({ reason: 'not-main-folder' })
  const bare = { files: { ...files, kind: async () => undefined } }
  expect(await ask(bare, 'git.markdown-head', { path: 'a.md' })).toEqual({ reason: 'no-repository' })
})
