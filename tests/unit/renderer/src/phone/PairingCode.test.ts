/** Den Zugangscode eintippen und einfügen (remote-control/435): ein Feld, das still steht. */
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { fakeComputer } from './fake-computer'
import { click, openPage, settle } from './phone-page'

let computer: ReturnType<typeof fakeComputer>
let codes: unknown[]
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
  computer = fakeComputer()
  codes = []
  vi.stubGlobal('fetch', (...args: Parameters<typeof computer.fetch>) => {
    if (String(args[0]).endsWith('/pair')) codes.push(new Headers(args[1]?.headers).get('authorization'))
    return computer.fetch(...args)
  })
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  localStorage.clear()
})

const field = (page: VueWrapper) => page.get<HTMLInputElement>('input')
const alert = (page: VueWrapper) => page.find('[role=alert]')
const shown = (page: VueWrapper) =>
  page
    .findAll('.place')
    .map((place) => place.text())
    .join('')
/** Was das Feld nach der Eingabe enthält, wie es der Browser meldet. */
async function type(page: VueWrapper, value: string): Promise<void> {
  await field(page).setValue(value)
  await settle()
}
async function paste(page: VueWrapper, text: string): Promise<void> {
  const event = new Event('paste', { cancelable: true, bubbles: true })
  Object.assign(event, { clipboardData: { getData: () => text } })
  field(page).element.dispatchEvent(event)
  await settle()
}
const clipboard = (read?: () => Promise<unknown>) =>
  vi.spyOn(navigator, 'clipboard', 'get').mockReturnValue({ read } as unknown as Clipboard)
const holding = (text: string) =>
  clipboard(() => Promise.resolve([{ types: ['text/plain'], getType: () => Promise.resolve(new Blob([text])) }]))

it('tippt und löscht in einem Feld, der Fokus wandert nicht, und die Seite sagt, was fehlt', async () => {
  const page = await openPage()
  expect(page.findAll('input')).toHaveLength(1)
  const { element } = field(page)
  element.focus()
  for (const [value, rest] of [
    ['1', 'Noch 5 Ziffern'],
    ['12', 'Noch 4 Ziffern'],
    ['12x', 'Noch 4 Ziffern'],
    ['1', 'Noch 5 Ziffern'],
    ['12345', 'Noch eine Ziffer']
  ] as const) {
    if (value === '12345') for (const step of ['12', '123', '1234']) await type(page, step)
    await type(page, value)
    expect(shown(page)).toBe(value.replace('x', ''))
    expect(element.value).toBe(shown(page))
    expect(document.getElementById(element.getAttribute('aria-describedby')!)?.textContent).toBe(rest)
    expect(document.activeElement).toBe(element)
  }
  expect(page.get(`label[for="${element.id}"]`).text()).toBe('Zugangscode')
  expect(element.inputMode).toBe('numeric')
  expect(codes).toEqual([])
})

it.each(['123 456', '123-456', '123\n456', 'Code: 123456'])(
  'koppelt mit eingefügtem „%s“, auch mitten im Tippen',
  async (text) => {
    const page = await openPage()
    await type(page, '9')
    await paste(page, text)
    expect(page.find('nav').exists()).toBe(true)
    expect(codes).toHaveLength(1)
    expect(location.href).not.toContain('123456')
  }
)

it('koppelt mit einem Vorschlag der Tastatur, der ohne Einfügen ankommt', async () => {
  const page = await openPage()
  await type(page, '9')
  await type(page, '9123456')
  expect(page.find('nav').exists()).toBe(true)
})

it('sagt, wenn kein Code im Eingefügten steht, und behält das Getippte', async () => {
  const page = await openPage()
  await type(page, '9')
  await paste(page, 'https://example.org')
  expect(alert(page).text()).toBe('Darin steht kein sechsstelliger Code.')
  expect(shown(page)).toBe('9')
  await type(page, '98')
  expect(alert(page).exists()).toBe(false)
  expect(codes).toEqual([])
})

it('leert nach einem falschen Code, bleibt im Feld und löst keinen doppelt ein', async () => {
  const page = await openPage()
  const { element } = field(page)
  element.focus()
  const event = new Event('paste', { cancelable: true, bubbles: true })
  Object.assign(event, { clipboardData: { getData: () => '654321' } })
  element.dispatchEvent(event)
  element.dispatchEvent(event)
  await settle()
  expect(codes).toHaveLength(1)
  expect(alert(page).text()).toBe('Zugangscode prüfen.')
  expect(shown(page)).toBe('')
  expect(element.value).toBe('')
  expect(document.activeElement).toBe(element)
  await paste(page, '123456')
  expect(page.find('nav').exists()).toBe(true)
})

it('fügt mit dem Knopf ein und sagt, warum es nicht ging', async () => {
  holding('nichts')
  const page = await openPage()
  await click(page, 'Einfügen')
  await settle()
  expect(alert(page).text()).toBe('Darin steht kein sechsstelliger Code.')
  clipboard(() => Promise.resolve([]))
  await click(page, 'Einfügen')
  await settle()
  expect(alert(page).text()).toBe('Nichts zum Einfügen.')
  holding('123 456')
  await click(page, 'Einfügen')
  await settle()
  expect(page.find('nav').exists()).toBe(true)
})

it('liest die Zwischenablage bei einem Doppeltipp nur einmal', async () => {
  let give = (_items: unknown[]) => {}
  const read = vi.fn(() => new Promise((resolve) => (give = resolve)))
  clipboard(read)
  const page = await openPage()
  await click(page, 'Einfügen')
  await click(page, 'Einfügen')
  expect(read).toHaveBeenCalledTimes(1)
  give([{ types: ['text/plain'], getType: () => Promise.resolve(new Blob(['123456'])) }])
  await settle()
  await settle()
  expect(codes).toHaveLength(1)
})

it('bietet den Knopf nur an, wo der Browser die Zwischenablage hergibt', async () => {
  clipboard()
  const page = await openPage()
  expect(page.findAll('button').some((one) => one.text() === 'Einfügen')).toBe(false)
})
