/** Freigeben am Handy (checks/11): dieselben Rechte und Änderungen wie am Rechner und eine zweite Bestätigung. */
import { enableAutoUnmount } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { setLanguage } from '@src/renderer/src/composables/use-i18n'
import { GUARD_MS } from '@src/renderer/src/phone/composables/use-tap-guard'
import type { GrantRequest } from '@src/shared/workflows/grant-requests'
import { grantRequest } from '@tests/support/grant-request'
import { fakeComputer } from './fake-computer'
import { button, click, pairedPage, settle } from './phone-page'

const PROJECT = '72735b70-acda-4680-820c-de02ba3f46b4'
let computer: ReturnType<typeof fakeComputer>
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  computer = fakeComputer()
  computer.state.control = true
  vi.stubGlobal('fetch', computer.fetch)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  localStorage.clear()
  setLanguage('de')
})

const ask = (part?: Partial<GrantRequest>) =>
  computer.grants.splice(0, 1, { projectId: PROJECT, project: 'laden', request: grantRequest(part) })
const decisions = () => computer.sent.filter(({ path }) => path === '/grants').map(({ body }) => body)
async function opened() {
  const page = await pairedPage()
  await page.get('[data-slot=grants] button').trigger('click')
  await settle()
  return page
}

it('gibt erst nach der zweiten Bestätigung frei', async () => {
  ask()
  const page = await opened()
  const text = page.text()
  expect(text).toContain('Codex bittet um Freigabe · laden: Ich prüfe meinen Fix.')
  expect(text).toContain('Vollzugriff')
  expect(page.get('[data-source]').text()).toMatch(/alt[\s\S]*neu/)
  await click(page, 'Freigeben')
  expect(decisions()).toEqual([])
  expect(page.text()).toContain('Wirklich freigeben?')
  await settle(GUARD_MS)
  await click(page, 'Ja, freigeben')
  const seen = { request: 'bitte', seen: 'stand-1' }
  expect(decisions()).toEqual([{ ...seen, project: PROJECT, decision: 'grant', confirmed: true }])
  expect(page.text()).toContain('Freigegeben.')
  expect(page.find('[data-slot=grants]').exists()).toBe(false)
})

it('lehnt ohne Nachfrage ab', async () => {
  ask()
  const page = await opened()
  await click(page, 'Nicht freigeben')
  expect(decisions()).toMatchObject([{ decision: 'decline' }])
  expect(page.text()).toContain('Nicht freigegeben.')
})

it('verweist an den Rechner, wenn hier Inhalt fehlt', async () => {
  ask({ sources: [{ path: 'geheim.mjs', withheld: true }] })
  const page = await opened()
  expect(page.get('[role=alert]').text()).toContain('Gib am Rechner frei.')
  expect(button(page, 'Freigeben').attributes('disabled')).toBeDefined()
  expect(button(page, 'Nicht freigeben').attributes('disabled')).toBeUndefined()
})

it('verlangt einen neuen Blick, wenn sich der Inhalt ändert, auch mitten in der Bestätigung', async () => {
  ask()
  const page = await opened()
  await click(page, 'Freigeben')
  ask({ seen: 'stand-2', sources: [{ path: 'pruefen/lint.mjs', after: 'ganz anders\n' }] })
  await settle(20_000)
  expect(page.text()).toContain('Der Inhalt hat sich geändert.')
  expect(button(page, 'Ja, freigeben').attributes('disabled')).toBeDefined()
  await click(page, 'Neuen Stand zeigen')
  expect(page.get('[data-source]').text()).toContain('ganz anders')
  await click(page, 'Freigeben')
  await settle(GUARD_MS)
  await click(page, 'Ja, freigeben')
  expect(decisions()).toMatchObject([{ seen: 'stand-2' }])
})

it('sagt, wenn die Entscheidung nicht galt', async () => {
  ask()
  const page = await opened()
  computer.state.refuseGrant = 'failed'
  await click(page, 'Nicht freigeben')
  expect(page.get('[role=alert]').text()).toContain('Nicht gespeichert.')
  computer.grants.splice(0)
  await settle(20_000)
  expect(page.get('[role=alert]').text()).toContain('nicht mehr offen')
})

it('fragt ohne das Recht zu Freigaben nicht einmal nach Bitten', async () => {
  computer.state.control = false
  ask()
  const page = await pairedPage()
  await settle(20_000)
  expect(page.find('[data-slot=grants]').exists()).toBe(false)
  expect(computer.reads).not.toContain('/grants')
})
