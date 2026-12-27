/** Einen Chat bei Änderungen an einer Datei wecken lassen, auf dem Handy (remote-control/124). */
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { RemoteAction } from '@src/shared/remote'
import { fakeComputer } from './fake-computer'
import { button, click, narrow, open, openMenu, pairedPage, settle, way } from './phone-page'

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
  await openMenu(page)
  return page
}

it('schaltet das Wecken mit Datei und Nachricht ein', async () => {
  const page = await dock()
  await way(page, 'Bei Änderung')!.trigger('click')
  expect(button(page, 'Wecken').attributes('disabled')).toBeDefined()
  await page.get('.dock input').setValue(wake.file)
  await page.get('.dock textarea').setValue(wake.text)
  await click(page, 'Wecken')
  await settle()
  expect(last()).toMatchObject({ id: 'chat', decision: 'wake', on: wake })
  expect(page.find('.dock input:not([type=file])').exists()).toBe(false)
})

it('zeigt als Wort, dass der Chat geweckt wird, und schaltet es dort aus', async () => {
  Object.assign(computer.views.get('chat')!, { wake })
  const page = await dock()
  expect(page.text()).toContain('Wird geweckt')
  await way(page, 'Bei Änderung')!.trigger('click')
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
  await way(page, 'Bei Änderung')!.trigger('click')
  expect(page.get('.dock').text()).toContain('Fünfmal in Folge geweckt')
})

it('bietet es ohne das Recht für Freigaben nicht an und nennt eine Datei, die es nicht gibt', async () => {
  computer.state.refuse = 'no-file'
  const page = await dock()
  await way(page, 'Bei Änderung')!.trigger('click')
  await page.get('.dock input').setValue('fehlt.md')
  await page.get('.dock textarea').setValue('Los')
  await click(page, 'Wecken')
  await settle()
  expect(page.text()).toContain('Keine Textdatei im Projekt.')
  page.unmount()
  computer.state.control = false
  {
    const page = await pairedPage()
    await open(page)
    expect(page.find('[data-slot="menu-button"]').exists()).toBe(false)
  }
})

describe('Nach Zeit (139)', () => {
  const daily = { time: '08:00', text: 'Plane den Tag.' }

  it('stellt eine tägliche Uhrzeit ein', async () => {
    const page = await dock()
    await way(page, 'Täglich')!.trigger('click')
    expect(page.get('.dock input').attributes('type')).toBe('time')
    await page.get('.dock input').setValue(daily.time)
    await page.get('.dock textarea').setValue(daily.text)
    await click(page, 'Wecken')
    await settle()
    expect(last()).toMatchObject({ id: 'chat', decision: 'daily', on: daily })
  })

  it('zeigt sie, nennt eine Grenze und schaltet sie aus', async () => {
    Object.assign(computer.views.get('chat')!, { daily: { ...daily, halted: 'day' } })
    const page = await dock()
    expect(page.text()).toContain('Wecken angehalten')
    await way(page, 'Täglich')!.trigger('click')
    expect(page.get('.dock').text()).toContain('30-mal in 24 Stunden geweckt')
    expect(page.get<HTMLInputElement>('.dock input').element.value).toBe('08:00')
    await click(page, 'Nicht mehr wecken')
    await settle()
    expect(last()).toMatchObject({ decision: 'daily' })
    expect(last()).not.toHaveProperty('on')
  })

  it('zeigt Zeitpunkt und Grund der Wiedervorlage und löscht sie', async () => {
    const again = { id: 'w', at: new Date(2026, 11, 27, 8, 30).getTime(), reason: 'Migration ansehen' }
    Object.assign(computer.views.get('chat')!, { events: { allowed: true, items: [], again } })
    const page = await dock()
    expect(page.text()).toContain('Wird geweckt')
    await way(page, 'Durch den Agenten')!.trigger('click')
    const row = page.get('.wakes li')
    expect(row.text()).toContain('Migration ansehen')
    expect(row.text()).toMatch(/Wiedervorlage 27\.12\.26, 08:30/)
    await row.get('button').trigger('click')
    await settle()
    expect(last()).toMatchObject({ decision: 'events', change: 'end', subscription: 'w' })
  })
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
    await way(page, 'Durch den Agenten')!.trigger('click')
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
    await way(page, 'Durch den Agenten')!.trigger('click')
    await click(page, 'Nicht mehr erlauben')
    await settle()
    expect(last()).toMatchObject({ decision: 'events', change: 'forbid' })
    page.unmount()
    show({ allowed: false, items: [] })
    const again = await dock()
    await way(again, 'Durch den Agenten')!.trigger('click')
    await click(again, 'Erlauben')
    await settle()
    expect(last()).toMatchObject({ decision: 'events', change: 'allow' })
  })

  it('sagt im Kopf und in der Liste, dass die Tagesgrenze erreicht ist', async () => {
    show({ allowed: true, items, halted: 'day' })
    const page = await dock()
    expect(page.text()).toContain('Wecken angehalten')
    await way(page, 'Durch den Agenten')!.trigger('click')
    expect(page.get('.wakes').text()).toContain('30-mal in 24 Stunden geweckt')
  })
})
