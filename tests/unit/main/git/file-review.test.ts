import { it, expect } from 'vitest'
import { memoryAppData } from '@tests/fakes/app-data'
import { fileReviews } from '@src/main/git/file-review'
import { reviewPatch } from '@src/main/git/worktree-diff'
it('trennt die lokale Dateiprüfung nach Umgebung, Ticket und Worktree', () => {
  const state = { accepted: [], position: null }
  const store = fileReviews(memoryAppData().appData)
  const key = { ticket: 'a', worktree: '/wt' }
  expect(store.save('/one', { ...key, state })).toBe(true)
  expect(store.read('/one', key)).toEqual(state)
  expect(store.read('/two', key)).toBeNull()
  expect(store.read('/one', { ...key, ticket: 'b' })).toBeNull()
  expect(store.read('/one', { ...key, worktree: '/other' })).toBeNull()
})
it('bindet auch ein fehlendes Zeilenende in die Version ein', () => {
  const patch = '@@ -1 +1 @@\n-x\n+y\n'
  expect(reviewPatch(patch)).not.toEqual(reviewPatch(patch + '\\ No newline at end of file\n'))
})
