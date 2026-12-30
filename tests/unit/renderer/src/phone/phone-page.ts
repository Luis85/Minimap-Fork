/** Die Handyseite im Test: öffnen, klicken und warten, bis nichts mehr unterwegs ist. Braucht nachgestellte Zeitgeber. */
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { vi } from 'vitest'
import PhoneApp from '@src/renderer/src/phone/PhoneApp.vue'
import { connectionKey, createConnection } from '@src/renderer/src/phone/composables/use-connection'
import { createNotifications, notificationsKey } from '@src/renderer/src/phone/composables/use-notifications'

/** Alles, was unterwegs ist, samt der gelesenen Ströme. */
export async function settle(ms = 0): Promise<void> {
  for (let round = 0; round < 6; round++) await flushPromises()
  await vi.advanceTimersByTimeAsync(ms)
  for (let round = 0; round < 6; round++) await flushPromises()
}

/** Der Platz des Verlaufs ändert sich erst mit `resize`, etwa durch die Tastatur; happy-dom kennt keine Höhen. */
export function stubResize(): { resize(): void } {
  const observers = new Set<() => void>()
  vi.stubGlobal(
    'ResizeObserver',
    class {
      readonly report: () => void
      constructor(report: () => void) {
        this.report = report
      }
      observe(): void {
        observers.add(this.report)
      }
      unobserve(): void {}
      disconnect(): void {
        observers.delete(this.report)
      }
    }
  )
  return { resize: () => observers.forEach((report) => report()) }
}

/** Ein schmaler Bildschirm: Das Geöffnete verdeckt die Liste. */
export function narrow(): void {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }))
}

/** `code`: aus dem QR-Code; mit `ask` fragt die Seite erst, wie auf dem iPhone. */
export async function openPage(code = '', ask = false): Promise<VueWrapper> {
  const connection = createConnection('profil', 'alt')
  const notifications = createNotifications(() => 'Meldung')
  void connection.start({ code, ask })
  const wrapper = mount(PhoneApp, {
    attachTo: document.body,
    global: { provide: { [connectionKey as symbol]: connection, [notificationsKey as symbol]: notifications } }
  })
  await settle()
  return wrapper
}
/** Ein Reiter; an ihm kann noch stehen, wie viele dich brauchen. */
export async function openTab(page: VueWrapper, name: string): Promise<void> {
  await page
    .findAll('nav.tabs button')
    .find((item) => item.text().startsWith(name))
    ?.trigger('click')
  await settle()
}
/**
 * In einem neuen Tab, mit dem Zugang, den der nachgestellte Rechner kennt (`fake-computer.ts`), bei den Chats des zuletzt
 * benutzten Projekts, ohne Angabe „minimap“; `openPage` lädt neu.
 */
export async function pairedPage(token = 'zugang'): Promise<VueWrapper> {
  sessionStorage.clear()
  history.replaceState(null, '')
  localStorage.setItem('minimap-profil', token)
  if (!localStorage.getItem('minimap-project')) localStorage.setItem('minimap-project', 'minimap')
  const page = await openPage()
  await openTab(page, 'Chats')
  return page
}
/** Ein Knopf mit diesem Wort; ein Zeichen ohne Text trägt es als Namen. */
export const button = (page: VueWrapper, text: string) => {
  const found = page.findAll('button').find((item) => (item.text() || item.attributes('aria-label')) === text)
  if (!found) throw new Error(`Kein Knopf „${text}“: ${page.text()}`)
  return found
}
export async function click(page: VueWrapper, text: string): Promise<void> {
  await button(page, text).trigger('click')
  await settle()
}
export async function open(page: VueWrapper): Promise<void> {
  await page.get('[data-slot=row]').trigger('click')
  await settle()
}
/** Öffnet das Menü an der Zeile eines Gesprächs und liefert seine Einträge; es liegt neben der Seite. */
export async function rowMenu(page: VueWrapper, title: string): Promise<HTMLElement[]> {
  const menu = page.get(`button[aria-label="Aktionen für „${title}“"]`)
  if (menu.attributes('aria-expanded') !== 'true') await menu.trigger('click', { button: 0 })
  await settle()
  return [...document.querySelectorAll<HTMLElement>('[role=menu] :is([role=menuitem], [role=menuitemcheckbox])')]
}
/** Wählt dort den Eintrag mit diesem Wort. */
export async function chooseFor(page: VueWrapper, title: string, entry: string): Promise<void> {
  const items = await rowMenu(page, title)
  const item = items.find(({ textContent }) => textContent.trim() === entry)
  if (!item)
    throw new Error(`Kein Eintrag „${entry}“: ${items.map(({ textContent }) => textContent.trim()).join(', ')}`)
  item.click()
  await settle()
}

/** Ein Eintrag im offenen Menü des Chats (remote-control/260). */
export const way = (page: VueWrapper, title: string) =>
  page.findAll('[data-slot="way"]').find((item) => item.get('[data-slot="way-title"]').text() === title)
/** Öffnet „⋯“ und mit `title` gleich dessen Feld. */
export async function openMenu(page: VueWrapper, title?: string): Promise<void> {
  await page.get('[data-slot="menu-button"]').trigger('click')
  await settle()
  if (title === undefined) return
  const entry = way(page, title)
  if (!entry) throw new Error(`Kein Eintrag „${title}“: ${page.get('dialog').text()}`)
  await entry.trigger('click')
  await settle()
}
/** Ein Reiter in „Mehr zum Chat“. */
export async function openPart(page: VueWrapper, name: string): Promise<void> {
  await button(page, name).trigger('click')
  await settle()
}
