// Agenten unter „Einstellungen“ (remote-control/81): anlegen, ändern, freigeben.
import { jpegAvatar } from '@tests/fakes/avatar'
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import * as images from '@src/renderer/src/agent-avatars/image'
import { deferred } from '@tests/support/deferred'
import { fakeComputer } from './fake-computer'
import { button, click, narrow, openTab, pairedPage, settle, stubResize } from './phone-page'

let computer: ReturnType<typeof fakeComputer>
const project = crypto.randomUUID()
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
  narrow()
  stubResize()
  computer = fakeComputer()
  Object.assign(computer.state, { inbox: true, start: true, control: true })
  computer.inbox.addProject(project, 'minimap')
  vi.stubGlobal('fetch', computer.fetch)
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  localStorage.clear()
  sessionStorage.clear()
})

async function agents(): Promise<VueWrapper> {
  const page = await pairedPage()
  await openTab(page, 'Einstellungen')
  await click(page, 'Agenten')
  return page
}
async function openAgent(): Promise<VueWrapper> {
  const page = await agents()
  await page.get('.view [data-slot=row]').trigger('click')
  await settle()
  return page
}
const field = (page: VueWrapper, name: string) =>
  page
    .findAll('label')
    .find((item) => item.text().startsWith(name))!
    .get('input, textarea, select')
const orders = () => computer.inbox.change.mock.calls.map(([order]) => order)

it('führt von den Einstellungen zu den Agenten je Projekt und wieder zurück', async () => {
  computer.inbox.team[0]!.team!.broken.push('kaputt.md')
  const page = await agents()
  expect(page.get('.view h1').text()).toBe('Agenten')
  expect(page.text()).toMatch(/minimap[\s\S]*Reviewer[\s\S]*kaputt\.md[\s\S]*Profil ungültig/)
  await click(page, 'Zurück')
  expect(page.find('.view').exists()).toBe(false)
  expect(page.get('h1').text()).toBe('Einstellungen')
})

it('speichert eine Änderung gegen die gelesene Fassung und behält sie, wenn jemand schneller war', async () => {
  const page = await openAgent()
  await field(page, 'Beschreibung').setValue('Prüft gründlich')
  computer.inbox.change.mockReturnValueOnce({ reason: 'changed' })
  await click(page, 'Speichern')
  expect(page.text()).toContain('Inzwischen geändert.')
  expect((field(page, 'Beschreibung').element as HTMLInputElement).value).toBe('Prüft gründlich')
  expect(orders()).toMatchObject([
    {
      ...{ kind: 'save', project, confirmed: false },
      write: { kind: 'edit', id: 'reviewer', version: 'v1', fields: { description: 'Prüft gründlich' } }
    }
  ])
  await click(page, 'Neu laden')
  expect((field(page, 'Beschreibung').element as HTMLInputElement).value).toBe('Prüft')
})

it('fragt nach, bevor die Rechte weiter werden', async () => {
  const page = await openAgent()
  await page.get('select[aria-label=Rechte]').setValue('workspace')
  computer.inbox.change.mockReturnValueOnce({ confirm: true })
  await click(page, 'Speichern')
  expect(page.text()).toContain('Rechte „Bearbeiten“ freigeben?')
  await settle(1_000)
  await click(page, 'Freigeben und speichern')
  expect(orders().map((order) => order.kind === 'save' && order.confirmed)).toEqual([false, true])
})

it('legt einen Agenten an; ohne Namen sagt erst der Versuch am Feld, was fehlt', async () => {
  const page = await agents()
  await click(page, 'Agent anlegen: minimap')
  expect(page.find('[role=alert]').exists()).toBe(false)
  await click(page, 'Speichern')
  const name = field(page, 'Name').element as HTMLInputElement
  const error = page.get('[role=alert]')
  expect(error.text()).toBe('Name fehlt.')
  expect([name.getAttribute('aria-describedby'), document.activeElement]).toEqual([error.attributes('id'), name])
  expect(orders()).toEqual([])
  await field(page, 'Name').setValue('Tester')
  computer.inbox.agents.set(project + '/neu', { ...computer.inbox.agents.get(project + '/reviewer')!, version: 'v2' })
  await click(page, 'Speichern')
  expect(orders()).toMatchObject([{ kind: 'save', write: { kind: 'new', fields: { name: 'Tester' } } }])
})

it('zeigt einen vergebenen Namen am Feld und behält das Geschriebene', async () => {
  const page = await openAgent()
  await field(page, 'Name').setValue('Planer')
  computer.inbox.change.mockReturnValueOnce({ reason: 'exists' })
  await click(page, 'Speichern')
  expect(page.findAll('[role=alert]').map((item) => item.text())).toEqual(['Diesen Namen gibt es schon.'])
  expect((field(page, 'Name').element as HTMLInputElement).value).toBe('Planer')
  expect(field(page, 'Name').attributes('aria-invalid')).toBe('true')
})

it('trennt in den Einstellungen, was zum Projekt und was zu diesem Gerät gehört', async () => {
  computer.state.start = true
  const page = await pairedPage()
  await openTab(page, 'Einstellungen')
  expect(page.get('[data-slot=of-project]').text()).toMatch(/^Projekt.*Agenten$/)
  const device = page.get('[data-slot=of-device]').text()
  expect(device).toMatch(/^Dieses Gerät/)
  for (const word of ['Verbindung', 'Sessions starten', 'Installieren', 'Abmelden']) expect(device).toContain(word)
  expect(device).not.toContain('Agenten')
})

it('gibt genau die gezeigte Fassung frei, erst nach der Rückfrage', async () => {
  const shown = computer.inbox.agents.get(project + '/reviewer')!
  computer.inbox.agents.set(project + '/reviewer', { ...shown, review: { token: 't', changed: ['prompt'] } })
  const page = await openAgent()
  expect(page.text()).toMatch(/Nicht freigegeben[\s\S]*Geändert: Rollenprompt/)
  await click(page, 'Freigeben')
  expect(orders()).toEqual([])
  // Die Rückfrage nimmt einen Doppeltipp nicht als Ja.
  await settle(1_000)
  await click(page, 'Freigeben')
  expect(orders()).toMatchObject([{ kind: 'approve', project, id: 'reviewer', token: 't' }])
})

it('zeigt ohne beide Rechte die Angaben, ändert aber nichts', async () => {
  computer.state.control = false
  const page = await openAgent()
  expect(page.get('fieldset').attributes('disabled')).toBeDefined()
  expect(page.findAll('button').map((item) => item.text())).not.toContain('Speichern')
})

it('zeigt das Profilbild in der Liste und speichert die neue Auswahl am selben Agenten', async () => {
  computer.inbox.team[0]!.team!.agents[0]!.avatar = 'nova'
  computer.inbox.agents.get(project + '/reviewer')!.fields.avatar = 'nova'
  const page = await agents()
  const row = page.get('.view [data-slot=row]')
  expect(row.find('.agent-portrait .preset').exists()).toBe(true)
  await row.trigger('click')
  await settle()
  await page.get('button[aria-label="Echo"]').trigger('click')
  await click(page, 'Speichern')
  expect(orders()).toMatchObject([
    { kind: 'save', write: { kind: 'edit', id: 'reviewer', fields: { avatar: 'echo' } } }
  ])
})

it('lässt sich vom Profilbild auf die Initialen zurückstellen', async () => {
  computer.inbox.agents.get(project + '/reviewer')!.fields.avatar = 'nova'
  const page = await openAgent()
  await page.get('button[aria-label="Initialen"]').trigger('click')
  await click(page, 'Speichern')
  expect(orders()).toMatchObject([{ kind: 'save', write: { fields: { name: 'Reviewer' } } }])
  expect(orders()[0]).not.toHaveProperty('write.fields.avatar')
  expect(orders()[0]).toHaveProperty('write.fields.removeAvatar', true)
})

it('sperrt Speichern während der Bildverarbeitung und übernimmt dann das fertige Bild', async () => {
  const conversion = deferred<string>()
  vi.spyOn(images, 'makeAvatar').mockReturnValueOnce(conversion.promise)
  const page = await openAgent()
  await field(page, 'Beschreibung').setValue('Prüft gründlich')
  const input = page.get('.avatar-choice input[type=file]')
  const file = new File(['bild'], 'bild.png', { type: 'image/png' })
  Object.defineProperty(input.element, 'files', { value: [file] })
  await input.trigger('change')
  expect(button(page, 'Speichern').attributes('disabled')).toBeDefined()
  await click(page, 'Speichern')
  expect(orders()).toEqual([])
  const avatar = jpegAvatar
  conversion.resolve(avatar)
  await settle()
  await click(page, 'Speichern')
  expect(orders()).toMatchObject([{ kind: 'save', write: { fields: { avatar } } }])
})

it.each(['unverändert', 'Initialen', 'Motiv'])('speichert ein Profil ohne lesbares Bild: %s', async (choice) => {
  const page = await openAgent()
  if (choice === 'unverändert') await field(page, 'Beschreibung').setValue('Prüft gründlich')
  else await page.get('button[aria-label="Initialen"]').trigger('click')
  if (choice === 'Motiv') await page.get('button[aria-label="Echo"]').trigger('click')
  await click(page, 'Speichern')
  expect(orders()).toHaveLength(1)
  if (choice === 'Initialen') expect(orders()[0]).toHaveProperty('write.fields.removeAvatar', true)
  else expect(orders()[0]).not.toHaveProperty('write.fields.removeAvatar')
  if (choice === 'Motiv') expect(orders()[0]).toHaveProperty('write.fields.avatar', 'echo')
  else expect(orders()[0]).not.toHaveProperty('write.fields.avatar')
})
