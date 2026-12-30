import { expect, it } from 'vitest'
import { changedFolders } from '@src/main/sessions/session-folders'

it('nennt nur Ordner, in denen eine Session kam, ging oder den Status wechselte', () => {
  const before = [{ cwd: '/a', status: 'idle' }, { cwd: '/b', status: 'working' }, { cwd: '/c' }]
  expect(changedFolders(before, [before[2]!, before[1]!, before[0]!])).toEqual([])
  expect(changedFolders(before, [{ cwd: '/a', status: 'working' }, before[1]!, before[2]!])).toEqual(['/a'])
  expect(changedFolders(before, [before[0]!, before[1]!, { cwd: '/d' }]).sort()).toEqual(['/c', '/d'])
})

it('zählt auch eine von zwei gleichen Sessions im selben Ordner', () => {
  const one = { cwd: '/a', status: 'idle' }
  expect(changedFolders([one, one], [one])).toEqual(['/a'])
})
