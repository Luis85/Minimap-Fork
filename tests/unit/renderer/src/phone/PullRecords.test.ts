// Was Akte und Plattform an der Zeile eines Pull Requests auf dem Handy ändern: beschädigt, doppelt, Azure DevOps.
import { enableAutoUnmount } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { setLanguage } from '@src/renderer/src/composables/use-i18n'
import type { RemotePullView } from '@src/shared/remote/pulls'
import { fakeComputer } from './fake-computer'
import { click, open, pairedPage } from './phone-page'

let computer: ReturnType<typeof fakeComputer>
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  computer = fakeComputer()
  computer.state.pulls = true
  vi.stubGlobal('fetch', computer.fetch)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  localStorage.clear()
  setLanguage('de')
})

const local: RemotePullView['view'] = {
  description: '',
  author: 'kim',
  assignees: [],
  branch: 'csv',
  base: 'main',
  tickets: { items: [], total: 0 }
}

it.each([
  ['de', 'unsavable', 'Datensatz beschädigt, nichts speicherbar'],
  ['de', 'unread', 'Datensatz beschädigt, nichts speicherbar'],
  ['de', 'newer-version', 'Datensatz zu neu, nichts speicherbar'],
  ['en', 'unsavable', 'Record damaged, nothing can be saved'],
  ['en', 'newer-version', 'Record too new, nothing can be saved']
] as const)(
  'nennt in Liste und Ansicht eine Akte, an der nichts speicherbar ist (%s, %s)',
  async (language, damage, text) => {
    const unpublished = language === 'de' ? 'Nur auf dem Rechner' : 'On the computer only'
    const row = computer.addPull({ id: 'b', title: 'CSV', damage })
    computer.pullViews.set('b', { row, view: local })
    setLanguage(language)
    const page = await pairedPage()
    await click(page, 'Backlog')
    expect(page.get('[data-slot=row-note].text-error').text()).toBe(text)
    const status = page.get('[data-slot=pull-status]').attributes('aria-label')
    if (damage === 'unsavable') expect(status).toBe(unpublished)
    else expect(status).not.toBe(unpublished)
    await open(page)
    expect(page.get('[data-slot=pull-state] .text-error').text()).toBe(text)
  }
)

it.each([
  ['de', 'Datensatz in zwei Fassungen, nichts speicherbar', 'Nur auf dem Rechner'],
  ['en', 'Record in two versions, nothing can be saved', 'On the computer only']
] as const)('nennt zwei Fassungen einer gelesenen Akte nicht beschädigt (%s)', async (language, text, unpublished) => {
  computer.addPull({ id: 'b', title: 'CSV', damage: 'copies' })
  setLanguage(language)
  const page = await pairedPage()
  await click(page, 'Backlog')
  expect(page.get('[data-slot=row-note].text-error').text()).toBe(text)
  expect(page.get('[data-slot=pull-status]').attributes('aria-label')).toBe(unpublished)
})
