/** Ändert sich die Installation von Git, liest der Checkout neu (git/08). */
import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { expect, it } from 'vitest'
import { useGitCheckoutStore } from '@src/renderer/src/stores/git-checkout'
import type { GitRequirement } from '@src/shared/git/git-requirement'
import { fakeApi } from '@tests/unit/api-module'

const ID = 'git.watch-requirement'
const ready: GitRequirement = {
  installation: { state: 'ready', file: '/bin/git', version: '2.45.0' },
  repository: 'ready'
}
const missing: GitRequirement = {
  installation: { state: 'missing', file: null, version: null },
  repository: 'unchecked'
}

it('beobachtet neu nach einem Wechsel, nicht beim ersten Stand, und bestellt mit dem letzten Nutzer ab', async () => {
  setActivePinia(createPinia())
  const { git, streams } = fakeApi()
  streams.stream(ID, () => missing)
  const stop = useGitCheckoutStore().watch()
  await flushPromises()
  expect(git.watchCheckout).toHaveBeenCalledTimes(1)
  streams.change(ID, ready)
  await flushPromises()
  expect(git.watchCheckout).toHaveBeenCalledTimes(2)
  // Nur das Repository änderte sich: Das meldet schon der Beobachter des Checkouts.
  streams.change(ID, { ...ready, repository: 'no-commits' })
  await flushPromises()
  expect(git.watchCheckout).toHaveBeenCalledTimes(2)
  stop()
  await flushPromises()
  expect(streams.open(ID)).toEqual([])
})
