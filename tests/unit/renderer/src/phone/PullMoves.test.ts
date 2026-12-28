// Pull Requests umstellen (remote-control/318): durch Ziehen und über das Menü der Zeile, mit dem Weg zurück.
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { remotePaths } from '@src/shared/remote'
import { DWELL_MS } from '@src/renderer/src/phone/row-drag'
import { fakeComputer } from './fake-computer'
import { narrow, openTab, pairedPage, settle } from './phone-page'

let computer: ReturnType<typeof fakeComputer>
let page: VueWrapper
enableAutoUnmount(afterEach)
beforeEach(async () => {
  vi.useFakeTimers()
  localStorage.clear()
  narrow()
  computer = fakeComputer()
  Object.assign(computer.state, { pulls: true, control: true })
  vi.stubGlobal('fetch', computer.fetch)
  // Eins mit dem Kind Zwei, danach Drei und Vier.
  computer.addPull({ id: '1', title: 'Eins', quietMs: 1000 })
  computer.addPull({ id: '2', title: 'Zwei', quietMs: 2000, under: '1' })
  computer.addPull({ id: '3', title: 'Drei', quietMs: 3000 })
  computer.addPull({ id: '4', title: 'Vier', quietMs: 4000 })
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

async function backlog(): Promise<void> {
  page = await pairedPage()
  await openTab(page, 'Backlog')
  layOut()
}
const rows = () => page.findAll('.master ul > li:not([data-slot=gap])')
/** Titel mit Einzug: `Eins`, `·Zwei`. */
const shape = () =>
  rows().map(
    (row) => '·'.repeat(Number(row.attributes('aria-level') ?? 1) - 1) + row.get('[data-slot=row-title]').text()
  )
const orders = () => computer.sent.filter(({ path }) => path === remotePaths.arrange).map(({ body }) => body)
const note = () => page.find('.master [role=status].line-clamp-2')
const button = (text: string) => page.findAll('button').find((one) => one.text() === text)
const sort = () => page.get<HTMLSelectElement>('select[aria-label="Sortierung"]').element.value

/** Jede Zeile ist 60 px hoch, die Liste beginnt bei 100; happy-dom kennt keine Maße. */
function layOut(): void {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    const all = rows().map(({ element }) => element)
    const at = all.indexOf(this)
    if (at >= 0) return new DOMRect(0, 100 + at * 60, 390, 60)
    return this.tagName === 'UL' ? new DOMRect(0, 100, 390, all.length * 60) : new DOMRect(0, 0, 390, 800)
  })
}
const finger = (type: string, clientY: number) =>
  new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    isPrimary: true,
    pointerId: 1,
    pointerType: 'touch',
    clientX: 100,
    clientY
  })
/** Hebt die Zeile `at` mit langem Druck in ihrer Mitte an. */
async function lift(at: number): Promise<void> {
  const row = rows()[at]!.get('[data-slot=row]')
  row.element.dispatchEvent(finger('pointerdown', 130 + at * 60))
  await vi.advanceTimersByTimeAsync(500)
}
async function drag(by: 'pointermove' | 'pointerup' | 'pointercancel', y: number): Promise<void> {
  document.dispatchEvent(finger(by, y))
  await settle()
}
const lifted = () => page.get<HTMLElement>('[data-lifted]')

describe('Ziehen', () => {
  it('hebt die Karte mit ganzem Inhalt an, nennt die mitgezogenen Kinder und öffnet genau eine Lücke in ihrer Höhe', async () => {
    await backlog()
    await lift(0)
    expect(lifted().text()).toContain('Eins')
    expect(lifted().text()).toContain('1 darunter')
    expect(rows()[1]!.classes()).toContain('invisible')
    const gaps = () => page.findAll<HTMLElement>('[data-slot=gap]').map(({ element }) => element.style.cssText)
    expect(gaps()).toEqual(['top: 0px; height: 60px; left: 0px;'])
    // Der alte Platz schließt sich; die Karte hängt am Finger, wo er sie griff.
    await drag('pointermove', 190)
    expect(gaps()).toEqual(['top: 60px; height: 60px; left: 0px;'])
    expect(rows().map(({ element }) => (element as HTMLElement).style.transform)).toEqual([
      'translateY(60px)',
      '',
      'translateY(-120px)',
      'translateY(-60px)'
    ])
    await drag('pointercancel', 190)
    expect(page.findAll('[data-slot=gap]')).toEqual([])
    expect(orders()).toEqual([])
  })

  it('sortiert ohne Pause; aus der Folge nach Aktivität wird dabei die eigene, in der Folge, die zu sehen war', async () => {
    await backlog()
    await lift(3)
    await drag('pointermove', 125)
    await drag('pointerup', 125)
    expect(shape()).toEqual(['Vier', 'Eins', '·Zwei', 'Drei'])
    expect(sort()).toBe('own')
    expect(orders()).toEqual([{ pull: '4', spot: { how: 'before', at: '1' }, seen: ['1', '2', '3', '4'] }])
    expect(note().text()).toBe('„Vier“ verschoben')
    await button('Rückgängig')!.trigger('click')
    await settle()
    expect(shape()).toEqual(['Eins', '·Zwei', 'Drei', 'Vier'])
    expect(sort()).toBe('activity')
    expect(orders().at(-1)).toEqual({ pull: '4', spot: { how: 'back' }, seen: [] })
    expect(note().text()).toBe('Rückgängig gemacht')
    expect(button('Rückgängig')).toBeUndefined()
  })

  it('ordnet erst nach einer Pause über der Mitte unter; dann hebt sich die Zeile hervor, und die Karte rückt ein', async () => {
    await backlog()
    await lift(3)
    // Über der Mitte von „Drei“, die bei 220 beginnt.
    await drag('pointermove', 275)
    expect(page.find('[data-slot=change]').exists()).toBe(false)
    await vi.advanceTimersByTimeAsync(DWELL_MS - 100)
    expect(lifted().element.style.transform).toBe('translateY(-35px)')
    await vi.advanceTimersByTimeAsync(150)
    expect(page.get('[data-slot=change]').text()).toBe('Unterordnen')
    expect(lifted().element.style.transform).toBe('translate(22px, -35px)')
    expect(rows()[2]!.classes()).toContain('ring-2')
    await drag('pointerup', 275)
    expect(shape()).toEqual(['Eins', '·Zwei', 'Drei', '·Vier'])
    // Eine Reihenfolge legt das nicht fest.
    expect(sort()).toBe('activity')
    expect(orders()).toEqual([{ pull: '4', spot: { how: 'into', at: '3' }, seen: [] }])
    expect(note().text()).toBe('„Vier“ steht unter „Drei“')
  })

  it('löst heraus und sagt es an der Karte', async () => {
    await backlog()
    await lift(1)
    await drag('pointermove', 215)
    expect(page.get('[data-slot=change]').text()).toBe('Herauslösen')
    await drag('pointerup', 215)
    expect(shape()).toEqual(['Eins', 'Zwei', 'Drei', 'Vier'])
    expect(note().text()).toBe('„Zwei“ steht für sich')
  })

  it.each([0, 1, 2, 3])('Anheben und Loslassen ohne Bewegung ändert nichts, Zeile %i', async (at) => {
    await backlog()
    await lift(at)
    await vi.advanceTimersByTimeAsync(3 * DWELL_MS)
    await drag('pointerup', 130 + at * 60)
    expect(shape()).toEqual(['Eins', '·Zwei', 'Drei', 'Vier'])
    expect(orders()).toEqual([])
    expect(note().exists()).toBe(false)
  })

  it('geht nicht in einer gefilterten Liste und nicht ohne das Recht zu steuern', async () => {
    computer.pulls.rows[3]!.stage = 'design'
    await backlog()
    await page.get('select[aria-label="Stufe"]').setValue('design')
    await lift(0)
    expect(page.find('[data-lifted]').exists()).toBe(false)
    page.unmount()
    localStorage.clear()
    computer = fakeComputer()
    computer.state.pulls = true
    computer.addPull({ id: '1', title: 'Eins' })
    vi.stubGlobal('fetch', computer.fetch)
    await backlog()
    await lift(0)
    expect(page.find('[data-lifted]').exists()).toBe(false)
    expect(page.find('[aria-label^="Ordnen"]').exists()).toBe(false)
  })

  it('öffnet nach langem Druck nichts; ein Tipp öffnet weiter', async () => {
    await backlog()
    await lift(2)
    await drag('pointerup', 250)
    await rows()[2]!.get('[data-slot=row]').trigger('click')
    expect(page.find('.master [data-slot=row]').exists()).toBe(true)
    expect(computer.reads.some((path) => path.includes('/pull/'))).toBe(false)
    await rows()[2]!.get('[data-slot=row]').trigger('click')
    await settle()
    expect(computer.reads.some((path) => path.includes('3'))).toBe(true)
  })
})

describe('über das Menü', () => {
  /** Öffnet das Menü einer Zeile und nennt, was es bietet; ein zweiter Druck schließt es wieder. */
  async function menu(title: string): Promise<HTMLElement[]> {
    const trigger = page.get<HTMLElement>(`button[aria-label="Ordnen: ${title}"]`)
    await trigger.trigger('pointerdown', { button: 0, pointerType: 'mouse' })
    await trigger.trigger('click')
    await settle()
    return [...document.querySelectorAll<HTMLElement>('[role=menuitem]')]
  }
  const words = (items: HTMLElement[]) => items.map(({ textContent }) => textContent?.trim())
  async function offered(title: string): Promise<(string | undefined)[]> {
    const found = words(await menu(title))
    await menu(title)
    return found
  }
  async function pick(title: string, item: string): Promise<void> {
    const found = await menu(title)
    found[words(found).indexOf(item)]!.click()
    await settle()
  }

  it('ordnet unter, ohne sich selbst und die eigenen Kinder anzubieten, und löst wieder heraus', async () => {
    await backlog()
    await pick('Eins', 'Unterordnen …')
    const choices = () => page.findAll('dialog [data-slot=row]')
    expect(choices().map((row) => row.get('[data-slot=row-title]').text())).toEqual(['Drei', 'Vier'])
    await choices()[0]!.trigger('click')
    await settle()
    expect(shape()).toEqual(['Drei', '·Eins', '··Zwei', 'Vier'])
    await pick('Eins', 'Herauslösen')
    expect(shape()).toEqual(['Eins', '·Zwei', 'Drei', 'Vier'])
    expect(await offered('Eins')).toEqual(['Unterordnen …'])
    expect(await offered('Zwei')).toEqual(['Unterordnen …', 'Herauslösen'])
  })

  it('stellt nach ganz oben, nur in der eigenen Reihenfolge und nicht, wer schon oben steht', async () => {
    await backlog()
    expect(await offered('Vier')).toEqual(['Unterordnen …'])
    await page.get('select[aria-label="Sortierung"]').setValue('own')
    await pick('Vier', 'Nach ganz oben')
    expect(shape()[0]).toBe('Vier')
    expect(await offered('Vier')).toEqual(['Unterordnen …'])
  })
})

it('sagt, warum es nicht ging, und zeigt wieder, was am Rechner gilt', async () => {
  await backlog()
  computer.arranged.push({ reason: 'failed' }, 'lost')
  for (const said of ['Reihenfolge nicht gespeichert.', 'Keine Antwort vom Rechner. Reihenfolge prüfen.']) {
    await lift(3)
    await drag('pointermove', 125)
    await drag('pointerup', 125)
    await settle()
    expect(note().text()).toBe(said)
    expect(button('Rückgängig')).toBeUndefined()
    expect(shape()).toEqual(['Eins', '·Zwei', 'Drei', 'Vier'])
    expect(sort()).toBe('activity')
  }
})
