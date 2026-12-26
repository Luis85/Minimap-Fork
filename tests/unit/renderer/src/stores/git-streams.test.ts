/** Branch, Checkout und Worktrees kommen aus den Strömen `git.watch-*` (git/12): ein Abonnement je Fenster, bis zum letzten Nutzer. */
import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, expect, it, vi } from 'vitest'
import { useGitBranchStore } from '@src/renderer/src/stores/git-branch'
import { useGitCheckoutStore } from '@src/renderer/src/stores/git-checkout'
import { useWorktreesStore } from '@src/renderer/src/stores/worktrees'
import { fakeApi } from '@tests/unit/api-module'

beforeEach(() => setActivePinia(createPinia()))
const clean = { changes: 0, conflicts: 0, ahead: null, behind: null, operation: null }

it('Branch und Checkout: der Stand, dann jede Änderung; der letzte Nutzer bestellt ab', async () => {
  const { streams } = fakeApi()
  streams.stream('git.watch-branch', () => ({ branch: 'main' }))
  streams.stream('git.watch-checkout', () => ({ checkout: clean }))
  const [branch, checkout] = [useGitBranchStore(), useGitCheckoutStore()]
  const stops = [branch.watch(), branch.watch(), checkout.watch(), checkout.watch()]
  await flushPromises()
  expect([branch.branch, checkout.checkout]).toEqual(['main', clean])
  expect([streams.open('git.watch-branch'), streams.open('git.watch-checkout')]).toEqual([[{}], [{}]])
  streams.change('git.watch-branch', { branch: null })
  streams.change('git.watch-checkout', { checkout: { ...clean, changes: 2 } })
  expect([branch.branch, checkout.checkout?.changes]).toEqual([null, 2])
  for (const stop of stops) stop()
  await flushPromises()
  expect([streams.open('git.watch-branch'), streams.open('git.watch-checkout')]).toEqual([[], []])
  expect(checkout.checkout).toBeNull()
})

it('bricht der Strom der Worktrees ab, gilt der letzte Stand, bis er wieder beginnt', async () => {
  vi.useFakeTimers()
  try {
    const { streams } = fakeApi()
    let support: 'git' | 'none' = 'git'
    streams.stream('git.watch-worktrees', () => ({ support, worktrees: [] }))
    const store = useWorktreesStore()
    store.follow()
    await flushPromises()
    expect(store.available).toBe(true)
    support = 'none'
    streams.breakOff('git.watch-worktrees', 'operation-failed')
    expect(store.available).toBe(true)
    await vi.advanceTimersByTimeAsync(2_000)
    expect(store.available).toBe(false)
  } finally {
    vi.useRealTimers()
  }
})
