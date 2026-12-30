// Die eigene Reihenfolge der Chats (remote-control/210): Sie bleibt stehen, und der Nutzer stellt sie um.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { VueWrapper } from '@vue/test-utils'
import { fakeComputer } from './fake-computer'
import { narrow, openPage, pairedPage, settle } from './phone-page'

let computer: ReturnType<typeof fakeComputer>
let page: VueWrapper
beforeEach(() => {
  vi.useFakeTimers()
  localStorage.clear()
  narrow()
  computer = fakeComputer()
  computer.state.control = true
  vi.stubGlobal('fetch', computer.fetch)
  for (const [rank, title] of ['Eins', 'Zwei', 'Drei'].entries()) computer.add({ id: title, title, rank, quietMs: 5 })
})
afterEach(() => {
  page.unmount()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

const titles = () => page.findAll('[data-slot=row-title]').map((title) => title.text())
const named = (label: string) => page.findAll('button').find((button) => button.text() === label)
const moves = () => computer.actions().filter((action) => 'side' in (action as object))
async function changed(): Promise<void> {
  computer.changed()
  await settle()
}
async function arrange(): Promise<void> {
  page = await pairedPage()
  await named('Ordnen')!.trigger('click')
}

/** Die Liste der Gespräche; Zweige haben ihre eigene. */
const listOf = () => page.get('.master section > ul').element
const shifts = () => [...listOf().children].map((row) => (row as HTMLElement).style.transform)

/** Jede Zeile ist 60 px hoch; happy-dom kennt keine Maße. */
function layOut(): void {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    const rows = [...listOf().children]
    const at = rows.indexOf(this)
    const inside = this === listOf()
    return at < 0
      ? new DOMRect(0, inside ? 100 : 0, 390, inside ? rows.length * 60 : 800)
      : new DOMRect(0, 100 + at * 60, 390, 60)
  })
}
const finger = (type: string, clientY: number, over: PointerEventInit = {}) =>
  new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    isPrimary: true,
    pointerId: 1,
    clientX: 360,
    clientY,
    ...over
  })
/** Greift die Zeile `at` in ihrer Mitte. */
async function grab(at: number): Promise<void> {
  page.findAll('[data-grip]')[at]!.element.dispatchEvent(finger('pointerdown', 130 + at * 60))
  await settle()
}
async function to(type: 'pointermove' | 'pointerup' | 'pointercancel', y: number, over?: PointerEventInit) {
  document.dispatchEvent(finger(type, y, over))
  await settle()
}

it('lässt ein Gespräch stehen, wenn sich sein Status ändert oder eine Antwort kommt, und nennt beides in der Zeile', async () => {
  page = await pairedPage()
  Object.assign(computer.rows[2]!, { status: 'needs-you', quietMs: 0 })
  await changed()
  expect(titles()).toEqual(['Eins', 'Zwei', 'Drei'])
  expect(page.findAll('[data-slot=state]').map((word) => word.text())).toEqual(['frei', 'frei', 'braucht dich'])
  computer.rows.unshift({ ...computer.rows[0]!, id: 'neu', title: 'Neu', rank: -1 })
  await changed()
  expect(titles()).toEqual(['Neu', 'Eins', 'Zwei', 'Drei'])
})

it('behält Gruppierung und Sortierung über das Neuladen (remote-control/215)', async () => {
  const chosen = () => page.findAll<HTMLSelectElement>('.chips select').map(({ element }) => element.value)
  page = await pairedPage()
  await page.get('select[aria-label="Sortierung"]').setValue('title')
  await page.get('select[aria-label="Gruppierung"]').setValue('project')
  page.unmount()
  page = await openPage()
  expect(chosen()).toEqual(['project', 'title'])
})

it('ersetzt die frühere Wahl nach Status durch die eigene Reihenfolge', async () => {
  localStorage.setItem('minimap-chat-order', JSON.stringify({ group: 'status', sort: 'newest' }))
  page = await pairedPage()
  expect(titles()).toEqual(['Eins', 'Zwei', 'Drei'])
  const chosen = page.findAll<HTMLSelectElement>('.chips select').map(({ element }) => element.value)
  expect(chosen).toEqual(['none', 'own'])
})

it('stellt mit den Knöpfen um, sagt die Stelle an und behält den Fokus, auch am Ende', async () => {
  await arrange()
  const button = (label: string) => page.get<HTMLButtonElement>(`button[aria-label="${label}"]`)
  expect(button('Nach oben: Eins').element.disabled).toBe(true)
  await button('Nach unten: Eins').trigger('click')
  await settle()
  expect(titles()).toEqual(['Zwei', 'Eins', 'Drei'])
  expect(document.activeElement).toBe(button('Nach unten: Eins').element)
  await button('Nach unten: Eins').trigger('click')
  await settle()
  expect(document.activeElement).toBe(button('Nach oben: Eins').element)
  expect(page.findAll('[role="status"]').map((said) => said.text())).toContain('„Eins“ an Stelle 3 von 3')
  expect(moves()).toEqual([
    { id: 'Eins', decision: 'move', beside: 'Zwei', side: 'after' },
    { id: 'Eins', decision: 'move', beside: 'Drei', side: 'after' }
  ])
  await named('Fertig')!.trigger('click')
  page.unmount()
  page = await openPage()
  expect(titles()).toEqual(['Zwei', 'Drei', 'Eins'])
})

it('zieht ein Gespräch am Griff; ein neuer Stand verschiebt dabei nichts, und erst das Loslassen gilt', async () => {
  await arrange()
  layOut()
  await grab(2)
  await to('pointermove', 125)
  expect(shifts()).toEqual(['translateY(60px)', 'translateY(60px)', 'translateY(-125px)'])
  computer.add({ id: 'neu', title: 'Neu', rank: -1 })
  await changed()
  expect(titles()).toEqual(['Eins', 'Zwei', 'Drei'])
  expect(moves()).toEqual([])
  await to('pointerup', 125)
  expect(moves()).toEqual([{ id: 'Drei', decision: 'move', beside: 'Eins', side: 'before' }])
  expect(titles()).toEqual(['Neu', 'Drei', 'Eins', 'Zwei'])
})

it.each<[string, () => Promise<void>]>([
  ['außerhalb losgelassen', () => to('pointerup', 700)],
  ['abgebrochen', () => to('pointercancel', 125)],
  [
    'ein zweiter Finger',
    async () => {
      document.dispatchEvent(finger('pointerdown', 300, { pointerId: 2, isPrimary: false }))
      await to('pointerup', 125)
    }
  ]
])('ändert nichts: %s', async (_name, finish) => {
  await arrange()
  layOut()
  await grab(2)
  await to('pointermove', 125)
  await finish()
  expect(moves()).toEqual([])
  expect(titles()).toEqual(['Eins', 'Zwei', 'Drei'])
  expect(shifts().every((shift) => !shift)).toBe(true)
})

it('zieht innerhalb der Favoriten und nimmt die Zweige mit', async () => {
  computer.rows[0]!.favorite = true
  computer.rows[2]!.favorite = true
  computer.add({ id: 'zweig', title: 'Zweig', origins: [{ session: 'Drei' }], rank: -1 })
  await arrange()
  expect(page.findAll('h2').map((heading) => heading.text())).toEqual(['Favoriten · 2', 'Weitere · 1'])
  await page.get('button[aria-label="Nach oben: Drei"]').trigger('click')
  await settle()
  expect(moves()).toEqual([{ id: 'Drei', decision: 'move', beside: 'Eins', side: 'before' }])
  await named('Fertig')!.trigger('click')
  expect(titles()).toEqual(['Drei', 'Zweig', 'Eins', 'Zwei'])
})

it('sagt, wenn der Rechner es nicht annimmt, und zeigt wieder, was gilt', async () => {
  computer.state.refuse = 'failed'
  await arrange()
  await page.get('button[aria-label="Nach unten: Eins"]').trigger('click')
  await settle()
  expect(page.text()).toContain('Reihenfolge nicht geändert.')
})

it('bietet das Ordnen nur mit dem Recht dazu und in der eigenen Reihenfolge an', async () => {
  page = await pairedPage()
  await page.get('select[aria-label="Sortierung"]').setValue('title')
  expect(named('Ordnen')).toBeUndefined()
  await page.get('select[aria-label="Sortierung"]').setValue('own')
  expect(named('Ordnen')).toBeDefined()
  computer.state.control = false
  page.unmount()
  page = await openPage()
  await settle()
  expect(named('Ordnen')).toBeUndefined()
})

/** Legt den Finger auf die Zeile `at` und lässt ihn `ms` liegen. */
async function rest(at: number, ms = 500): Promise<void> {
  const row = page.findAll('.master section > ul > li > div [data-slot=row]')[at]!.element
  row.dispatchEvent(finger('pointerdown', 130 + at * 60, { pointerType: 'touch' }))
  await settle(ms)
}
/** Der Klick, den der Browser nach dem Loslassen schickt. */
async function released(at: number): Promise<void> {
  await page.findAll('.master section > ul > li > div [data-slot=row]')[at]!.trigger('click')
  await settle()
}
const isOpen = () => page.find('.view h1').exists()

describe('Langes Drücken (remote-control/224)', () => {
  it('hebt die Zeile an, folgt dem Finger, speichert beim Loslassen und öffnet nichts', async () => {
    page = await pairedPage()
    layOut()
    await rest(2)
    expect(listOf().children[2]!.hasAttribute('data-grip')).toBe(true)
    await to('pointermove', 125)
    expect(shifts()).toEqual(['translateY(60px)', 'translateY(60px)', 'translateY(-125px)'])
    await to('pointerup', 125)
    await released(0)
    expect(moves()).toEqual([{ id: 'Drei', decision: 'move', beside: 'Eins', side: 'before' }])
    expect(titles()).toEqual(['Drei', 'Eins', 'Zwei'])
    expect(isOpen()).toBe(false)
    // Der nächste Tipp öffnet wieder.
    await rest(0, 50)
    await to('pointerup', 130)
    await released(0)
    expect(isOpen()).toBe(true)
  })

  it('beginnt nicht, wenn der Finger vorher losgeht, und öffnet bei kurzem Tippen', async () => {
    page = await pairedPage()
    layOut()
    await rest(2, 200)
    await to('pointermove', 230)
    await settle(500)
    expect(shifts().every((shift) => !shift)).toBe(true)
    await to('pointerup', 230)
    expect(moves()).toEqual([])
    await released(2)
    expect(isOpen()).toBe(true)
  })

  it('markiert keinen Text und öffnet kein Menü des Handys, solange der Finger liegt', async () => {
    page = await pairedPage()
    layOut()
    expect(listOf().classList).toContain('select-none')
    await rest(1, 100)
    const menu = new Event('contextmenu', { bubbles: true, cancelable: true })
    page.get('[data-slot=row]').element.dispatchEvent(menu)
    expect(menu.defaultPrevented).toBe(true)
    await to('pointercancel', 190)
  })

  it('nimmt die Zweige mit', async () => {
    computer.add({ id: 'zweig', title: 'Zweig', origins: [{ session: 'Drei' }], rank: 9 })
    page = await pairedPage()
    layOut()
    await rest(2)
    await to('pointermove', 125)
    await to('pointerup', 125)
    expect(titles()).toEqual(['Drei', 'Zweig', 'Eins', 'Zwei'])
  })

  it('rollt am Rand der Liste mit, in ihrer Mitte nicht, und hört mit dem Loslassen auf', async () => {
    const frames: FrameRequestCallback[] = []
    vi.stubGlobal('requestAnimationFrame', (next: FrameRequestCallback) => frames.push(next))
    vi.stubGlobal('cancelAnimationFrame', () => void frames.splice(0))
    const roll = () => {
      for (const next of frames.splice(0)) next(0)
    }
    page = await pairedPage()
    layOut()
    const scroller = page.get<HTMLElement>('.master .scroll').element
    scroller.style.overflowY = 'auto'
    scroller.scrollTop = 100
    await rest(1)
    await to('pointermove', 400)
    roll()
    expect(scroller.scrollTop).toBe(100)
    await to('pointermove', 790)
    roll()
    const down = scroller.scrollTop
    expect(down).toBeGreaterThan(100)
    roll()
    expect(scroller.scrollTop).toBeGreaterThan(down)
    await to('pointermove', 5)
    for (let step = 0; step < 4; step++) roll()
    const up = scroller.scrollTop
    expect(up).toBeLessThan(down)
    await to('pointerup', 5)
    roll()
    expect(scroller.scrollTop).toBe(up)
  })

  it('sagt bei anderer Sortierung, warum nichts geht, und stellt erst auf Wunsch um', async () => {
    page = await pairedPage()
    const sorting = page.get<HTMLSelectElement>('select[aria-label="Sortierung"]')
    await sorting.setValue('title')
    layOut()
    await rest(1)
    await to('pointerup', 190)
    await released(1)
    expect(page.text()).toContain('Ziehen geht nur in der eigenen Reihenfolge.')
    expect(sorting.element.value).toBe('title')
    expect(isOpen()).toBe(false)
    await named('Eigene Reihenfolge')!.trigger('click')
    await settle()
    expect(sorting.element.value).toBe('own')
    expect(page.text()).not.toContain('Ziehen geht nur')
  })

  it.each<[string, () => void, string]>([
    ['ohne das Recht', () => (computer.state.control = false), 'Erlaube am Rechner „Freigaben und Terminaleingaben“'],
    ['bei nur einem Chat', () => computer.rows.splice(1), 'steht nur ein Chat']
  ])('sagt %s den Grund', async (_name, given, reason) => {
    given()
    page = await pairedPage()
    layOut()
    await rest(0)
    await to('pointerup', 130)
    expect(page.text()).toContain(reason)
    expect(moves()).toEqual([])
  })
})
