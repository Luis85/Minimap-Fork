/** Bilder an einer Nachricht vom Handy (remote-control/51): einfügen, wählen, entfernen, senden und behalten. */
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { RemoteOffer } from '@src/shared/remote'
import { fakeComputer, holdOrders } from './fake-computer'
import { button, click, open, openTab, pairedPage, settle } from './phone-page'

// happy-dom zeichnet nicht: Jedes Bild wird zu einer Adresse mit seinem Inhalt, „kaputt“ zu keiner.
vi.mock('@src/renderer/src/phone/composer/shrink-image', () => ({
  shrinkImage: async (file: Blob) => {
    const text = await file.text()
    return text === 'kaputt' ? undefined : `data:image/jpeg;base64,${text}`
  }
}))

const ID = '5b0c7c1e-0a44-4a5e-9f0c-0d6a5a3f1b11'
const PROJECT = '5b0c7c1e-0a44-4a5e-9f0c-0d6a5a3f1b12'
let computer: ReturnType<typeof fakeComputer>
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
  computer = fakeComputer()
  computer.state.start = true
  vi.stubGlobal('fetch', computer.fetch)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  localStorage.clear()
})

const image = (text: string) => new File([text], 'image.png', { type: 'image/png' })
/** Einfügen im Textfeld; `text`: was daneben als Text in der Zwischenablage liegt. */
async function paste(page: VueWrapper, files: File[], text = ''): Promise<Event> {
  const event = Object.assign(new Event('paste', { bubbles: true, cancelable: true }), {
    clipboardData: { files, getData: () => text }
  })
  page.get('textarea').element.dispatchEvent(event)
  await settle()
  return event
}
const shown = (page: VueWrapper) => page.findAll('.images img').map((item) => item.attributes('src'))
const url = (text: string) => `data:image/jpeg;base64,${text}`

async function chat(view: object = {}): Promise<VueWrapper> {
  computer.add({ id: ID, title: 'Chat' }, { writable: true, images: true, ...view })
  const page = await pairedPage()
  await open(page)
  return page
}

it('schickt eingefügte Bilder mit und stellt sie zurück ins Feld, wenn sie nicht ankamen', async () => {
  const page = await chat()
  expect((await paste(page, [image('EINS'), image('ZWEI')])).defaultPrevented).toBe(true)
  expect(shown(page)).toEqual([url('EINS'), url('ZWEI')])
  expect(button(page, 'Senden').attributes('disabled')).toBeDefined()
  await click(page, 'Bild 1 entfernen')
  await page.get('textarea').setValue('Was ist das?')
  computer.state.refuse = 'busy'
  const answers = holdOrders(computer)
  await page.get('form').trigger('submit')
  await settle()
  expect(shown(page)).toEqual([])
  answers.release()
  await settle()
  expect(shown(page)).toEqual([url('ZWEI')])
  computer.state.refuse = undefined
  await page.get('form').trigger('submit')
  await settle()
  expect(computer.sent.at(-1)?.body).toEqual({
    id: ID,
    request: expect.any(String),
    sequence: 1,
    prompt: 'Was ist das?',
    images: [url('ZWEI')]
  })
  expect(shown(page)).toEqual([])
})

it('behält Bilder auf dem Weg zur Liste und zurück, je Chat', async () => {
  computer.add({ id: 'b', title: 'Anderer' }, { writable: true, images: true })
  const page = await chat()
  const rows = () => page.findAll('[data-slot=row]')
  await click(page, 'Zurück')
  await rows()
    .find((row) => row.text().includes('Chat'))!
    .trigger('click')
  await settle()
  await paste(page, [image('EINS')])
  await click(page, 'Zurück')
  await rows()
    .find((row) => row.text().includes('Anderer'))!
    .trigger('click')
  await settle()
  expect(shown(page)).toEqual([])
  await click(page, 'Zurück')
  await rows()
    .find((row) => row.text().includes('Chat'))!
    .trigger('click')
  await settle()
  expect(shown(page)).toEqual([url('EINS')])
})

const clip = (type: string, content: string) => ({ types: [type], getType: async () => new Blob([content], { type }) })
const status = (page: VueWrapper) => page.get('.phone-composer > [role="status"]').text()

it('liest auf Knopfdruck die Zwischenablage: ein Bild als Anhang, Text an der Schreibmarke', async () => {
  const read = vi.fn(async () => [clip('image/png', 'KOPIE')])
  vi.spyOn(navigator.clipboard, 'read').mockImplementation(read as never)
  const page = await chat()
  const paste = async () => {
    await click(page, 'Hinzufügen')
    await click(page, 'Einfügen')
  }
  await paste()
  expect(shown(page)).toEqual([url('KOPIE')])
  expect(page.find('[role=menu]').exists()).toBe(false)
  const { element } = page.get('textarea')
  await page.get('textarea').setValue('Lies bitte')
  element.setSelectionRange(5, 5)
  read.mockResolvedValueOnce([clip('text/plain', 'das ')])
  await paste()
  expect([element.value, element.selectionStart]).toEqual(['Lies das bitte', 9])
  read.mockResolvedValueOnce([])
  await paste()
  expect(status(page)).toBe('Nichts zum Einfügen.')
})

it('nimmt ein Nein von iOS hin und nennt nur einen gesperrten Zugriff', async () => {
  vi.spyOn(navigator.clipboard, 'read').mockRejectedValue(new Error('verweigert'))
  const query = vi.spyOn(navigator.permissions, 'query').mockRejectedValue(new TypeError('unbekannt'))
  const page = await chat()
  await click(page, 'Hinzufügen')
  await click(page, 'Einfügen')
  expect(status(page)).toBe('')
  query.mockResolvedValue({ state: 'denied' } as never)
  await click(page, 'Hinzufügen')
  await click(page, 'Einfügen')
  expect(status(page)).toBe('Kein Zugriff auf die Zwischenablage.')
})

it('nimmt Fotos aus der Auswahl, höchstens fünf, und nennt ein unlesbares', async () => {
  const page = await chat()
  const input = page.get<HTMLInputElement>('input[type="file"]')
  const files = ['A', 'B', 'C', 'D', 'E', 'F'].map(image)
  Object.defineProperty(input.element, 'files', { value: files, configurable: true })
  Object.defineProperty(input.element, 'value', { set: () => {}, get: () => '' })
  await input.trigger('change')
  await settle()
  expect(shown(page)).toHaveLength(5)
  expect(page.text()).toContain('Höchstens 5 Anhänge.')
  await click(page, 'Hinzufügen')
  expect(button(page, 'Foto oder Datei').attributes('disabled')).toBeDefined()
  expect(page.get('[role=menu]').text()).toContain('5 von 5 Anhängen')
  await click(page, 'Hinzufügen')
  await click(page, 'Bild 1 entfernen')
  await paste(page, [image('kaputt')])
  expect(shown(page)).toHaveLength(4)
  expect(page.text()).toContain('Bild nicht lesbar.')
})

it('lässt Text vorgehen und sagt, wo keine Bilder gehen', async () => {
  const page = await chat({ images: false })
  expect((await paste(page, [image('EINS')], 'Tabelle')).defaultPrevented).toBe(false)
  await paste(page, [image('EINS')])
  expect(shown(page)).toEqual([])
  expect(page.text()).toContain('Dieses Modell liest keine Bilder.')
})

// remote-control/52
it('hängt Textdateien mit ihrem Namen an, auch ohne Bilder zu lesen, und sagt bei anderen, warum nicht', async () => {
  const page = await chat({ images: false })
  await paste(page, [
    new File(['# Notiz'], 'notiz.md', { type: 'text/markdown' }),
    new File(['FROM node'], 'Dockerfile'),
    new File([new Uint8Array([0xff, 0xfe, 0])], 'plan.pdf', { type: 'application/pdf' })
  ])
  expect(page.text()).toContain('Nur Textdateien und Bilder.')
  await page.get('textarea').setValue('Lies das')
  await page.get('form').trigger('submit')
  await settle()
  expect(computer.sent.at(-1)?.body).toMatchObject({
    prompt: 'Lies das',
    files: [
      { name: 'notiz.md', text: '# Notiz' },
      { name: 'Dockerfile.txt', text: 'FROM node' }
    ]
  })
  expect(page.text()).not.toContain('Dockerfile.txt entfernen')
})

it('hält Bilder zurück, solange ein Auftrag läuft', async () => {
  const page = await chat({ status: 'running' })
  await paste(page, [image('EINS')])
  await page.get('textarea').setValue('Dazu')
  expect(page.text()).toContain('Senden geht erst nach dem laufenden Auftrag.')
  expect(button(page, 'Senden').attributes('disabled')).toBeDefined()
})

it('beginnt eine Session mit Bild; beim Wechsel auf ein Modell ohne Bilder geht sie nicht hinaus', async () => {
  const models = [
    { id: 'opus', efforts: [], defaultEffort: null, images: true as const },
    { id: 'klein', efforts: [], defaultEffort: null }
  ]
  const offer: RemoteOffer = {
    worktree: true,
    providers: [{ id: 'claude', state: 'ready', models, profiles: ['ask-first'] }]
  }
  computer.projects.push({ id: PROJECT, name: 'minimap' })
  computer.offers.set(PROJECT, offer)
  const page = await pairedPage()
  await paste(page, [image('EINS')])
  await page.get('textarea').setValue('Baue das nach')
  await page.get('select[aria-label="Modell"]').setValue('claude klein')
  expect(page.text()).toContain('Dieses Modell liest keine Bilder.')
  expect(button(page, 'Senden').attributes('disabled')).toBeDefined()
  await page.get('select[aria-label="Modell"]').setValue('claude opus')
  computer.starts.push({
    row: { id: ID, title: 'Neu', project: 'minimap', provider: 'claude', status: 'running', kind: 'native' }
  })
  await page.get('form').trigger('submit')
  await settle()
  expect(computer.sent.at(-1)?.body).toMatchObject({ prompt: 'Baue das nach', images: [url('EINS')] })
  await openTab(page, 'Chats')
  expect(shown(page)).toEqual([])
})

it('nennt an deiner Nachricht im Verlauf, wie viele Bilder sie trug', async () => {
  computer.histories.set(ID, [{ kind: 'message', role: 'user', text: 'Sieh an', images: 2 }])
  const page = await chat()
  expect(page.get('.message.own').text()).toContain('2 Bilder')
})

it('nimmt Bilder schon an, während offen ist, ob das Modell sie liest, und schickt sie noch nicht', async () => {
  const page = await chat({ images: undefined })
  await paste(page, [image('EINS'), image('EINS')])
  await page.get('textarea').setValue('Was ist das?')
  expect(shown(page)).toEqual([url('EINS')])
  expect(page.text()).not.toContain('Dieses Modell liest keine Bilder.')
  expect(button(page, 'Senden').attributes('disabled')).toBeDefined()
})

it('setzt den Fokus nach dem Entfernen auf das nächste Bild, nach dem letzten ins Textfeld', async () => {
  const page = await chat()
  await paste(page, [image('EINS'), image('ZWEI')])
  for (const left of ['Bild 1 entfernen', undefined]) {
    button(page, 'Bild 1 entfernen').element.focus()
    await click(page, 'Bild 1 entfernen')
    const { activeElement } = document
    if (left) expect(activeElement?.getAttribute('aria-label')).toBe(left)
    else expect(activeElement?.tagName).toBe('TEXTAREA')
  }
})

it('zeigt eine Nachricht mit Bild und Datei auch dann einmal, wenn der Verlauf vor der Antwort kommt', async () => {
  const page = await chat()
  await paste(page, [image('EINS'), new File(['a,b'], 'daten.csv', { type: 'text/csv' })])
  await page.get('textarea').setValue('Was ist das?')
  const answers = holdOrders(computer)
  const request = '00000000-0000-4000-8000-000000000207'
  vi.spyOn(crypto, 'randomUUID').mockReturnValue(request)
  await page.get('form').trigger('submit')
  await settle()
  const own = () => page.findAll('.message.own')
  expect(own()).toHaveLength(1)
  expect(page.get('.pending').text()).toContain('daten.csv')
  // Sie stehen an der Nachricht, wie ihr Text (remote-control/217).
  expect(shown(page)).toEqual([])
  computer.histories.set(ID, [{ kind: 'message', role: 'user', text: 'Was ist das?', images: 1, files: ['daten.csv'] }])
  computer.arrived.set(ID, [request])
  computer.changed()
  await settle()
  expect(own()).toHaveLength(1)
  expect(page.find('.pending').exists()).toBe(false)
  answers.release()
  await settle()
  expect(own()).toHaveLength(1)
  expect(shown(page)).toEqual([])
})

it('schickt mit einem Daumen keine Anhänge des Entwurfs mit und lässt sie stehen', async () => {
  computer.histories.set(ID, [
    { kind: 'message', role: 'user', text: 'Los' },
    { kind: 'message', role: 'assistant', text: 'Passt das?' }
  ])
  const page = await chat()
  await paste(page, [image('EINS')])
  await click(page, '„accepted“ senden')
  const order = computer.sent.at(-1)?.body
  expect(order).toMatchObject({ prompt: 'accepted' })
  expect(order).not.toHaveProperty('images')
  expect(shown(page)).toEqual([url('EINS')])
})

it('schließt das Menü am Plus mit „Zurück“ über demselben Chat; Text, Schreibmarke und Fokus bleiben (remote-control/243)', async () => {
  const page = await chat()
  const field = page.get<HTMLTextAreaElement>('textarea')
  field.element.focus()
  await field.setValue('Halb fertig')
  field.element.setSelectionRange(4, 4)
  await click(page, 'Hinzufügen')
  expect(page.find('[role=menu]').exists()).toBe(true)
  history.back()
  await vi.waitFor(async () => {
    await settle()
    expect(page.find('[role=menu]').exists()).toBe(false)
  })
  const after = page.get<HTMLTextAreaElement>('textarea').element
  expect(after).toBe(field.element)
  expect([after.value, after.selectionStart, document.activeElement === after]).toEqual(['Halb fertig', 4, true])
  // Der Verlauf steht wieder am Chat: Das nächste „Zurück“ verlässt ihn.
  await vi.waitFor(async () => {
    await settle()
    expect(history.state).toEqual({ place: 2 })
  })
  history.back()
  await vi.waitFor(async () => {
    await settle()
    expect(page.find('.view').exists()).toBe(false)
  })
})

it('nennt im Menü am Plus den Grund, wenn das Modell keine Bilder liest; Dateien gehen weiter (remote-control/243)', async () => {
  const page = await chat({ images: false })
  await click(page, 'Hinzufügen')
  expect(page.get('[role=menu]').text()).toContain('Dieses Modell liest keine Bilder.')
  expect(button(page, 'Foto oder Datei').attributes('disabled')).toBeUndefined()
})
