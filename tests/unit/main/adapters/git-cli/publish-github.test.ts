import { it, expect, vi } from 'vitest'
import { parse } from 'valibot'
import { githubAction } from '@src/main/adapters/git-cli/publish-github'
import { gitStatus } from '@src/shared/sessions/native-git'
import { nativeSessionId } from '@src/shared/sessions/native-values'

const state = parse(gitStatus, {
  cwd: '/repo',
  branch: 'feature/test',
  head: '1'.repeat(40),
  version: 'c'.repeat(64),
  staged: [],
  repository: 'example/repo',
  bases: ['main'],
  base: 'main',
  remoteBase: true,
  comparison: null,
  subject: 'Feature'
})
const common = {
  sessionId: parse(nativeSessionId, '027b2e9a-bffc-4d8c-89e2-10665685212b'),
  base: 'main',
  version: state.version,
  confirmed: true
} as const
const create = { ...common, action: 'create', title: 'Test', body: 'Body' } as const
const feedback = { ...common, action: 'feedback' } as const
const pr = {
  number: 33,
  head: { ref: state.branch, sha: state.head, repo: { full_name: state.repository } },
  base: { ref: 'main' }
}
it('erstellt erst nach dem Abgleich des veröffentlichten Commits einen Pull Request', async () => {
  const gh = vi
    .fn()
    .mockResolvedValueOnce(true)
    .mockResolvedValueOnce({ object: { sha: state.head } })
    .mockResolvedValueOnce(pr)
  expect(await githubAction(gh, state, create)).toEqual({ value: { action: 'create', number: 33 } })
  expect(gh.mock.calls[2]?.[0]).toEqual([
    'api',
    '--hostname',
    'github.com',
    'repos/example/repo/pulls',
    '-X',
    'POST',
    '-f',
    'base=main',
    '-f',
    'head=feature/test',
    '-f',
    'title=Test',
    '-f',
    'body=Body'
  ])
})
it('verweigert fehlende Anmeldung, abweichenden Stand und falsches Ziel', async () => {
  const gh = vi
    .fn()
    .mockResolvedValueOnce(undefined)
    .mockResolvedValueOnce(true)
    .mockResolvedValueOnce({ object: { sha: 'other' } })
  expect(await githubAction(gh, state, create)).toEqual({ reason: 'signed-out' })
  expect(await githubAction(gh, state, create)).toEqual({ reason: 'wrong-run' })
  expect(await githubAction(gh, { ...state, repository: null }, create)).toEqual({ reason: 'unsupported' })
  expect(gh).toHaveBeenCalledTimes(3)
})
it('meldet einen unbestätigten Pull Request ohne Wiederholung', async () => {
  const gh = vi
    .fn()
    .mockResolvedValueOnce(true)
    .mockResolvedValueOnce({ object: { sha: state.head } })
    .mockResolvedValueOnce({})
  expect(await githubAction(gh, state, create)).toEqual({ reason: 'unclear' })
  expect(gh).toHaveBeenCalledTimes(3)
})
it('liest Prüfungen, ältere Statusmeldungen und Rückmeldungen ausschließlich zum aktuellen Commit', async () => {
  const user = { login: 'dev' }
  const gh = vi
    .fn()
    .mockResolvedValueOnce(true)
    .mockResolvedValueOnce([pr])
    .mockResolvedValueOnce({
      total_count: 1,
      check_runs: [{ name: 'Tests', status: 'completed', conclusion: 'failure', output: { summary: 'Failed' } }]
    })
    .mockResolvedValueOnce({ total_count: 1, statuses: [{ context: 'build', state: 'success', description: 'ok' }] })
    .mockResolvedValueOnce([{ user, state: 'COMMENTED', body: 'Review' }])
    .mockResolvedValueOnce([{ user, path: 'a.ts', line: 9, body: 'Rückfrage' }])
    .mockResolvedValueOnce([{ user, body: 'Weitere Details' }])
  const reply = await githubAction(gh, state, feedback)
  expect(reply).toMatchObject({
    value: {
      action: 'feedback',
      number: 33,
      partial: false,
      items: [
        { kind: 'check', heading: 'Tests · failure', body: 'Failed' },
        { kind: 'check', heading: 'build · success' },
        { kind: 'review', body: 'Review' },
        { kind: 'comment', heading: 'dev · a.ts:9', body: 'Rückfrage' },
        { kind: 'comment', body: 'Weitere Details' }
      ]
    }
  })
  expect(gh.mock.calls.some((row) => row[0].includes('POST'))).toBe(false)
})
it('kennzeichnet fehlende Ergebnisse und liefert keine fremden Kommentare', async () => {
  const gh = vi.fn().mockResolvedValueOnce(true).mockResolvedValueOnce([])
  expect(await githubAction(gh, state, feedback)).toEqual({ reason: 'missing' })
  gh.mockResolvedValueOnce(true).mockResolvedValueOnce([{ ...pr, head: { ...pr.head, sha: 'wrong' } }])
  expect(await githubAction(gh, state, feedback)).toEqual({ reason: 'wrong-run' })
  gh.mockResolvedValueOnce(true).mockResolvedValueOnce([pr])
  expect(await githubAction(gh, state, feedback)).toMatchObject({ value: { partial: true, items: [] } })
})
