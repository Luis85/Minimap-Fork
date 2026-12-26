/** Einen Chat bei Änderungen an einer Datei wecken lassen, auf dem Handy (remote-control/124). */
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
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

describe('Abonnierte Ereignisse (138)', () => {
  const until = Date.UTC(2027, 0, 2, 12)
  const items = [
    { id: 'a', event: 'pull-requests.checks-finished', where: { number: '372', result: 'failed' }, once: false, until },
    { id: 'b', file: 'plan.md', once: true, until }
  ]
  const show = (events: object) => Object.assign(computer.views.get('chat')!, { events })

  it('zeigt jedes Abo mit Namen und beendet eines oder alle; die Liste bleibt offen', async () => {
    show({ allowed: true, items })
    const page = await dock()
    expect(page.text()).toContain('Wird geweckt')
    await click(page, 'Abonnierte Ereignisse')
    const [first, second] = page.findAll('.wakes li')
    expect(first!.text()).toContain('372')
    expect(first!.text()).not.toContain('checks-finished')
    expect(second!.text()).toContain('Datei geändert · plan.md')
    expect(second!.text()).toContain('Einmal')
    await first!.get('button').trigger('click')
    await settle()
    expect(last()).toMatchObject({ id: 'chat', decision: 'events', change: 'end', subscription: 'a' })
    await click(page, 'Alle beenden')
    await settle()
    expect(last()).toMatchObject({ decision: 'events', change: 'end' })
    expect(last()).not.toHaveProperty('subscription')
    expect(page.find('.wakes').exists()).toBe(true)
  })

  it('nimmt die Erlaubnis und gibt sie zurück', async () => {
    show({ allowed: true, items: [] })
    const page = await dock()
    expect(page.text()).not.toContain('Wird geweckt')
    await click(page, 'Abonnierte Ereignisse')
    await click(page, 'Nicht mehr erlauben')
    await settle()
    expect(last()).toMatchObject({ decision: 'events', change: 'forbid' })
    page.unmount()
    show({ allowed: false, items: [] })
    const again = await dock()
    await click(again, 'Abonnierte Ereignisse')
    await click(again, 'Erlauben')
    await settle()
    expect(last()).toMatchObject({ decision: 'events', change: 'allow' })
  })

  it('sagt im Kopf und in der Liste, dass die Tagesgrenze erreicht ist', async () => {
    show({ allowed: true, items, halted: 'day' })
    const page = await dock()
    expect(page.text()).toContain('Wecken angehalten')
    await click(page, 'Abonnierte Ereignisse')
    expect(page.get('.wakes').text()).toContain('30-mal in 24 Stunden geweckt')
  })
})
