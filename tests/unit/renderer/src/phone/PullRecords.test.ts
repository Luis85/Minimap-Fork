// Was Akte und Plattform an der Zeile eines Pull Requests auf dem Handy ändern: beschädigt, doppelt, Azure DevOps.
import { enableAutoUnmount } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { setLanguage } from '@src/renderer/src/composables/use-i18n'
import type { RemotePullView } from '@src/shared/remote/pulls'
import { fakeComputer } from './fake-computer'
import { click, open, openTab, pairedPage } from './phone-page'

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
    const unpublished = language === 'de' ? 'Unveröffentlicht' : 'Unpublished'
    const row = computer.addPull({ id: 'b', title: 'CSV', damage })
    computer.pullViews.set('b', { row, view: local })
    setLanguage(language)
    const page = await pairedPage()
    await click(page, 'Backlog')
    expect(page.get('[data-slot=row-meta] .text-error').text()).toBe(text)
    const meta = page.get('[data-slot=row-meta]').text()
    if (damage === 'unsavable') expect(meta).toContain(unpublished)
    else expect(meta).not.toContain(unpublished)
    await open(page)
    expect(page.get('[data-slot=pull-state] .text-error').text()).toBe(text)
  }
)

it.each([
  ['de', 'Datensatz in zwei Fassungen, nichts speicherbar', 'Unveröffentlicht'],
  ['en', 'Record in two versions, nothing can be saved', 'Unpublished']
] as const)('nennt zwei Fassungen einer gelesenen Akte nicht beschädigt (%s)', async (language, text, unpublished) => {
  computer.addPull({ id: 'b', title: 'CSV', damage: 'copies' })
  setLanguage(language)
  const page = await pairedPage()
  await click(page, 'Backlog')
  expect(page.get('[data-slot=row-meta] .text-error').text()).toBe(text)
  expect(page.get('[data-slot=row-meta]').text()).toContain(unpublished)
})

it('schreibt die Nummer wie die Plattform', async () => {
  const row = computer.addPull({ id: 'b', number: 12, platform: 'azure-devops', title: 'Azure' })
  computer.pullViews.set('b', { row, view: local })
  const page = await pairedPage()
  await openTab(page, 'Backlog')
  expect(page.get('[data-slot=row]').text()).toMatch(/minimap !12/)
  await open(page)
  expect(page.get('[data-slot=pull-state]').text()).toMatch(/^!12/)
})
