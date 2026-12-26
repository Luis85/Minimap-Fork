/** Einen Chat bei Änderungen an einer Datei wecken lassen, auf dem Handy (remote-control/124). */
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { RemoteAction } from '@src/shared/remote'
import { fakeComputer } from './fake-computer'
import { button, click, narrow, open, pairedPage, settle } from './phone-page'

let computer: ReturnType<typeof fakeComputer>
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
  localStorage.clear()
  narrow()
  computer = fakeComputer()
  computer.state.control = true
  const context = { used: 1, limit: 4, fraction: 0.25, level: 0, current: true } as const
  computer.add({ id: 'chat', title: 'Umsetzung' }, { writable: true, context })
  vi.stubGlobal('fetch', computer.fetch)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  localStorage.clear()
  sessionStorage.clear()
})
const wake = { file: '.scratch/plan.md', text: 'Lies den Plan.' }
const last = () => computer.sent.at(-1)?.body as RemoteAction
async function dock(): Promise<VueWrapper> {
  const page = await pairedPage()
  await open(page)
  await page.get('.meter').trigger('click')
  return page
}

it('schaltet das Wecken mit Datei und Nachricht ein', async () => {
  const page = await dock()
  await click(page, 'Bei Änderung wecken')
  expect(button(page, 'Wecken').attributes('disabled')).toBeDefined()
  await page.get('.dock input').setValue(wake.file)
  await page.get('.dock textarea').setValue(wake.text)
  await click(page, 'Wecken')
  await settle()
  expect(last()).toMatchObject({ id: 'chat', decision: 'wake', on: wake })
  expect(page.find('.dock input').exists()).toBe(false)
})

it('zeigt als Wort, dass der Chat geweckt wird, und schaltet es dort aus', async () => {
  Object.assign(computer.views.get('chat')!, { wake })
  const page = await dock()
  expect(page.text()).toContain('Wird geweckt')
  await click(page, 'Bei Änderung wecken')
  expect(page.get<HTMLInputElement>('.dock input').element.value).toBe(wake.file)
  await click(page, 'Nicht mehr wecken')
  await settle()
  expect(last()).toMatchObject({ id: 'chat', decision: 'wake' })
  expect(last()).not.toHaveProperty('on')
})

it('sagt, dass das Wecken angehalten ist und warum', async () => {
  Object.assign(computer.views.get('chat')!, { wake: { ...wake, halted: 'limit' } })
  const page = await dock()
  expect(page.text()).toContain('Wecken angehalten')
  await click(page, 'Bei Änderung wecken')
  expect(page.get('.dock').text()).toContain('Fünfmal in Folge geweckt')
})

it('bietet es ohne das Recht für Freigaben nicht an und nennt eine Datei, die es nicht gibt', async () => {
  computer.state.refuse = 'no-file'
  const page = await dock()
  await click(page, 'Bei Änderung wecken')
  await page.get('.dock input').setValue('fehlt.md')
  await page.get('.dock textarea').setValue('Los')
  await click(page, 'Wecken')
  await settle()
  expect(page.text()).toContain('Keine Textdatei im Projekt.')
  page.unmount()
  computer.state.control = false
  expect((await dock()).text()).not.toContain('Bei Änderung wecken')
})
