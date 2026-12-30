// Was in einem Startformular gewählt ist, bleibt bei seinem Text, seinem Projekt und seinem Formular (remote-control/449).
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, expect, it } from 'vitest'
import type { RemoteOffer } from '@src/shared/remote'
import { click, openPage, openTab, pairedPage, settle } from '../../phone-page'
import { begin, begun, next, pasteNote, PROJECT, send, setStage, stage } from './start-stage'

const SHOP = '5b0c7c1e-0a44-4a5e-9f0c-0d6a5a3f1b12'
enableAutoUnmount(afterEach)
setStage()

/** Ein Angebot mit mehr Auswahl; `part` ersetzt etwas am Anbieter. */
const wider = (part: Partial<RemoteOffer['providers'][number]> = {}): RemoteOffer => {
  const models = ['opus', 'haiku'].map((id) => ({ id, efforts: ['low', 'high'], defaultEffort: 'high' }))
  const profiles = ['read-only', 'ask-first', 'allow-all'] as const
  return { worktree: true, providers: [{ id: 'claude', state: 'ready', models, profiles: [...profiles], ...part }] }
}
const pickIn = async (page: VueWrapper, label: string, value: string): Promise<void> => {
  await page.get(`form select[aria-label="${label}"]`).setValue(value)
  await settle()
}
const valueOf = (page: VueWrapper, label: string) =>
  page.get<HTMLSelectElement>(`form select[aria-label="${label}"]`).element.value
/** Gewählt, gesendet, ohne Antwort; `forgets`: iOS beendete die App, nur der `localStorage` blieb. */
async function chosenThenReloaded(after = wider(), { forgets = false, files = false } = {}): Promise<VueWrapper> {
  stage.computer.offers.set(PROJECT, wider())
  const page = await pairedPage()
  await openTab(page, 'Chats')
  await settle()
  await page.get('textarea').setValue('Baue den Export')
  await pickIn(page, 'Berechtigungen', 'read-only')
  await pickIn(page, 'Modell', 'claude haiku')
  await pickIn(page, 'Aufwand', 'low')
  if (files) await pasteNote(page)
  await page.get('form').trigger('submit')
  await settle()
  page.unmount()
  if (forgets) {
    sessionStorage.clear()
    history.replaceState(null, '')
  }
  stage.computer.offers.set(PROJECT, after)
  const again = await openPage()
  await settle()
  if (forgets) await openTab(again, 'Chats')
  await settle()
  return again
}

it.each([false, true])('setzt nach dem Neuladen die ganze Wahl wieder ein; App beendet: %s', async (forgets) => {
  const page = await chosenThenReloaded(undefined, { forgets })
  expect(page.get('textarea').element.value).toBe('Baue den Export')
  await page.get('form').trigger('submit')
  await settle()
  const [first, second] = begun()
  expect(second).toMatchObject({ profile: 'read-only', model: 'haiku', effort: 'low' })
  // Derselbe Auftrag: Der Rechner erkennt ihn an der Kennung.
  expect(second!.request).toBe(first!.request)
})

it('beginnt nie mit mehr Rechten als gewählt: Fehlen sie, sagt es das und wartet', async () => {
  const page = await chosenThenReloaded(wider({ profiles: ['ask-first', 'allow-all'] }))
  expect(page.get('.lapse').text()).toContain('„Nur lesen“ steht nicht mehr zur Wahl. Jetzt gilt „Erst fragen“.')
  await page.get('form').trigger('submit')
  await settle()
  expect(begun()).toHaveLength(1)
  // Ein anderes Modell beantwortet die Frage nach den Rechten nicht.
  await pickIn(page, 'Modell', 'claude opus')
  await page.get('form').trigger('submit')
  expect(begun()).toHaveLength(1)
  await click(page, 'So übernehmen')
  expect(page.find('.lapse').exists()).toBe(false)
  await page.get('form').trigger('submit')
  await settle()
  expect(begun()[1]).toMatchObject({ profile: 'ask-first', model: 'opus' })
})

it('wartet auch bei einem fehlenden Modell, und eine neue Wahl genügt', async () => {
  const models = ['opus', 'neu'].map((id) => ({ id, efforts: ['low', 'high'], defaultEffort: 'high' }))
  const page = await chosenThenReloaded(wider({ models }))
  expect(page.get('.lapse').text()).toContain('haiku“ steht nicht mehr zur Wahl.')
  await pickIn(page, 'Modell', 'claude neu')
  expect(page.find('.lapse').exists()).toBe(false)
  expect(valueOf(page, 'Berechtigungen')).toBe('read-only')
  await page.get('form').trigger('submit')
  await settle()
  expect(begun()[1]).toMatchObject({ profile: 'read-only', model: 'neu' })
})

it('sagt, dass ein Anhang das Neuladen nicht überstand, bis ein neuer da ist', async () => {
  const page = await chosenThenReloaded(undefined, { files: true })
  const gone = 'Die Anhänge haben das Neuladen nicht überstanden.'
  expect(page.text()).toContain(gone)
  await pasteNote(page)
  expect(page.text()).not.toContain(gone)
})

it('öffnet eine Idee wieder als Idee, wenn iOS die App beendete', async () => {
  const page = await begin('idea')
  await send(page)
  page.unmount()
  sessionStorage.clear()
  history.replaceState(null, '')
  const again = await openPage()
  await settle()
  expect(again.get('textarea').element.value).toBe('Baue den Export')
  expect(valueOf(again, 'Arbeitsordner')).toBe('idea')
  await again.get('form').trigger('submit')
  await settle()
  expect(begun()[1]).toMatchObject({ folder: 'idea', request: begun()[0]!.request })
})

/** Zwei Projekte mit demselben Angebot; im ersten steht ein Text mit „Alles erlauben“. */
async function twoProjects(): Promise<VueWrapper> {
  stage.computer.projects.push({ id: SHOP, name: 'shop' })
  stage.computer.offers.set(PROJECT, wider()).set(SHOP, wider())
  localStorage.setItem('minimap-project', 'minimap')
  const page = await pairedPage()
  await openTab(page, 'Chats')
  await settle()
  await page.get('textarea').setValue('Baue den Export')
  await pickIn(page, 'Berechtigungen', 'allow-all')
  return page
}
async function toProject(page: VueWrapper, name: string): Promise<void> {
  await openTab(page, 'Projekte')
  const found = page.findAll('.master button').find((item) => item.text().includes(name))
  await found!.trigger('click')
  await settle()
  await openTab(page, 'Chats')
  await settle()
}

it('lässt eine Wahl in ihrem Projekt: Woanders gelten die Vorgaben, zurück steht sie wieder da', async () => {
  const page = await twoProjects()
  await toProject(page, 'shop')
  expect(page.get('textarea').element.value).toBe('Baue den Export')
  expect(valueOf(page, 'Berechtigungen')).toBe('ask-first')
  await toProject(page, 'minimap')
  expect(valueOf(page, 'Berechtigungen')).toBe('allow-all')
  await click(page, 'Backlog')
  await click(page, 'Neue Idee')
  expect(page.get('textarea').element.value).toBe('Baue den Export')
  expect(valueOf(page, 'Berechtigungen')).toBe('ask-first')
})

it('stellt die Wahl eines offenen Starts nur in seinem Projekt wieder her', async () => {
  const page = await twoProjects()
  await page.get('form').trigger('submit')
  await settle()
  page.unmount()
  const again = await openPage()
  await settle()
  await toProject(again, 'shop')
  expect(valueOf(again, 'Berechtigungen')).toBe('ask-first')
  await again.get('form').trigger('submit')
  await settle()
  expect(begun()[1]).toMatchObject({ project: SHOP, profile: 'ask-first' })
  expect(begun()[1]!.request).not.toBe(begun()[0]!.request)
  again.unmount()
  const back = await openPage()
  await settle()
  await toProject(back, 'minimap')
  expect(valueOf(back, 'Berechtigungen')).toBe('allow-all')
})

it('behält in einer Idee die Wahl je Projekt', async () => {
  stage.computer.projects.push({ id: SHOP, name: 'shop' })
  stage.computer.offers.set(PROJECT, wider()).set(SHOP, wider())
  localStorage.setItem('minimap-project', 'minimap')
  const page = await begin('idea')
  await page.get('textarea').setValue('Baue den Export')
  await pickIn(page, 'Berechtigungen', 'allow-all')
  await pickIn(page, 'Projekt', SHOP)
  expect(valueOf(page, 'Berechtigungen')).toBe('ask-first')
  await page.get('form').trigger('submit')
  await settle()
  page.unmount()
  sessionStorage.clear()
  history.replaceState(null, '')
  const again = await openPage()
  await settle()
  expect(valueOf(again, 'Projekt')).toBe(SHOP)
  expect(valueOf(again, 'Berechtigungen')).toBe('ask-first')
  await pickIn(again, 'Projekt', PROJECT)
  expect(valueOf(again, 'Berechtigungen')).toBe('allow-all')
})

/** Ging mit der Vorgabe „Neuer Worktree“ hinaus, ohne Antwort; danach neu geladen. */
async function worktreeReloaded(worktree: boolean, folder = 'worktree'): Promise<VueWrapper> {
  stage.computer.offers.set(PROJECT, wider())
  const page = await begin('worktree')
  await openTab(page, 'Chats')
  await settle()
  await send(page)
  page.unmount()
  localStorage.setItem('minimap-start-defaults', JSON.stringify({ folder }))
  stage.computer.offers.set(PROJECT, { ...wider(), worktree })
  const again = await openPage()
  await settle()
  return again
}

it('nimmt nie still den Hauptordner, wenn der Worktree des offenen Auftrags fehlt', async () => {
  const page = await worktreeReloaded(false)
  expect(page.get('.lapse').text()).toContain('„Neuer Worktree“ steht nicht mehr zur Wahl. Jetzt gilt „Hauptordner“.')
  await page.get('form').trigger('submit')
  await settle()
  expect(begun()).toHaveLength(1)
  // Ein anderes Modell beantwortet die Frage nach dem Ordner nicht.
  await pickIn(page, 'Modell', 'claude haiku')
  await page.get('form').trigger('submit')
  await settle()
  expect(begun()).toHaveLength(1)
  await click(page, 'So übernehmen')
  await page.get('form').trigger('submit')
  await settle()
  expect(begun()[1]).toMatchObject({ folder: 'main', model: 'haiku' })
})

it('folgt ohne Rückfrage dem Ordner, den der Nutzer inzwischen einstellte', async () => {
  const page = await worktreeReloaded(false, 'main')
  expect(page.find('.lapse').exists()).toBe(false)
  await page.get('form').trigger('submit')
  await settle()
  expect(begun()[1]).toMatchObject({ folder: 'main' })
})

it('fragt bei unverändertem Angebot nicht nach und behält die Kennung', async () => {
  const page = await worktreeReloaded(true)
  expect(page.find('.lapse').exists()).toBe(false)
  await page.get('form').trigger('submit')
  await settle()
  expect(begun()[1]).toMatchObject({ folder: 'worktree', request: begun()[0]!.request })
})

it('fragt auch ohne Neuladen, wenn der Worktree nach einem gescheiterten Start fehlt', async () => {
  stage.computer.offers.set(PROJECT, wider())
  const page = await begin('worktree')
  await openTab(page, 'Chats')
  await settle()
  await send(page)
  await next({ reason: 'busy' })
  stage.computer.offers.set(PROJECT, { ...wider(), worktree: false })
  // Unter „Projekte“ steht kein Formular; zurück liest es das Angebot neu.
  await openTab(page, 'Projekte')
  await openTab(page, 'Chats')
  await settle()
  expect(page.get('.lapse').text()).toContain('„Neuer Worktree“ steht nicht mehr zur Wahl.')
})

it.each([
  { setting: 'allow-all', picked: 'ask-first' },
  { setting: 'ask-first', picked: 'allow-all' }
])(
  'erweitert keine Rechte, wenn das Projekt einer Idee zuging: $setting, gewählt $picked',
  async ({ setting, picked }) => {
    stage.computer.projects.push({ id: SHOP, name: 'shop' })
    stage.computer.offers.set(PROJECT, wider()).set(SHOP, wider())
    localStorage.setItem('minimap-start-defaults', JSON.stringify({ profile: setting }))
    const page = await begin('idea')
    await page.get('textarea').setValue('Baue den Export')
    await pickIn(page, 'Projekt', SHOP)
    await pickIn(page, 'Berechtigungen', picked)
    await page.get('form').trigger('submit')
    await settle()
    page.unmount()
    stage.computer.projects.pop()
    const again = await openPage()
    await settle()
    expect(again.get('.lapse').text()).toContain('minimap')
    expect(valueOf(again, 'Berechtigungen')).toBe('ask-first')
    await click(again, 'So übernehmen')
    await again.get('form').trigger('submit')
    await settle()
    expect(begun()[1]).toMatchObject({ project: PROJECT, profile: 'ask-first' })
  }
)

const setting = (part: object): void => localStorage.setItem('minimap-start-defaults', JSON.stringify(part))
it('folgt einer Einstellung, die der Nutzer nach dem Start enger stellte, wenn er hier nichts anderes wählte', async () => {
  stage.computer.offers.set(PROJECT, wider())
  const page = await begin('worktree')
  await openTab(page, 'Chats')
  await settle()
  await page.get('textarea').setValue('Baue den Export')
  // Ein anderes Modell hält die Berechtigungen nicht fest.
  await pickIn(page, 'Modell', 'claude haiku')
  await page.get('form').trigger('submit')
  await settle()
  page.unmount()
  setting({ folder: 'worktree', profile: 'read-only' })
  const again = await openPage()
  await settle()
  expect(again.find('.lapse').exists()).toBe(false)
  expect(valueOf(again, 'Modell')).toBe('claude haiku')
  await again.get('form').trigger('submit')
  await settle()
  expect(begun()[1]).toMatchObject({ profile: 'read-only', model: 'haiku', folder: 'worktree' })
})

it('behält die hier gewählten engeren Rechte, wenn die Einstellung weiter wird', async () => {
  const page = await chosenThenReloaded()
  page.unmount()
  setting({ profile: 'allow-all' })
  const again = await openPage()
  await settle()
  expect(valueOf(again, 'Berechtigungen')).toBe('read-only')
})

/** Eine Idee für „shop“ ging ohne Antwort hinaus; danach ist es zu, und die Seite lud neu. */
async function closedIdea(): Promise<VueWrapper> {
  stage.computer.projects.push({ id: SHOP, name: 'shop' })
  stage.computer.offers.set(PROJECT, wider()).set(SHOP, wider())
  const page = await begin('idea')
  await page.get('textarea').setValue('Baue den Export')
  await pickIn(page, 'Projekt', SHOP)
  await page.get('form').trigger('submit')
  await settle()
  page.unmount()
  stage.computer.projects.pop()
  const again = await openPage()
  await settle()
  return again
}
/** „shop“ geht wieder auf, die Seite lädt neu, und der Nutzer wählt es. */
async function backToShop(page: VueWrapper): Promise<VueWrapper> {
  page.unmount()
  stage.computer.projects.push({ id: SHOP, name: 'shop' })
  const again = await openPage()
  await settle()
  await pickIn(again, 'Projekt', SHOP)
  return again
}
const locked = (page: VueWrapper) =>
  ['Berechtigungen', 'Modell', 'Aufwand', 'Arbeitsordner'].map(
    (label) => page.get<HTMLSelectElement>(`form select[aria-label="${label}"]`).element.disabled
  )
/** Auch ohne Sperre im Feld: Das Ereignis selbst darf nichts bewirken. */
async function force(page: VueWrapper, label: string, value: string): Promise<void> {
  const field = page.get<HTMLSelectElement>(`form select[aria-label="${label}"]`).element
  field.value = value
  field.dispatchEvent(new Event('change'))
  await settle()
}

it('sperrt bis „So übernehmen“ die übrigen Felder und ändert im geschlossenen Projekt nichts', async () => {
  const page = await closedIdea()
  expect(page.get('.lapse').text()).toContain('Das gewählte Projekt ist nicht mehr geöffnet.')
  expect(locked(page)).toEqual([true, true, true, true])
  await force(page, 'Berechtigungen', 'allow-all')
  await force(page, 'Modell', 'claude haiku')
  await click(page, 'So übernehmen')
  expect(locked(page)).toEqual([false, false, false, false])
  const again = await backToShop(page)
  expect(valueOf(again, 'Berechtigungen')).toBe('ask-first')
  expect(valueOf(again, 'Modell')).toBe('claude opus')
})

it('wendet eine Wahl nach „So übernehmen“ nur im neuen Projekt an', async () => {
  const page = await closedIdea()
  await click(page, 'So übernehmen')
  await pickIn(page, 'Berechtigungen', 'allow-all')
  expect(valueOf(page, 'Berechtigungen')).toBe('allow-all')
  const again = await backToShop(page)
  expect(valueOf(again, 'Berechtigungen')).toBe('ask-first')
  await pickIn(again, 'Projekt', PROJECT)
  expect(valueOf(again, 'Berechtigungen')).toBe('allow-all')
})

it('wendet eine Wahl nur im dritten Projekt an, wenn der Nutzer es statt „So übernehmen“ wählt', async () => {
  const third = 'b7a1f0de-6c1b-4c43-8a55-0f6d3f0c9e21'
  const page = await closedIdea()
  page.unmount()
  stage.computer.projects.push({ id: third, name: 'lager' })
  stage.computer.offers.set(third, wider())
  const waiting = await openPage()
  await settle()
  await pickIn(waiting, 'Projekt', third)
  expect(waiting.find('.lapse').exists()).toBe(false)
  expect(locked(waiting)).toEqual([false, false, false, false])
  await pickIn(waiting, 'Berechtigungen', 'allow-all')
  const again = await backToShop(waiting)
  expect(valueOf(again, 'Berechtigungen')).toBe('ask-first')
  await pickIn(again, 'Projekt', PROJECT)
  expect(valueOf(again, 'Berechtigungen')).toBe('ask-first')
  await pickIn(again, 'Projekt', third)
  expect(valueOf(again, 'Berechtigungen')).toBe('allow-all')
})
