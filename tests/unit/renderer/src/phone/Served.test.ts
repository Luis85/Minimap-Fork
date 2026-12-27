/** Der Rechner läuft als `minimap serve --remote` (remote-control/146): Was er nicht anbietet, sagt die Seite in einem Satz. */
import { enableAutoUnmount } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { GUARD_MS } from '@src/renderer/src/phone/composables/use-tap-guard'
import { NOT_SERVED, remotePaths } from '@src/shared/remote'
import { click, open, pairedPage, settle } from './phone-page'
import { fakeComputer } from './fake-computer'

const ID = '5b0c7c1e-0a44-4a5e-9f0c-0d6a5a3f1b11'
const sentence = 'Am Server geht das nicht vom Handy aus.'
let computer: ReturnType<typeof fakeComputer>
/** Wie der Rechner auf Aufträge an einen Chat antwortet. */
let served: Response | undefined
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'performance'] })
  computer = fakeComputer()
  computer.state.control = true
  served = undefined
  vi.stubGlobal('fetch', async (path: string, init?: RequestInit) =>
    path === remotePaths.action && served ? served.clone() : computer.fetch(path, init)
  )
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  localStorage.clear()
})

async function interrupted() {
  computer.add({ id: ID, status: 'running' }, { status: 'running', writable: true, runId: 'r' })
  const page = await pairedPage()
  await open(page)
  await settle(GUARD_MS)
  await click(page, 'Unterbrechen')
  await settle()
  return page
}

it('sagt einmal, dass es am Server nicht geht, statt „Unbestätigt“, und vergisst es mit dem nächsten Auftrag', async () => {
  served = new Response(NOT_SERVED, { status: 404 })
  const page = await interrupted()
  expect(page.text().split(sentence)).toHaveLength(2)
  expect(page.text()).not.toContain('Unbestätigt')
  served = undefined
  await click(page, 'Unterbrechen')
  await settle()
  expect(page.text()).not.toContain(sentence)
})

it.each([
  [false, true],
  [true, false]
])('bietet Berichte nur an, wo es sie gibt (Server: %s)', async (isServed, offered) => {
  computer.state.served = isServed
  computer.projects.push({ id: ID, name: 'minimap' })
  const page = await pairedPage()
  await click(page, 'Projekte')
  await settle()
  expect(page.text()).toContain('Projekt wählen')
  expect(page.findAll('button').some((one) => one.text() === 'Berichte')).toBe(offered)
})

it('sagt es nur, wenn der Rechner genau das antwortet', async () => {
  served = new Response('', { status: 404 })
  expect((await interrupted()).text()).not.toContain(sentence)
})
