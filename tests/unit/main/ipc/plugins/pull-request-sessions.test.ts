// Die Fähigkeit `pull-request-sessions` der Erweiterung Pull Requests (remote-control/13): Ort und Verknüpfung.
import { expect, it, vi } from 'vitest'
import { newRecord } from '@src/main/pull-requests/records'
import { pullRequestSessions } from '@src/main/ipc/plugins/pull-requests/sessions'
import { root, setup } from './pull-request-capabilities.testutil'

it('nennt den Worktree, in dem der Branch jetzt liegt, und die verknüpften Sessions, ohne GitHub zu fragen', async () => {
  const { sessions, remote, git } = setup()
  const offer = sessions()!
  expect(await offer.place({ root, id: 'pr-csv' })).toEqual({
    value: { worktree: '/shop', branch: 'csv', sessions: [] }
  })
  expect(await offer.place({ root, id: 'pr-ohne' })).toEqual({
    value: { worktree: null, branch: 'ohne', sessions: [] }
  })
  for (const id of ['pr-alt', 'fremd']) expect(await offer.place({ root, id })).toEqual({ reason: 'missing' })
  // Derselbe Ordner, inzwischen auf einem anderen Branch.
  git.workflow.listWorktrees = async () => ({
    value: 'worktree /shop\nHEAD ' + 'a'.repeat(40) + '\nbranch refs/heads/anderer\n\n'
  })
  expect(await offer.place({ root, id: 'pr-csv' })).toEqual({ value: { worktree: null, branch: 'csv', sessions: [] } })
  for (const call of Object.values(remote)) expect(call).not.toHaveBeenCalled()
})

it('findet den Worktree auch für einen Pull Request, den der Rechner nur von GitHub kennt, nie für einen Fork', async () => {
  const { view, sessions, remote } = setup()
  const known = (number: number, fork?: true) => ({
    ...newRecord(`github-${number}`, {
      title: 'Idee',
      description: '',
      branch: 'csv',
      base: 'main',
      tickets: [],
      contextId: ''
    }),
    local: false,
    platform: {
      kind: 'github' as const,
      number,
      url: '',
      draft: true,
      head: 'c'.repeat(40),
      labels: [],
      author: 'kim',
      repository: 'org/shop',
      ...(fork && { fork })
    }
  })
  Object.assign(remote, {
    refresh: async () => ({ value: { items: [known(7), known(8, true)], login: 'kim' } }),
    texts: async () => []
  })
  await view()!.refresh({ root })
  const at = (id: string) => sessions()!.place({ root, id })
  expect(await at('github-7')).toEqual({ value: { worktree: '/shop', branch: 'csv', sessions: [] } })
  expect(await at('github-8')).toEqual({ value: { worktree: null, branch: 'csv', fork: true, sessions: [] } })
})

it('verknüpft eine Session einmal, auch bei zwei Aufrufen, und keine mit einem fehlenden Pull Request', async () => {
  const offer = setup().sessions()!
  const link = (id: string, session: string) => offer.link({ root, id, session })
  expect([await link('pr-csv', 's1'), await link('pr-csv', 's1'), await link('pr-csv', 's2')]).toEqual([
    { value: true },
    { value: true },
    { value: true }
  ])
  expect(await offer.place({ root, id: 'pr-csv' })).toMatchObject({ value: { sessions: ['s1', 's2'] } })
  expect(await link('fremd', 's1')).toEqual({ reason: 'missing' })
})

it('nennt alle mit Stand und verknüpften Sessions und löst nur die genannten (remote-control/238)', async () => {
  const offer = setup().sessions()!
  for (const session of ['s1', 's2']) await offer.link({ root, id: 'pr-csv', session })
  const unlink = (id: string) => offer.unlink({ root, id, sessions: ['s1', 'nie-verknuepft'] })
  expect(await unlink('pr-csv')).toEqual({ value: true })
  expect(await unlink('pr-csv')).toEqual({ value: true })
  expect(await unlink('fremd')).toEqual({ reason: 'missing' })
  const known = await offer.known({ root })
  expect('value' in known && known.value.find(({ id }) => id === 'pr-csv')).toMatchObject({
    state: 'open',
    sessions: ['s2']
  })
})

it('wartet mit der Verknüpfung, solange eine andere Aktion läuft, aber nicht endlos', async () => {
  const list = vi.fn(async () => ({ reason: 'busy' as const }))
  const wait = vi.fn(async () => undefined)
  const offer = pullRequestSessions({ list, change: vi.fn(), place: vi.fn(), places: vi.fn() }, wait)
  expect(await offer.link({ root, id: 'pr-csv', session: 's1' })).toEqual({ reason: 'busy' })
  expect(list).toHaveBeenCalledTimes(4)
  expect(wait.mock.calls).toEqual([[200], [600], [1500]])
})
