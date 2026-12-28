// Ein offener Chat, den der Rechner nicht mehr oder noch nicht kennt: Das Handy fragt nach, bevor es ihn verlässt.
import { enableAutoUnmount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SURE_MS } from '@src/renderer/src/phone/composables/use-session'
import { fakeComputer } from './fake-computer'
import { open, pairedPage, settle } from './phone-page'

const ID = '5b0c7c1e-0a44-4a5e-9f0c-0d6a5a3f1b11'

let computer: ReturnType<typeof fakeComputer>
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  computer = fakeComputer()
  vi.stubGlobal('fetch', computer.fetch)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  localStorage.clear()
})

describe('ein offener Chat', () => {
  it('kehrt zur Liste zurück, wenn die Session weg ist', async () => {
    computer.add({ id: ID })
    const page = await pairedPage()
    computer.views.clear()
    await open(page)
    await settle(SURE_MS)
    expect(page.get('[role="status"]').text()).toBe('Diese Session ist nicht mehr verfügbar.')
    expect(page.find('article').exists()).toBe(false)
  })

  it('bleibt mit Entwurf im Chat, wenn der neu gestartete Rechner ihn noch nicht kennt', async () => {
    computer.add({ id: ID }, { writable: true })
    const page = await pairedPage()
    await open(page)
    await page.get('textarea').setValue('Nicht verlieren')
    const view = computer.views.get(ID)!
    computer.views.delete(ID)
    // Mehrere Meldungen kurz nacheinander bestätigen nichts.
    for (let nth = 0; nth < 3; nth++) {
      computer.changed()
      await settle()
    }
    expect(page.text()).not.toContain('nicht mehr verfügbar')
    computer.views.set(ID, view)
    await settle(SURE_MS)
    expect(page.get('textarea').element.value).toBe('Nicht verlieren')
    // Ein späterer Ausfall beginnt von vorn.
    computer.views.delete(ID)
    computer.changed()
    await settle()
    expect(page.find('article').exists()).toBe(true)
  })
})
