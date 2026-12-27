/** Der Arbeitsstand eines Chats (remote-control/237): zu welchem Pull Request er gehört, auch wenn der gemergt ist. */
import { expect, it, vi } from 'vitest'
import { chatWork } from '@src/main/device-sessions/chat-work'
import { absolutePath } from '@src/shared/brands'
import type { RemotePull } from '@src/shared/remote/pulls'

type Known = { id: string; number?: number; branch?: string; state: string; sessions?: string[]; fork?: true }
const environment = { path: absolutePath('/root'), name: 'A' }
const inTree = { id: 's', kind: 'native', worktree: '/root/wt/export', cwd: '/root/wt/export' }
const inMain = { id: 's', kind: 'native', cwd: '/root' }

function workOf(known: Known[] | undefined, session: object = inTree, open = true) {
  const row = (id: string) => ({ id, title: id }) as RemotePull
  const rowsIn = vi.fn(async () => new Map([['offen', row('offen')]]))
  const pastIn = vi.fn(async (_environment: unknown, { id }: { id: string }) => row(`früher ${id}`))
  const value = known?.map((one) => ({ title: one.id, sessions: [], ...one }))
  const source = () => ({ known: async () => (value ? { value } : { reason: 'busy' }) }) as never
  const read = chatWork({ source, pulls: { rowsIn, pastIn } })
  return (branch?: string) => read({ environment, open, session } as never, branch)
}

it('folgt dem Branch des Worktrees und nie einer Verknüpfung mit dem vorigen', async () => {
  const known = [
    { id: 'alt', number: 9, branch: 'vorher', state: 'open', sessions: ['s'] },
    { id: 'offen', number: 1, branch: 'jetzt', state: 'open' }
  ]
  expect(await workOf(known)('jetzt')).toEqual({ pull: { id: 'offen', title: 'offen' } })
  expect(await workOf(known)('danach')).toEqual({})
})

it.each(['merged', 'closed'])('nennt einen, der %s ist, und lässt ihn öffnen', async (state) => {
  const known = [{ id: 'fertig', number: 3, branch: 'x', state }]
  expect(await workOf(known)('x')).toEqual({ pull: { id: 'früher fertig', title: 'früher fertig' }, state })
})

it('nimmt den offenen vor dem gemergten, sonst den jüngsten, und keinen gleich benannten aus einem Fork', async () => {
  const past = (id: string, number: number) => ({ id, number, branch: 'x', state: 'merged' })
  const open = { id: 'offen', number: 2, branch: 'x', state: 'open' }
  expect((await workOf([past('a', 7), open])('x'))?.pull?.id).toBe('offen')
  expect((await workOf([past('a', 7), past('b', 8)])('x'))?.pull?.id).toBe('früher b')
  expect(await workOf([{ ...open, fork: true }])('x')).toEqual({})
})

it('gehört im Hauptordner nur zu einem verknüpften, nicht zum gerade ausgecheckten Branch', async () => {
  const one = { id: 'offen', branch: 'main', state: 'open' }
  expect(await workOf([one], inMain)('main')).toEqual({})
  expect((await workOf([{ ...one, sessions: ['s'] }], inMain)('main'))?.pull?.id).toBe('offen')
})

it('sagt nichts, wenn der Stand nicht zu lesen oder das Projekt zu ist', async () => {
  expect(await workOf(undefined)('x')).toBeUndefined()
  expect(await workOf([], inTree, false)('x')).toBeUndefined()
})
